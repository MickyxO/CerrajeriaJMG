import { useEffect, useState } from "react";
import { reportesService } from "../services/reportes.service";

export function useCompararMeses() {
  const [mesA, setMesA] = useState("");
  const [mesB, setMesB] = useState("");
  const [mismosDias, setMismosDias] = useState(true);
  const [respuesta, setRespuesta] = useState({ clave: null, datos: null, error: "" });

  const clave = `${mesA}|${mesB}|${mismosDias}`;

  useEffect(() => {
    let cancelado = false;
    reportesService
      .compararMeses({ mesA, mesB, mismosDias })
      .then((datos) => {
        if (!cancelado) setRespuesta({ clave, datos, error: "" });
      })
      .catch((err) => {
        // `datos` se conserva solo para la lista de meses; con error la pantalla no muestra sus cifras
        if (!cancelado) {
          setRespuesta((prev) => ({ clave, datos: prev.datos, error: err?.message || "No se pudieron comparar los meses." }));
        }
      });
    return () => {
      cancelado = true;
    };
  }, [clave, mesA, mesB, mismosDias]);

  return {
    datos: respuesta.datos,
    error: respuesta.error,
    loading: respuesta.clave !== clave,
    mesA,
    setMesA,
    mesB,
    setMesB,
    mismosDias,
    setMismosDias,
  };
}
