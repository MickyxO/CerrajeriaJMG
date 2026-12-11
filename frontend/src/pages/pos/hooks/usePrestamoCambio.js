import { useState } from "react";
import { cajaService } from "../../../services/caja.service";

export function usePrestamoCambio({ user, setAddedFeedback }) {
  // Modal de Préstamo / Devolución de Cambio
  const [showPrestamoModal, setShowPrestamoModal] = useState(false);
  const [prestamoTipo, setPrestamoTipo] = useState("ENTRADA"); // 'ENTRADA' | 'SALIDA'
  const [prestamoMonto, setPrestamoMonto] = useState("");
  const [prestamoTrabajador, setPrestamoTrabajador] = useState("");
  const [prestamoNota, setPrestamoNota] = useState("");
  const [isSavingPrestamo, setIsSavingPrestamo] = useState(false);
  const [prestamoError, setPrestamoError] = useState("");

  const handleGuardarPrestamo = async (e) => {
    e.preventDefault();
    setPrestamoError("");

    const montoNum = parseFloat(prestamoMonto);
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setPrestamoError("Por favor ingresa un monto válido mayor a 0.");
      return;
    }

    if (!prestamoTrabajador.trim()) {
      setPrestamoError("Por favor indica quién prestó o a quién se devuelve el cambio.");
      return;
    }

    setIsSavingPrestamo(true);
    try {
      await cajaService.registrarPrestamoCambio({
        Monto: montoNum,
        Tipo: prestamoTipo,
        Trabajador: prestamoTrabajador.trim(),
        Nota: prestamoNota.trim(),
        IdUsuario: user?.IdUsuario ?? 1,
      });

      setShowPrestamoModal(false);
      setPrestamoMonto("");
      setPrestamoNota("");
      setAddedFeedback({
        name: prestamoTipo === "ENTRADA" ? `Préstamo cambio (+$${montoNum})` : `Devolución cambio (-$${montoNum})`,
        code: prestamoTrabajador.trim(),
      });
      setTimeout(() => setAddedFeedback(null), 2500);
    } catch (err) {
      setPrestamoError(err?.message || "Error al registrar el movimiento.");
    } finally {
      setIsSavingPrestamo(false);
    }
  };

  return { showPrestamoModal, setShowPrestamoModal, prestamoTipo, setPrestamoTipo, prestamoMonto, setPrestamoMonto, prestamoTrabajador, setPrestamoTrabajador, prestamoNota, setPrestamoNota, isSavingPrestamo, setIsSavingPrestamo, prestamoError, setPrestamoError, handleGuardarPrestamo };
}
