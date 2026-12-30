import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { agendaService } from "../services/agenda.service";
import {
  diasDelCalendario,
  marcasPorDia,
  partirFecha,
  unirCitas,
} from "../pages/agenda/utils/agenda";

function sumarMeses({ anio, mes }, delta) {
  const total = anio * 12 + (mes - 1) + delta;
  const nuevoAnio = Math.floor(total / 12);
  const nuevoMes = ((total % 12) + 12) % 12 + 1;
  return { anio: nuevoAnio, mes: nuevoMes };
}

export function useCalendarioCitas({ hoy, registros }) {
  const mesDeHoy = useMemo(() => {
    const partes = partirFecha(hoy);
    if (!partes) return null;
    return { anio: partes.anio, mes: partes.mes };
  }, [hoy]);

  const [mesManual, setMesManual] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [estadoAtendidas, setEstadoAtendidas] = useState({
    rangoKey: "",
    registros: [],
  });
  const [cargandoAtendidas, setCargandoAtendidas] = useState(false);
  const [errorAtendidas, setErrorAtendidas] = useState("");
  const [intento, setIntento] = useState(0);

  const secuenciaRef = useRef(0);

  const mesVisible = mesManual || mesDeHoy || { anio: 2026, mes: 1 };

  const dias = useMemo(
    () => diasDelCalendario(mesVisible.anio, mesVisible.mes),
    [mesVisible.anio, mesVisible.mes]
  );

  const desde = dias[0]?.fecha || "";
  const hasta = dias[dias.length - 1]?.fecha || "";
  const rangoKey = desde && hasta ? `${desde}:${hasta}` : "";

  useEffect(() => {
    if (!hoy || !desde || !hasta) {
      return undefined;
    }

    const controller = new AbortController();
    const seq = ++secuenciaRef.current;

    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted || seq !== secuenciaRef.current) return null;
        setCargandoAtendidas(true);
        setErrorAtendidas("");
        return agendaService.citasAtendidas({ desde, hasta, signal: controller.signal });
      })
      .then((res) => {
        if (!res || controller.signal.aborted || seq !== secuenciaRef.current) return;
        setEstadoAtendidas({
          rangoKey,
          registros: Array.isArray(res?.registros) ? res.registros : [],
        });
        setCargandoAtendidas(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || seq !== secuenciaRef.current || err?.name === "AbortError") {
          return;
        }
        setErrorAtendidas(err?.message || "No se pudieron cargar las citas atendidas.");
        setCargandoAtendidas(false);
      });

    return () => {
      controller.abort();
    };
  }, [hoy, desde, hasta, rangoKey, registros, intento]);

  const atendidasDelRango = useMemo(
    () => (estadoAtendidas.rangoKey === rangoKey ? estadoAtendidas.registros : []),
    [estadoAtendidas, rangoKey]
  );

  const citas = useMemo(
    () => unirCitas(registros, atendidasDelRango),
    [registros, atendidasDelRango]
  );

  const marcas = useMemo(() => marcasPorDia(citas, hoy), [citas, hoy]);

  const elegirDia = useCallback((fecha) => {
    if (!fecha) return;
    setSeleccionado((actual) => {
      if (actual === fecha) return null;
      const partes = partirFecha(fecha);
      if (partes) {
        setMesManual((mesActual) => {
          const base = mesActual || mesDeHoy;
          if (!base || base.anio !== partes.anio || base.mes !== partes.mes) {
            return { anio: partes.anio, mes: partes.mes };
          }
          return mesActual;
        });
      }
      return fecha;
    });
  }, [mesDeHoy]);

  const verTodas = useCallback(() => {
    setSeleccionado(null);
  }, []);

  const irMes = useCallback(
    (delta) => {
      setMesManual((actual) => {
        const base = actual || mesDeHoy || { anio: 2026, mes: 1 };
        return sumarMeses(base, delta);
      });
      setSeleccionado(null);
    },
    [mesDeHoy]
  );

  const irHoy = useCallback(() => {
    setMesManual(null);
    setSeleccionado(hoy || null);
  }, [hoy]);

  const reintentarAtendidas = useCallback(() => {
    setIntento((n) => n + 1);
  }, []);

  return {
    mesVisible,
    dias,
    marcas,
    citas,
    seleccionado,
    elegirDia,
    verTodas,
    irMes,
    irHoy,
    cargandoAtendidas,
    errorAtendidas,
    reintentarAtendidas,
  };
}
