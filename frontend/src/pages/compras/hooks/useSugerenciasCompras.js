import { useCallback, useEffect, useRef, useState } from "react";
import { comprasService } from "../../../services/compras.service";

export function useSugerenciasCompras() {
  const [sugerencias, setSugerencias] = useState([]);
  const [haCargado, setHaCargado] = useState(false);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const montadoRef = useRef(true);
  const haCargadoRef = useRef(false);
  const abortRef = useRef(null);

  const cargar = useCallback(async ({ silencioso = false } = {}) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silencioso && !haCargadoRef.current) {
      setCargandoInicial(true);
      setErrorCarga("");
    }

    try {
      const data = await comprasService.sugerencias({ signal: controller.signal });
      if (
        controller.signal.aborted ||
        abortRef.current !== controller ||
        !montadoRef.current
      ) {
        return;
      }
      const lista = Array.isArray(data?.sugerencias) ? data.sugerencias : [];
      setSugerencias(lista);
      haCargadoRef.current = true;
      setHaCargado(true);
      setErrorCarga("");
    } catch (err) {
      if (
        err?.name === "AbortError" ||
        controller.signal.aborted ||
        abortRef.current !== controller ||
        !montadoRef.current
      ) {
        return;
      }
      if (!haCargadoRef.current) {
        setErrorCarga("No se pudieron cargar las sugerencias.");
      }
    } finally {
      if (
        !controller.signal.aborted &&
        abortRef.current === controller &&
        montadoRef.current
      ) {
        setCargandoInicial(false);
      }
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    cargar({ silencioso: false });

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        cargar({ silencioso: true });
      }
    };

    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      montadoRef.current = false;
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [cargar]);

  const recargar = useCallback(
    (opciones) => {
      const silencioso = Boolean(opciones?.silencioso);
      return cargar({ silencioso });
    },
    [cargar]
  );

  return {
    sugerencias,
    haCargado,
    cargandoInicial,
    errorCarga,
    recargar,
  };
}
