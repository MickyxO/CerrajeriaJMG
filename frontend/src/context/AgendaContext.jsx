import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { agendaService } from "../services/agenda.service";
import { useAuth } from "../hooks/useAuth";
import { AgendaContext } from "./agendaContext";

const INTERVALO_RECARGA_MS = 60_000;
const INTERVALO_RELOJ_MS = 30_000;

export function AgendaProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [hoy, setHoy] = useState("");
  const [registros, setRegistros] = useState([]);
  const [haCargado, setHaCargado] = useState(false);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());

  const abortRef = useRef(null);
  const haCargadoRef = useRef(false);

  const cargar = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!isAuthenticated) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (!silencioso && !haCargadoRef.current) {
        setCargandoInicial(true);
      }

      try {
        const data = await agendaService.listar({ signal: controller.signal });
        if (controller.signal.aborted || abortRef.current !== controller) return;
        setHoy(data?.hoy || "");
        setRegistros(Array.isArray(data?.registros) ? data.registros : []);
        haCargadoRef.current = true;
        setHaCargado(true);
        setErrorCarga("");
        setAhoraMs(Date.now());
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          controller.signal.aborted ||
          abortRef.current !== controller
        ) {
          return;
        }
        setErrorCarga(err?.message || "No se pudo cargar la agenda.");
      } finally {
        if (!controller.signal.aborted && abortRef.current === controller) {
          setCargandoInicial(false);
        }
      }
    },
    [isAuthenticated]
  );

  const recargar = useCallback(
    (opciones) => {
      const silencioso =
        opciones && typeof opciones.silencioso === "boolean"
          ? opciones.silencioso
          : haCargadoRef.current;
      return cargar({ silencioso });
    },
    [cargar]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      return undefined;
    }

    cargar({ silencioso: false });

    const intervaloRecarga = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        cargar({ silencioso: true });
      }
    }, INTERVALO_RECARGA_MS);

    const intervaloReloj = window.setInterval(() => {
      setAhoraMs(Date.now());
    }, INTERVALO_RELOJ_MS);

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        setAhoraMs(Date.now());
        cargar({ silencioso: true });
      }
    };

    document.addEventListener("visibilitychange", alCambiarVisibilidad);

    return () => {
      window.clearInterval(intervaloRecarga);
      window.clearInterval(intervaloReloj);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [isAuthenticated, cargar]);

  const value = useMemo(
    () => ({
      hoy,
      registros,
      haCargado,
      cargandoInicial,
      errorCarga,
      ahoraMs,
      recargar,
    }),
    [hoy, registros, haCargado, cargandoInicial, errorCarga, ahoraMs, recargar]
  );

  return <AgendaContext.Provider value={value}>{children}</AgendaContext.Provider>;
}
