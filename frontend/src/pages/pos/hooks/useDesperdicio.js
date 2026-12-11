import { useState, useMemo } from "react";
import { inventarioService } from "../../../services/inventario.service";

export function useDesperdicio({ catalogo, user, setCatalogo, reloadCatalog, setAddedFeedback }) {
  // Modal de Material Desperdiciado (Llaves mordidas, fallos de corte, garantías)
  const [showDesperdicioModal, setShowDesperdicioModal] = useState(false);
  const [desperdicioSearch, setDesperdicioSearch] = useState("");
  const [desperdicioItem, setDesperdicioItem] = useState(null);
  const [desperdicioCantidad, setDesperdicioCantidad] = useState(1);
  const [desperdicioMotivo, setDesperdicioMotivo] = useState("Corte fallido / Llave mordida");
  const [desperdicioOtroMotivo, setDesperdicioOtroMotivo] = useState("");
  const [isSavingDesperdicio, setIsSavingDesperdicio] = useState(false);
  const [desperdicioError, setDesperdicioError] = useState("");

  // Artículos físicos filtrados para el modal de Material Desperdiciado
  const articulosParaDesperdicio = useMemo(() => {
    if (!showDesperdicioModal) return [];
    const q = desperdicioSearch.trim().toLowerCase();
    const allItems = catalogo.articulos || [];

    // Solo artículos físicos (llaves, forjas, carcasas, controles, chapas, candados)
    const soloFisicos = allItems.filter(
      (it) => !it.EsServicio && it.ClasificacionCategoria !== "Servicio" && it.NombreCategoria !== "Servicios"
    );

    if (!q) {
      return soloFisicos.slice(0, 30);
    }

    const terms = q.split(/\s+/).filter(Boolean);
    return soloFisicos.filter((it) => {
      const nombre = (it.Nombre || "").toLowerCase();
      const codigo = (it.CodigoUbicacion || "").toLowerCase();
      const marca = (it.CompatibilidadMarca || "").toLowerCase();
      const cat = (it.NombreCategoria || "").toLowerCase();
      const combo = `${nombre} ${codigo} ${marca} ${cat}`;

      return terms.every((t) => combo.includes(t));
    });
  }, [showDesperdicioModal, desperdicioSearch, catalogo.articulos]);

  // Guardar Material Desperdiciado (Llave mordida, fallo de corte, garantía)
  const handleSaveDesperdicio = async (e) => {
    e?.preventDefault?.();
    setDesperdicioError("");

    if (!desperdicioItem?.IdItem) {
      setDesperdicioError("Selecciona el artículo o llave a registrar como desperdicio.");
      return;
    }

    const cant = Math.max(1, Math.trunc(Number(desperdicioCantidad) || 1));
    const motivoFinal =
      desperdicioMotivo === "Otro"
        ? (desperdicioOtroMotivo.trim() || "Material desperdiciado")
        : desperdicioMotivo;

    setIsSavingDesperdicio(true);
    try {
      await inventarioService.registrarDesperdicio({
        idItem: desperdicioItem.IdItem,
        cantidad: cant,
        idUsuario: user?.IdUsuario ?? 1,
        motivo: motivoFinal,
      });

      // Actualizar stock inmediatamente en memoria (Optimistic UI)
      setCatalogo((prev) => {
        if (!prev?.articulos?.length) return prev;
        return {
          ...prev,
          articulos: prev.articulos.map((art) => {
            if (Number(art.IdItem) === Number(desperdicioItem.IdItem)) {
              const curr = Number(art.StockActual ?? 0);
              const next = Math.max(0, curr - cant);
              return { ...art, StockActual: next, stock_actual: next };
            }
            return art;
          }),
        };
      });

      // Refrescar en segundo plano
      reloadCatalog(false).catch(() => {});

      setAddedFeedback({
        name: `Desperdicio: -${cant} ${desperdicioItem.Nombre}`,
        code: motivoFinal,
      });
      setTimeout(() => setAddedFeedback(null), 2500);

      // Limpiar y cerrar modal
      setShowDesperdicioModal(false);
      setDesperdicioItem(null);
      setDesperdicioSearch("");
      setDesperdicioCantidad(1);
      setDesperdicioMotivo("Corte fallido / Llave mordida");
      setDesperdicioOtroMotivo("");
    } catch (err) {
      setDesperdicioError(err?.message || "Error al registrar material desperdiciado.");
    } finally {
      setIsSavingDesperdicio(false);
    }
  };

  return { showDesperdicioModal, setShowDesperdicioModal, desperdicioSearch, setDesperdicioSearch, desperdicioItem, setDesperdicioItem, desperdicioCantidad, setDesperdicioCantidad, desperdicioMotivo, setDesperdicioMotivo, desperdicioOtroMotivo, setDesperdicioOtroMotivo, isSavingDesperdicio, setIsSavingDesperdicio, desperdicioError, setDesperdicioError, articulosParaDesperdicio, handleSaveDesperdicio };
}
