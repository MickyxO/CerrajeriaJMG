import { useCallback, useEffect, useRef, useState } from "react";
import { ventasService } from "../../services/ventas.service";

// Consulta qué ocurrirá al anular una venta (GET /getanulacionprevia/:id).
// Ignora respuestas viejas al cambiar de venta, cerrar el diálogo o recargar.
export function useAnulacionPrevia(idVenta, activo = true) {
  const [version, setVersion] = useState(0);
  const [estado, setEstado] = useState({
    clave: null,
    previa: null,
    error: null,
  });
  const solicitudIdRef = useRef(0);

  const claveActual = activo && idVenta ? `${idVenta}:${version}` : null;

  const recargar = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const idSolicitud = ++solicitudIdRef.current;

    if (!claveActual) {
      Promise.resolve().then(() => {
        if (solicitudIdRef.current !== idSolicitud) return;
        setEstado({ clave: null, previa: null, error: null });
      });
      return undefined;
    }

    const controller = new AbortController();

    ventasService
      .getAnulacionPrevia(idVenta, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted || solicitudIdRef.current !== idSolicitud) return;
        const previa = res?.data ?? res ?? null;
        setEstado({ clave: claveActual, previa, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted || solicitudIdRef.current !== idSolicitud) return;
        if (err?.name === "AbortError") return;
        setEstado({
          clave: claveActual,
          previa: null,
          error: err?.message || "No se pudo revisar la venta.",
        });
      });

    return () => {
      controller.abort();
    };
  }, [claveActual, idVenta]);

  if (!claveActual) {
    return { previa: null, cargando: false, error: null, recargar };
  }

  if (estado.clave !== claveActual) {
    return { previa: null, cargando: true, error: null, recargar };
  }

  return {
    previa: estado.previa,
    cargando: false,
    error: estado.error,
    recargar,
  };
}

export default useAnulacionPrevia;
