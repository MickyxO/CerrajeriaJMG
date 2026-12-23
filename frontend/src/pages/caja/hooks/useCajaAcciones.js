import { useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { ventasService } from "../../../services/ventas.service";

export default function useCajaAcciones({ userId, refresh }) {
  // Modales de Acciones
  const [ventaAccion, setVentaAccion] = useState(null); // { id }
  const [gastoAccion, setGastoAccion] = useState(null); // { id, monto, metodoPago, concepto }
  const [motivoAccion, setMotivoAccion] = useState("");
  const [editGasto, setEditGasto] = useState(null); // { id, montoStr, metodoPago, concepto }
  const [accionError, setAccionError] = useState(null);
  const [isAccionando, setIsAccionando] = useState(false);

  function abrirAnularVenta(id) {
    setAccionError(null);
    setMotivoAccion("");
    setVentaAccion({ id });
  }

  function abrirEditarGasto(m) {
    setAccionError(null);
    setMotivoAccion("");
    setEditGasto({
      id: m?.id,
      montoStr: String(m?.monto ?? ""),
      metodoPago: m?.metodoPago ?? "Efectivo",
      concepto: m?.concepto ?? "",
    });
  }

  function abrirAnularGasto(m) {
    setAccionError(null);
    setMotivoAccion("");
    setGastoAccion({
      id: m?.id,
      monto: m?.monto,
      metodoPago: m?.metodoPago,
      concepto: m?.concepto,
    });
  }

  async function doAnularVenta({ conDevolucionEsperada } = {}) {
    if (!ventaAccion?.id) return { ok: false, conflicto: false };
    if (!userId) {
      setAccionError("No se encontró el usuario.");
      return { ok: false, conflicto: false };
    }
    setIsAccionando(true);
    setAccionError(null);
    try {
      const payload = { idUsuario: userId, motivo: motivoAccion.trim() };
      if (typeof conDevolucionEsperada === "boolean") {
        payload.conDevolucionEsperada = conDevolucionEsperada;
      }
      await ventasService.anularVenta(ventaAccion.id, payload);
      await refresh();
      setVentaAccion(null);
      setMotivoAccion("");
      return { ok: true, conflicto: false };
    } catch (e) {
      setAccionError(e?.message || "No se pudo anular la venta.");
      return { ok: false, conflicto: e?.status === 409 };
    } finally {
      setIsAccionando(false);
    }
  }

  async function doGuardarGasto() {
    if (!editGasto?.id) return;
    if (!userId) {
      setAccionError("No se encontró el usuario.");
      return;
    }
    const n = Number(editGasto.montoStr);
    if (!Number.isFinite(n) || n <= 0) {
      setAccionError("Monto inválido.");
      return;
    }
    if (!editGasto.concepto || !editGasto.concepto.trim()) {
      setAccionError("El concepto es requerido.");
      return;
    }

    setIsAccionando(true);
    setAccionError(null);
    try {
      await cajaService.actualizarGasto(editGasto.id, {
        Monto: n,
        Concepto: editGasto.concepto,
        MetodoPago: editGasto.metodoPago,
        IdUsuario: userId,
      });
      await refresh();
      setEditGasto(null);
    } catch (e) {
      setAccionError(e?.message || "No se pudo actualizar el gasto.");
    } finally {
      setIsAccionando(false);
    }
  }

  async function doAnularGasto() {
    if (!gastoAccion?.id) return;
    if (!userId) {
      setAccionError("No se encontró el usuario.");
      return;
    }
    setIsAccionando(true);
    setAccionError(null);
    try {
      await cajaService.anularGasto(gastoAccion.id, { IdUsuario: userId, Motivo: motivoAccion.trim() || undefined });
      await refresh();
      setGastoAccion(null);
      setMotivoAccion("");
    } catch (e) {
      setAccionError(e?.message || "No se pudo anular el gasto.");
    } finally {
      setIsAccionando(false);
    }
  }

  return {
    ventaAccion,
    setVentaAccion,
    gastoAccion,
    setGastoAccion,
    motivoAccion,
    setMotivoAccion,
    editGasto,
    setEditGasto,
    accionError,
    isAccionando,
    abrirAnularVenta,
    abrirEditarGasto,
    abrirAnularGasto,
    doAnularVenta,
    doGuardarGasto,
    doAnularGasto,
  };
}
