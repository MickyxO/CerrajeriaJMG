import { useCallback, useEffect, useRef, useState } from "react";
import { agendaService } from "../../../services/agenda.service";

const INTERVALO_RECARGA_MS = 60_000;
const INTERVALO_RELOJ_MS = 30_000;
const DURACION_AVISO_MS = 8_000;

export function useAgenda() {
  const [hoy, setHoy] = useState("");
  const [registros, setRegistros] = useState([]);
  const [haCargado, setHaCargado] = useState(false);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [ocupadosIds, setOcupadosIds] = useState(() => new Set());
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  const [aviso, setAviso] = useState(null);

  const montadoRef = useRef(true);
  const abortRef = useRef(null);
  const timerAvisoRef = useRef(null);
  const haCargadoRef = useRef(false);

  const limpiarTimerAviso = useCallback(() => {
    if (timerAvisoRef.current) {
      window.clearTimeout(timerAvisoRef.current);
      timerAvisoRef.current = null;
    }
  }, []);

  const mostrarAvisoDeshacer = useCallback(
    (idAgenda, texto) => {
      limpiarTimerAviso();
      setAviso({ idAgenda, texto });
      timerAvisoRef.current = window.setTimeout(() => {
        if (montadoRef.current) {
          setAviso(null);
        }
      }, DURACION_AVISO_MS);
    },
    [limpiarTimerAviso]
  );

  const cerrarAviso = useCallback(() => {
    limpiarTimerAviso();
    setAviso(null);
  }, [limpiarTimerAviso]);

  const cargar = useCallback(async ({ silencioso = false } = {}) => {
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
      if (!montadoRef.current) return;
      setHoy(data?.hoy || "");
      setRegistros(Array.isArray(data?.registros) ? data.registros : []);
      haCargadoRef.current = true;
      setHaCargado(true);
      setErrorCarga("");
      setAhoraMs(Date.now());
    } catch (err) {
      if (err?.name === "AbortError" || !montadoRef.current) return;
      setErrorCarga(err?.message || "No se pudo cargar la agenda.");
    } finally {
      if (montadoRef.current) {
        setCargandoInicial(false);
      }
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;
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
      montadoRef.current = false;
      window.clearInterval(intervaloRecarga);
      window.clearInterval(intervaloReloj);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      limpiarTimerAviso();
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [cargar, limpiarTimerAviso]);

  const marcarOcupado = useCallback((id, activo) => {
    setOcupadosIds((prev) => {
      const next = new Set(prev);
      if (activo) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const manejarErrorConflicto = useCallback(
    (err) => {
      if (err?.status === 409 || err?.status === 404) {
        setErrorAccion(err.message || "El registro cambió en otro equipo.");
        cargar({ silencioso: true });
        return true;
      }
      return false;
    },
    [cargar]
  );

  const crearRegistro = useCallback(
    async (datos) => {
      setErrorAccion("");
      const creado = await agendaService.crear(datos);
      await cargar({ silencioso: true });
      return creado;
    },
    [cargar]
  );

  const editarRegistro = useCallback(
    async (id, datos) => {
      setErrorAccion("");
      marcarOcupado(id, true);
      try {
        const actualizado = await agendaService.actualizar(id, datos);
        await cargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        manejarErrorConflicto(err);
        throw err;
      } finally {
        if (montadoRef.current) marcarOcupado(id, false);
      }
    },
    [cargar, manejarErrorConflicto, marcarOcupado]
  );

  const cerrarRegistro = useCallback(
    async (registro, estado, textoAviso) => {
      const id = registro.IdAgenda;
      setErrorAccion("");
      marcarOcupado(id, true);
      try {
        const actualizado = await agendaService.cerrar(id, estado);
        if (!montadoRef.current) return actualizado;
        mostrarAvisoDeshacer(id, textoAviso);
        await cargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (!montadoRef.current) return null;
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(err?.message || "No se pudo actualizar el registro.");
        }
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(id, false);
      }
    },
    [cargar, manejarErrorConflicto, marcarOcupado, mostrarAvisoDeshacer]
  );

  const reabrirRegistro = useCallback(
    async (id) => {
      setErrorAccion("");
      marcarOcupado(id, true);
      try {
        const reabierto = await agendaService.reabrir(id);
        if (!montadoRef.current) return reabierto;
        setAviso((actual) => {
          if (actual?.idAgenda === id) {
            limpiarTimerAviso();
            return null;
          }
          return actual;
        });
        await cargar({ silencioso: true });
        return reabierto;
      } catch (err) {
        if (!montadoRef.current) return null;
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(err?.message || "No se pudo reabrir el registro.");
        }
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(id, false);
      }
    },
    [cargar, limpiarTimerAviso, manejarErrorConflicto, marcarOcupado]
  );

  const deshacerAviso = useCallback(async () => {
    if (!aviso?.idAgenda) return;
    await reabrirRegistro(aviso.idAgenda);
  }, [aviso, reabrirRegistro]);

  return {
    hoy,
    registros,
    haCargado,
    cargandoInicial,
    errorCarga,
    errorAccion,
    limpiarErrorAccion: () => setErrorAccion(""),
    ocupadosIds,
    ahoraMs,
    aviso,
    cerrarAviso,
    deshacerAviso,
    recargar: () => cargar({ silencioso: haCargadoRef.current }),
    crearRegistro,
    editarRegistro,
    cerrarRegistro,
    reabrirRegistro,
  };
}
