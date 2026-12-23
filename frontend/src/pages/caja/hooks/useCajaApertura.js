import { useEffect, useRef, useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { formatMoney } from "../../../utils/formato";

export default function useCajaApertura({ userId, selectedDate, refresh }) {
  const [montoInicial, setMontoInicial] = useState("");
  const [isOpening, setIsOpening] = useState(false);
  const [aperturaError, setAperturaError] = useState(null);
  const [aperturaInfo, setAperturaInfo] = useState(null);
  const [aperturaAviso, setAperturaAviso] = useState(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    setAperturaError(null);
    setAperturaInfo(null);
    setAperturaAviso(null);
  }, [selectedDate]);

  function actualizarMontoInicial(valor) {
    setMontoInicial(valor);
    if (aperturaError) setAperturaError(null);
  }

  function normalizarMontoAlSalir() {
    const texto = String(montoInicial ?? "").trim();
    if (texto === "") {
      setMontoInicial("");
      return;
    }
    const numero = Number(texto);
    if (Number.isFinite(numero) && numero >= 0) {
      setMontoInicial(String(numero));
    }
  }

  async function handleAbrirCaja(event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    if (isSubmittingRef.current) return;

    setAperturaError(null);
    setAperturaInfo(null);
    setAperturaAviso(null);

    if (!userId) {
      setAperturaError("No se encontró el usuario. Inicia sesión nuevamente.");
      return;
    }

    const texto = String(montoInicial ?? "").trim();
    const monto = texto === "" ? 0 : Number(texto);

    if (!Number.isFinite(monto) || monto < 0) {
      setAperturaError("Ingresa un fondo inicial válido (0 o mayor).");
      return;
    }

    isSubmittingRef.current = true;
    setIsOpening(true);
    try {
      await cajaService.abrirCaja({ montoInicial: monto, idUsuario: userId });
      await refresh();
      setMontoInicial("");
      setAperturaInfo(`Caja abierta con ${formatMoney(monto)}`);
    } catch (e) {
      if (e?.status === 409) {
        setAperturaAviso(e?.message || "La caja ya estaba abierta en otro equipo.");
        await refresh().catch(() => {});
      } else {
        setAperturaError(e?.message || "No se pudo abrir la caja.");
      }
    } finally {
      isSubmittingRef.current = false;
      setIsOpening(false);
    }
  }

  return {
    montoInicial,
    setMontoInicial: actualizarMontoInicial,
    normalizarMontoAlSalir,
    isOpening,
    aperturaError,
    aperturaInfo,
    aperturaAviso,
    handleAbrirCaja,
  };
}
