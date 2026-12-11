import { useEffect, useRef, useState } from "react";
import { refaccionesService } from "../services/refacciones.service";
import { buscarRefaccionesLocal } from "../utils/busquedaRefacciones";

const DEBOUNCE_MS = 250;
const LIMITE = 30;

function esFisicoActivo(it) {
  if (it.Activo === false || it.activo === false) return false;
  return !it.EsServicio && it.ClasificacionCategoria !== "Servicio" && it.NombreCategoria !== "Servicios";
}

/**
 * Búsqueda de refacciones en el servidor con debounce (~250 ms) y cancelación de respuestas viejas.
 * - Texto vacío sin filtro de vehículo: muestra las frecuentes del servicio (si hay `idServicio`).
 * - Soporta filtro opcional de vehículo (`vehiculo: { marca, modelo, anio }`).
 * - Si el servidor falla, cae a una búsqueda local tolerante sobre `articulosLocales`.
 */
export function useBusquedaRefacciones({
  activo,
  texto,
  idServicio,
  vehiculo = null,
  articulosLocales = [],
  limiteFrecuentes = 8,
}) {
  const [estadoFrecuentes, setEstadoFrecuentes] = useState({ clave: null, lista: [] });
  const [estadoBusqueda, setEstadoBusqueda] = useState({ clave: null, idSrv: null, lista: [], sinConexion: false });
  const contador = useRef(0);
  const localesRef = useRef(articulosLocales);

  useEffect(() => {
    localesRef.current = articulosLocales;
  }, [articulosLocales]);

  const idSrv = Number(idServicio) > 0 ? Number(idServicio) : null;
  const q = String(texto || "").trim();
  const marca = String(vehiculo?.marca || "").trim();
  const modelo = String(vehiculo?.modelo || "").trim();
  const anio = String(vehiculo?.anio || "").trim();
  const hayVehiculo = Boolean(marca || modelo || anio);
  const hayConsulta = Boolean(q || hayVehiculo);

  const claveFrecuentes = activo && idSrv ? `${idSrv}:${limiteFrecuentes}` : null;
  const claveBusqueda = activo && hayConsulta ? `${idSrv || 0}:${q}|${marca}|${modelo}|${anio}` : null;

  // Frecuentes del servicio al abrir.
  useEffect(() => {
    if (!claveFrecuentes || !idSrv) return undefined;
    const ctrl = new AbortController();
    refaccionesService
      .frecuentes(idSrv, { limit: limiteFrecuentes, signal: ctrl.signal })
      .then((r) => {
        if (!ctrl.signal.aborted) {
          setEstadoFrecuentes({ clave: claveFrecuentes, lista: Array.isArray(r) ? r : [] });
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setEstadoFrecuentes({ clave: claveFrecuentes, lista: [] });
        }
      });
    return () => ctrl.abort();
  }, [claveFrecuentes, idSrv, limiteFrecuentes]);

  // Búsqueda con debounce; cada ejecución invalida a la anterior.
  useEffect(() => {
    if (!claveBusqueda) {
      contador.current += 1;
      return undefined;
    }

    const miTurno = ++contador.current;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await refaccionesService.buscar(q, {
          idServicio: idSrv,
          marca: marca || undefined,
          modelo: modelo || undefined,
          anio: anio || undefined,
          limit: LIMITE,
          signal: ctrl.signal,
        });
        if (miTurno !== contador.current || ctrl.signal.aborted) return;
        setEstadoBusqueda({
          clave: claveBusqueda,
          idSrv,
          lista: Array.isArray(r) ? r : [],
          sinConexion: false,
        });
      } catch {
        if (miTurno !== contador.current || ctrl.signal.aborted) return;
        const respaldo = buscarRefaccionesLocal(
          localesRef.current.filter(esFisicoActivo),
          q,
          LIMITE,
          hayVehiculo ? { marca, modelo, anio } : null
        );
        setEstadoBusqueda({
          clave: claveBusqueda,
          idSrv,
          lista: respaldo,
          sinConexion: true,
        });
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [claveBusqueda, q, idSrv, marca, modelo, anio, hayVehiculo]);

  const frecuentes = claveFrecuentes && estadoFrecuentes.clave === claveFrecuentes ? estadoFrecuentes.lista : [];
  const cargandoFrecuentes = Boolean(claveFrecuentes) && estadoFrecuentes.clave !== claveFrecuentes;
  const cargando = Boolean(claveBusqueda) && estadoBusqueda.clave !== claveBusqueda;
  const resultados = claveBusqueda && estadoBusqueda.idSrv === idSrv ? estadoBusqueda.lista : [];
  const sinConexion = Boolean(claveBusqueda) && estadoBusqueda.clave === claveBusqueda && estadoBusqueda.sinConexion;

  return {
    resultados,
    frecuentes,
    cargando,
    cargandoFrecuentes,
    sinConexion,
    hayTexto: hayConsulta,
    hayVehiculo,
  };
}
