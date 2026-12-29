import { useCallback, useEffect, useRef, useState } from "react";
import { agendaService } from "../../../services/agenda.service";
import { useDatosAgenda } from "../../../hooks/useDatosAgenda";

const DURACION_AVISO_MS = 8_000;

export function useAgenda() {
  const {
    hoy,
    registros,
    haCargado,
    cargandoInicial,
    errorCarga,
    ahoraMs,
    recargar,
  } = useDatosAgenda();

  const [errorAccion, setErrorAccion] = useState("");
  const [ocupadosIds, setOcupadosIds] = useState(() => new Set());
  const [aviso, setAviso] = useState(null);

  const montadoRef = useRef(true);
  const timerAvisoRef = useRef(null);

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

  useEffect(() => {
    montadoRef.current = true;
    recargar({ silencioso: true });

    return () => {
      montadoRef.current = false;
      limpiarTimerAviso();
    };
  }, [recargar, limpiarTimerAviso]);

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
        recargar({ silencioso: true });
        return true;
      }
      return false;
    },
    [recargar]
  );

  const crearRegistro = useCallback(
    async (datos) => {
      setErrorAccion("");
      const creado = await agendaService.crear(datos);
      await recargar({ silencioso: true });
      return creado;
    },
    [recargar]
  );

  const editarRegistro = useCallback(
    async (id, datos) => {
      setErrorAccion("");
      marcarOcupado(id, true);
      try {
        const actualizado = await agendaService.actualizar(id, datos);
        await recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        manejarErrorConflicto(err);
        throw err;
      } finally {
        if (montadoRef.current) marcarOcupado(id, false);
      }
    },
    [recargar, manejarErrorConflicto, marcarOcupado]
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
        await recargar({ silencioso: true });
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
    [recargar, manejarErrorConflicto, marcarOcupado, mostrarAvisoDeshacer]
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
        await recargar({ silencioso: true });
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
    [recargar, limpiarTimerAviso, manejarErrorConflicto, marcarOcupado]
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
    recargar,
    crearRegistro,
    editarRegistro,
    cerrarRegistro,
    reabrirRegistro,
  };
}
