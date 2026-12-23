import { useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { round2 } from "../../../utils/formato";
import { formatMoney } from "../../../utils/formato";

export function useGastoRapido({ user, mostrarAviso, conCajaAbierta }) {
  // Modal de Gasto Rápido
  const [showGastoModal, setShowGastoModal] = useState(false);
  const [gastoMonto, setGastoMonto] = useState("");
  const [gastoConcepto, setGastoConcepto] = useState("");
  const [gastoMetodo, setGastoMetodo] = useState("Efectivo");
  const [isSavingGasto, setIsSavingGasto] = useState(false);
  const [gastoError, setGastoError] = useState("");

  // Guardar Gasto Rápido
  const handleSaveGasto = async (e) => {
    e?.preventDefault?.();
    setGastoError("");

    const monto = Number(gastoMonto);
    if (!Number.isFinite(monto) || monto <= 0) {
      setGastoError("Ingresa un monto válido mayor a 0.");
      return;
    }
    if (!gastoConcepto.trim()) {
      setGastoError("Ingresa el concepto del gasto.");
      return;
    }

    setIsSavingGasto(true);
    try {
      const montoFinal = round2(monto);
      const conceptoFinal = gastoConcepto.trim();
      await conCajaAbierta(() =>
        cajaService.registrarGasto({
          Monto: montoFinal,
          Concepto: conceptoFinal,
          IdUsuario: user.IdUsuario,
          MetodoPago: gastoMetodo,
        })
      );

      setShowGastoModal(false);
      setGastoMonto("");
      setGastoConcepto("");
      setGastoMetodo("Efectivo");
      mostrarAviso?.("ok", `Gasto de ${formatMoney(montoFinal)} registrado: ${conceptoFinal}`);
    } catch (err) {
      setGastoError(err?.message || "Error al registrar el gasto.");
    } finally {
      setIsSavingGasto(false);
    }
  };

  return { showGastoModal, setShowGastoModal, gastoMonto, setGastoMonto, gastoConcepto, setGastoConcepto, gastoMetodo, setGastoMetodo, isSavingGasto, setIsSavingGasto, gastoError, setGastoError, handleSaveGasto };
}
