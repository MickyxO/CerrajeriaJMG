import { useState } from "react";
import { cajaService } from "../../../services/caja.service";

export default function useCajaPrestamo({ user, userId, refresh, conCajaAbierta }) {
  // Modal de Préstamo / Devolución de Cambio
  const [showPrestamoModal, setShowPrestamoModal] = useState(false);
  const [prestamoTipo, setPrestamoTipo] = useState("ENTRADA"); // 'ENTRADA' | 'SALIDA'
  const [prestamoMonto, setPrestamoMonto] = useState("");
  const [prestamoTrabajador, setPrestamoTrabajador] = useState("");
  const [prestamoNota, setPrestamoNota] = useState("");
  const [isSavingPrestamo, setIsSavingPrestamo] = useState(false);
  const [prestamoError, setPrestamoError] = useState("");

  function abrirModalPrestamo() {
    setPrestamoTipo("ENTRADA");
    setPrestamoMonto("");
    setPrestamoTrabajador(user?.NombreCompleto || user?.Username || "");
    setPrestamoNota("");
    setPrestamoError("");
    setShowPrestamoModal(true);
  }

  async function handleGuardarPrestamo(e) {
    e?.preventDefault?.();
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
      await conCajaAbierta(() =>
        cajaService.registrarPrestamoCambio({
          Monto: montoNum,
          Tipo: prestamoTipo,
          Trabajador: prestamoTrabajador.trim(),
          Nota: prestamoNota.trim(),
          IdUsuario: userId ?? 1,
        })
      );

      setShowPrestamoModal(false);
      setPrestamoMonto("");
      setPrestamoNota("");
      await refresh();
    } catch (err) {
      setPrestamoError(err?.message || "Error al registrar el movimiento.");
    } finally {
      setIsSavingPrestamo(false);
    }
  }

  return {
    showPrestamoModal,
    setShowPrestamoModal,
    prestamoTipo,
    setPrestamoTipo,
    prestamoMonto,
    setPrestamoMonto,
    prestamoTrabajador,
    setPrestamoTrabajador,
    prestamoNota,
    setPrestamoNota,
    isSavingPrestamo,
    prestamoError,
    abrirModalPrestamo,
    handleGuardarPrestamo,
  };
}
