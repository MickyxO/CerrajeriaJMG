import { useState } from "react";
import { inventarioService } from "../../../services/inventario.service";

export function useConteoFisico({ userId, setItems }) {
  // Modal: Conteo Físico Rápido y Específico
  const [countModalItem, setCountModalItem] = useState(null);
  const [conteoFisico, setConteoFisico] = useState("");
  const [conteoMotivo, setConteoMotivo] = useState("Auditoría / Conteo Físico");
  const [conteoComentario, setConteoComentario] = useState("");
  const [isSavingCount, setIsSavingCount] = useState(false);
  const [countError, setCountError] = useState(null);

  // -------------------------------------------------------------
  // ACCIONES DE CONTEO FÍSICO RÁPIDO Y ESPECÍFICO
  // -------------------------------------------------------------
  function openCountModal(item) {
    setCountModalItem(item);
    setConteoFisico(String(item.StockActual ?? 0));
    setConteoMotivo("Auditoría / Conteo Físico");
    setConteoComentario("");
    setCountError(null);
  }

  async function handleGuardarConteo() {
    if (!countModalItem) return;
    const textoLimpio = String(conteoFisico ?? "").trim();
    if (textoLimpio === "") {
      setCountError("Escribe cuántas piezas contaste. Si no hay, escribe 0.");
      return;
    }
    const n = Number(textoLimpio);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      setCountError("Ingresa un número entero válido (≥ 0).");
      return;
    }

    setIsSavingCount(true);
    setCountError(null);
    try {
      const motivoFinal = `${conteoMotivo}${conteoComentario.trim() ? ` · ${conteoComentario.trim()}` : ""}`;

      await inventarioService.ajustarStock({
        idItem: countModalItem.IdItem,
        nuevoStockActual: n,
        idUsuario: userId,
        comentario: motivoFinal,
      });

      // Actualizar localmente de inmediato para feedback instantáneo
      setItems((prev) =>
        prev.map((it) => (it.IdItem === countModalItem.IdItem ? { ...it, StockActual: n } : it))
      );

      setCountModalItem(null);
    } catch (e) {
      setCountError(e?.message || "Error al actualizar stock.");
    } finally {
      setIsSavingCount(false);
    }
  }

  return {
    countModalItem,
    setCountModalItem,
    conteoFisico,
    setConteoFisico,
    conteoMotivo,
    setConteoMotivo,
    conteoComentario,
    setConteoComentario,
    isSavingCount,
    countError,
    openCountModal,
    handleGuardarConteo,
  };
}
