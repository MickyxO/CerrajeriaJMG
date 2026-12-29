import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { itemsService } from "../../../services/items.service";
import { coincideArticulo, prepararConsulta } from "../../../utils/busquedaPalabras";
import { MAX_RESULTADOS_BUSCADOR } from "../utils/compras";

export function useBuscadorCompras() {
  const [articulos, setArticulos] = useState([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [haCargadoCatalogo, setHaCargadoCatalogo] = useState(false);
  const [errorCatalogo, setErrorCatalogo] = useState("");
  const [consulta, setConsulta] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);

  const montadoRef = useRef(true);
  const solicitudIdRef = useRef(0);
  const haCargadoRef = useRef(false);

  const cargarCatalogo = useCallback(async ({ silencioso = false } = {}) => {
    const idSolicitud = ++solicitudIdRef.current;

    if (!silencioso && !haCargadoRef.current) {
      setCargandoCatalogo(true);
    }

    try {
      const data = await itemsService.getPosCatalogo({
        incluyeItems: true,
        incluyeServicios: true,
        soloConStock: false,
      });
      if (!montadoRef.current || solicitudIdRef.current !== idSolicitud) return;
      setArticulos(Array.isArray(data?.articulos) ? data.articulos : []);
      haCargadoRef.current = true;
      setHaCargadoCatalogo(true);
      setErrorCatalogo("");
    } catch (err) {
      if (!montadoRef.current || solicitudIdRef.current !== idSolicitud) return;
      if (!silencioso || !haCargadoRef.current) {
        setErrorCatalogo(err?.message || "No se pudo cargar el catálogo.");
      }
    } finally {
      if (montadoRef.current && solicitudIdRef.current === idSolicitud) {
        setCargandoCatalogo(false);
      }
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    cargarCatalogo({ silencioso: false });

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        cargarCatalogo({ silencioso: true });
      }
    };

    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      montadoRef.current = false;
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [cargarCatalogo]);

  const { resultados, cantidadExtras } = useMemo(() => {
    const q = prepararConsulta(consulta);
    if (q.vacia || q.palabras.length === 0) {
      return { resultados: [], cantidadExtras: 0 };
    }

    const coincidencias = [];
    let total = 0;

    for (const art of articulos) {
      if (!art || art.EsServicio) continue;
      if (coincideArticulo(art, q)) {
        total += 1;
        if (coincidencias.length < MAX_RESULTADOS_BUSCADOR) {
          coincidencias.push(art);
        }
      }
    }

    return {
      resultados: coincidencias,
      cantidadExtras: Math.max(0, total - MAX_RESULTADOS_BUSCADOR),
    };
  }, [articulos, consulta]);

  const cambiarConsulta = useCallback((valor) => {
    setConsulta(valor);
    setIndiceActivo(-1);
    setAbierto(String(valor ?? "").trim().length > 0);
  }, []);

  const limpiarConsulta = useCallback(() => {
    setConsulta("");
    setIndiceActivo(-1);
    setAbierto(false);
  }, []);

  const restaurarConsultaSiVacia = useCallback((texto) => {
    const limpio = String(texto ?? "");
    if (!limpio.trim()) return;
    setConsulta((actual) => (String(actual ?? "").trim() === "" ? limpio : actual));
  }, []);

  const recargarCatalogo = useCallback(
    (opciones) => {
      const silencioso = Boolean(opciones?.silencioso);
      return cargarCatalogo({ silencioso });
    },
    [cargarCatalogo]
  );

  return {
    articulos,
    cargandoCatalogo,
    haCargadoCatalogo,
    errorCatalogo,
    recargarCatalogo,
    consulta,
    setConsulta: cambiarConsulta,
    limpiarConsulta,
    restaurarConsultaSiVacia,
    resultados,
    cantidadExtras,
    abierto,
    setAbierto,
    indiceActivo,
    setIndiceActivo,
  };
}
