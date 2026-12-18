import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { round2, formatMoney } from "../../../utils/formato";
import { generarClaveIdempotencia } from "../utils/formato";
import {
  calcularSubtotalConDescuento,
  formatearMotivoAjuste,
  calcularFaltanteEfectivo,
} from "../utils/descuento";
import { ventasService } from "../../../services/ventas.service";

export function usePosCobro({ lines, setPrice, totals, user, setCatalogo, reloadCatalog, clear }) {
  // Edición inline de precio en el carrito
  const [editingPriceKey, setEditingPriceKey] = useState(null);
  const [editingPriceVal, setEditingPriceVal] = useState("");

  // Descuento o precio final aplicado al ticket: null | { modo: "pct" | "monto" | "final", valor: number, motivo: string }
  const [descuento, setDescuento] = useState(null);
  // Clave de idempotencia del intento de cobro en curso: se reutiliza en reintentos del mismo carrito.
  const intentoCobroRef = useRef({ firma: null, clave: null });

  // Formulario de cobro
  const [metodoPago, setMetodoPago] = useState("Efectivo");
  const [montoRecibido, setMontoRecibido] = useState("");
  const [nombreCliente, setNombreCliente] = useState("");
  const [notas, setNotas] = useState("");
  const [requiereFactura, setRequiereFactura] = useState(false);
  const [showExtraDetails, setShowExtraDetails] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [chargeError, setChargeError] = useState("");

  // Si se vacía el carrito, limpiar el descuento aplicado
  useEffect(() => {
    if (lines.length === 0) {
      setDescuento(null);
    }
  }, [lines.length]);

  const aplicarDescuento = useCallback((nuevoDescuento) => {
    if (!nuevoDescuento) {
      setDescuento(null);
      return;
    }
    setDescuento({
      modo: nuevoDescuento.modo,
      valor: round2(Number(nuevoDescuento.valor)),
      motivo: String(nuevoDescuento.motivo || "").trim().slice(0, 80),
    });
  }, []);

  const quitarDescuento = useCallback(() => {
    setDescuento(null);
  }, []);

  // Modal de Venta Exitosa
  const [successModal, setSuccessModal] = useState(null);

  // Cambio en tiempo real de precio inline mientras el usuario escribe
  const handleInlinePriceChange = (key, val) => {
    setEditingPriceVal(val);
    const n = Number(val);
    if (val !== "" && Number.isFinite(n) && n >= 0) {
      setPrice(key, n);
    }
  };

  // Confirmar y salir de la edición de precio
  const handleSaveInlinePrice = (key, fallbackPrice = 0) => {
    const n = Number(editingPriceVal);
    if (editingPriceVal !== "" && Number.isFinite(n) && n >= 0) {
      setPrice(key, n);
    } else {
      setPrice(key, Number(fallbackPrice || 0));
    }
    setEditingPriceKey(null);
    setEditingPriceVal("");
  };

  // Subtotal base calculado desde las líneas del carrito
  const subtotalCalculado = totals.total;

  // Subtotal efectivo tras aplicar el descuento (si existe)
  const subtotalEfectivo = useMemo(() => {
    return calcularSubtotalConDescuento(subtotalCalculado, descuento);
  }, [subtotalCalculado, descuento]);

  // Monto descontado (positivo si rebaja, negativo si precio final supera la suma)
  const montoDescuento = useMemo(() => {
    return round2(subtotalCalculado - subtotalEfectivo);
  }, [subtotalCalculado, subtotalEfectivo]);

  // IVA calculado: si requiereFactura está activo, 16% sobre el subtotal efectivo
  const montoIva = useMemo(() => {
    if (!requiereFactura) return 0;
    return round2(subtotalEfectivo * 0.16);
  }, [requiereFactura, subtotalEfectivo]);

  // Total a pagar: subtotal efectivo + IVA (si está activo)
  const totalPagar = useMemo(() => {
    return round2(subtotalEfectivo + montoIva);
  }, [subtotalEfectivo, montoIva]);

  // Billetes sugeridos para pago en efectivo
  const suggestedBills = useMemo(() => {
    if (totalPagar <= 0) return [];
    const bills = [50, 100, 200, 500, 1000];
    const higherBills = bills.filter((b) => b >= totalPagar);
    return higherBills.slice(0, 3);
  }, [totalPagar]);

  // Cálculo del cambio
  const cambio = useMemo(() => {
    if (metodoPago !== "Efectivo") return 0;
    const texto = String(montoRecibido ?? "").trim();
    if (texto === "") return 0;
    const recibido = Number(texto);
    if (!Number.isFinite(recibido) || recibido < totalPagar) return 0;
    return round2(recibido - totalPagar);
  }, [metodoPago, montoRecibido, totalPagar]);

  // Faltante de efectivo cuando el monto recibido es menor al total a pagar
  const faltante = useMemo(() => {
    return calcularFaltanteEfectivo(metodoPago, montoRecibido, totalPagar);
  }, [metodoPago, montoRecibido, totalPagar]);

  // Ejecutar Cobro
  const handleCobrar = async () => {
    setChargeError("");

    if (!user?.IdUsuario) {
      setChargeError("No hay sesión activa de usuario.");
      return;
    }
    if (lines.length === 0) {
      setChargeError("El carrito está vacío.");
      return;
    }

    // Resolver líneas efectivas garantizando que cualquier edición de precio abierta se aplique de inmediato
    let effectiveLines = lines;
    if (editingPriceKey) {
      const n = Number(editingPriceVal);
      if (editingPriceVal !== "" && Number.isFinite(n) && n >= 0) {
        setPrice(editingPriceKey, n);
        effectiveLines = lines.map((l) =>
          l.key === editingPriceKey ? { ...l, precio: n } : l
        );
      }
      setEditingPriceKey(null);
      setEditingPriceVal("");
    }

    const sumaLineas = round2(effectiveLines.reduce((acc, l) => acc + round2(l.cantidad * l.precio), 0));
    const finalSubtotal = calcularSubtotalConDescuento(sumaLineas, descuento);
    const finalIva = requiereFactura ? round2(finalSubtotal * 0.16) : 0;
    const totalVenta = round2(finalSubtotal + finalIva);

    if (totalVenta <= 0) {
      setChargeError("El total de la venta debe ser mayor a $0.");
      return;
    }

    const faltanteActual = calcularFaltanteEfectivo(metodoPago, montoRecibido, totalVenta);
    if (faltanteActual > 0) {
      setChargeError(`El efectivo recibido no alcanza: faltan ${formatMoney(faltanteActual)}.`);
      return;
    }

    const finalAjuste = round2(finalSubtotal - sumaLineas);
    const finalMotivoAjuste = formatearMotivoAjuste(descuento, finalAjuste);

    setIsCharging(true);
    try {
      const carritoPayload = effectiveLines.map((l) => ({
        tipo: l.tipo,
        id: l.id,
        cantidad: l.cantidad,
        precio: l.precio,
        nota: l.nota || "",
      }));

      // Clave de idempotencia: se reutiliza mientras el carrito y los montos no cambien (reintentos).
      const firmaCobro = JSON.stringify([
        carritoPayload.map((l) => [l.id, l.cantidad, l.precio, l.nota]),
        finalSubtotal,
        totalVenta,
        metodoPago,
        Boolean(requiereFactura),
      ]);
      if (intentoCobroRef.current.firma !== firmaCobro) {
        intentoCobroRef.current = { firma: firmaCobro, clave: generarClaveIdempotencia() };
      }
      const claveIdempotencia = intentoCobroRef.current.clave;

      const resVenta = await ventasService.crearVenta({
        datosVenta: {
          idUsuario: user.IdUsuario,
          metodoPago,
          nombreCliente: nombreCliente.trim() || "Mostrador",
          notas: notas.trim() || "",
          subtotal: finalSubtotal,
          montoIva: finalIva,
          total: totalVenta,
          requiereFactura: Boolean(requiereFactura),
          motivoAjuste: finalMotivoAjuste,
          claveIdempotencia,
        },
        carrito: carritoPayload,
      });

      // Cobro exitoso: el siguiente cobro usará una clave nueva.
      intentoCobroRef.current = { firma: null, clave: null };

      const idVenta =
        typeof resVenta === "object" && resVenta !== null
          ? resVenta.idVenta ?? resVenta.IdVenta ?? resVenta.id ?? ""
          : resVenta;

      // Descontar inmediatamente el stock en el catálogo en memoria (Optimistic UI)
      setCatalogo((prev) => {
        if (!prev?.articulos?.length) return prev;
        const deductions = new Map();
        for (const line of effectiveLines) {
          if (String(line.tipo).toUpperCase() === "ITEM" && line.id) {
            const idNum = Number(line.id);
            const qty = Number(line.cantidad) || 1;
            deductions.set(idNum, (deductions.get(idNum) || 0) + qty);
          }
        }
        if (deductions.size === 0) return prev;

        const nextArticulos = prev.articulos.map((art) => {
          const qtySold = deductions.get(Number(art.IdItem));
          if (qtySold && art.StockActual != null && !art.EsServicio) {
            if (Number(art.StockActual) >= 9000) return art;
            // El stock negativo es intencional: refleja ventas sin stock capturado.
            const newStock = Number(art.StockActual) - qtySold;
            return {
              ...art,
              StockActual: newStock,
              stock_actual: newStock,
            };
          }
          return art;
        });

        return {
          ...prev,
          articulos: nextArticulos,
        };
      });

      // Refrescar silenciosamente el catálogo desde la base de datos en segundo plano
      reloadCatalog(false).catch(() => {});

      const textoRecibido = String(montoRecibido ?? "").trim();
      const recibidoNum = textoRecibido !== "" ? Number(textoRecibido) : NaN;
      const calcCambio =
        metodoPago === "Efectivo" && Number.isFinite(recibidoNum) && recibidoNum >= totalVenta
          ? round2(recibidoNum - totalVenta)
          : 0;

      const snapshotLines = effectiveLines.map((l) => ({
        nombre: l.nombre,
        cantidad: l.cantidad,
        precio: l.precio,
        subtotal: round2(l.cantidad * l.precio),
        nota: l.nota || "",
        codigoUbicacion: l.codigoUbicacion || "",
      }));

      const snapshotCliente = nombreCliente.trim() || "Mostrador";
      const snapshotNotas = notas.trim();
      const snapshotMontoRecibido = Number.isFinite(recibidoNum) && recibidoNum > 0 ? recibidoNum : totalVenta;

      clear();
      setDescuento(null);
      setNombreCliente("");
      setNotas("");
      setRequiereFactura(false);
      setMontoRecibido("");

      setSuccessModal({
        idVenta,
        subtotal: finalSubtotal,
        sumaLineas,
        ajuste: finalAjuste,
        motivoAjuste: finalMotivoAjuste,
        iva: finalIva,
        requiereFactura: Boolean(requiereFactura),
        total: totalVenta,
        cambio: calcCambio > 0 ? calcCambio : 0,
        metodoPago,
        montoRecibido: snapshotMontoRecibido,
        nombreCliente: snapshotCliente,
        vendedor: user?.NombreCompleto || user?.Username || "Cajero",
        fecha: new Date().toLocaleString("es-MX", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
        items: snapshotLines,
        notas: snapshotNotas,
      });
    } catch (err) {
      setChargeError(err?.message || "Error al procesar la venta.");
    } finally {
      setIsCharging(false);
    }
  };

  return {
    editingPriceKey,
    setEditingPriceKey,
    editingPriceVal,
    setEditingPriceVal,
    descuento,
    aplicarDescuento,
    quitarDescuento,
    montoDescuento,
    intentoCobroRef,
    metodoPago,
    setMetodoPago,
    montoRecibido,
    setMontoRecibido,
    nombreCliente,
    setNombreCliente,
    notas,
    setNotas,
    requiereFactura,
    setRequiereFactura,
    showExtraDetails,
    setShowExtraDetails,
    isCharging,
    setIsCharging,
    chargeError,
    setChargeError,
    successModal,
    setSuccessModal,
    handleInlinePriceChange,
    handleSaveInlinePrice,
    subtotalCalculado,
    subtotalEfectivo,
    montoIva,
    totalPagar,
    suggestedBills,
    cambio,
    faltante,
    handleCobrar,
  };
}
