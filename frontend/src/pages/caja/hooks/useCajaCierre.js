import { useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { formatMoney } from "../../../utils/formato";

export default function useCajaCierre({ userId, estado, efectivoEnCaja, refresh }) {
  // Modificar Fondo Inicial (Monto Inicial)
  const [isEditingMontoInicial, setIsEditingMontoInicial] = useState(false);
  const [montoInicialEdit, setMontoInicialEdit] = useState("");
  const [isUpdatingMontoInicial, setIsUpdatingMontoInicial] = useState(false);
  const [montoInicialEditError, setMontoInicialEditError] = useState(null);
  const [montoInicialEditInfo, setMontoInicialEditInfo] = useState(null);

  // Cierre de Caja
  const [showCerrarModal, setShowCerrarModal] = useState(false);
  const [montoFinalFisico, setMontoFinalFisico] = useState("");
  const [cerrarError, setCerrarError] = useState(null);
  const [isClosing, setIsClosing] = useState(false);

  async function handleActualizarMontoInicial() {
    setMontoInicialEditError(null);
    setMontoInicialEditInfo(null);

    if (!userId) {
      setMontoInicialEditError("No se encontró el usuario. Inicia sesión nuevamente.");
      return;
    }

    const n = Number(montoInicialEdit);
    if (!Number.isFinite(n) || n < 0) {
      setMontoInicialEditError("Ingresa un monto inicial válido.");
      return;
    }

    setIsUpdatingMontoInicial(true);
    try {
      const res = await cajaService.actualizarMontoInicial({ montoInicial: n, idUsuario: userId });
      const diff = Number(res?.data?.diferencia_aplicada ?? 0);
      setIsEditingMontoInicial(false);
      await refresh();
      if (Number.isFinite(diff) && diff !== 0) {
        setMontoInicialEditInfo(`Fondo actualizado. Ajuste a caja: ${formatMoney(diff)}.`);
      }
    } catch (e) {
      setMontoInicialEditError(e?.message || "Error al actualizar fondo inicial.");
    } finally {
      setIsUpdatingMontoInicial(false);
    }
  }

  function openCerrarModal() {
    setCerrarError(null);
    const suggested = efectivoEnCaja;
    if (suggested !== undefined && suggested !== null && suggested !== "") {
      const n = Number(suggested);
      if (Number.isFinite(n)) setMontoFinalFisico(String(n));
    }
    setShowCerrarModal(true);
  }

  async function handleCerrarCajaDefinitivo() {
    setCerrarError(null);
    if (!userId) {
      setCerrarError("No se encontró el usuario. Inicia sesión nuevamente.");
      return;
    }
    if (estado !== "ABIERTA") {
      setCerrarError("No hay caja abierta para cerrar.");
      return;
    }

    const n = Number(montoFinalFisico);
    if (!Number.isFinite(n) || n < 0) {
      setCerrarError("Ingresa el monto final físico en efectivo.");
      return;
    }

    setIsClosing(true);
    try {
      await cajaService.cerrarCaja({ montoFinalFisico: n, idUsuario: userId });
      await refresh();
      setShowCerrarModal(false);
      setMontoFinalFisico("");
    } catch (e) {
      setCerrarError(e?.message || "No se pudo cerrar la caja.");
    } finally {
      setIsClosing(false);
    }
  }

  return {
    isEditingMontoInicial,
    setIsEditingMontoInicial,
    montoInicialEdit,
    setMontoInicialEdit,
    isUpdatingMontoInicial,
    montoInicialEditError,
    montoInicialEditInfo,
    handleActualizarMontoInicial,
    showCerrarModal,
    setShowCerrarModal,
    montoFinalFisico,
    setMontoFinalFisico,
    cerrarError,
    isClosing,
    openCerrarModal,
    handleCerrarCajaDefinitivo,
  };
}
