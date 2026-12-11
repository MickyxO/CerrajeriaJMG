import { useCallback, useEffect, useState } from "react";
import { itemsService } from "../services/items.service";
import { MARCAS_AUTOMOTRICES, MODELOS_COMUNES } from "../components/items/catalogConstants";

/**
 * Carga marcas y modelos vehiculares registrados en el servidor (/vehiculos/marcas y /vehiculos/modelos)
 * combinándolos con el catálogo base para autocompletar en formularios y filtros del POS.
 */
export function useCatalogoVehiculos({ activo = true, incluirCatalogoBase = true } = {}) {
  const [marcasApi, setMarcasApi] = useState([]);
  const [modelosPorMarca, setModelosPorMarca] = useState({});

  useEffect(() => {
    if (!activo) return undefined;
    let cancelado = false;
    itemsService
      .getMarcasVehiculos()
      .then((res) => {
        if (!cancelado && Array.isArray(res)) {
          setMarcasApi(res);
        }
      })
      .catch(() => {
        // Si falla la red, las constantes base siguen disponibles
      });
    return () => {
      cancelado = true;
    };
  }, [activo]);

  const cargarModelosDeMarca = useCallback((marca) => {
    const clave = String(marca || "").trim().toLowerCase();
    if (!clave) return;

    itemsService
      .getModelosVehiculos(marca)
      .then((res) => {
        if (Array.isArray(res)) {
          setModelosPorMarca((prev) => ({ ...prev, [clave]: res }));
        }
      })
      .catch(() => {
        // Ignorar errores silenciosos de autocompletado
      });
  }, []);

  const marcas = (() => {
    const set = new Set(incluirCatalogoBase ? MARCAS_AUTOMOTRICES : []);
    marcasApi.forEach((m) => {
      if (m && String(m).trim()) set.add(String(m).trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  })();

  const obtenerModelosSugeridos = useCallback(
    (marca) => {
      const marcaLimpia = String(marca || "").trim();
      if (!marcaLimpia) return [];
      const clave = marcaLimpia.toLowerCase();
      const set = new Set();

      const modelosApi = modelosPorMarca[clave] || [];
      modelosApi.forEach((m) => {
        if (m && String(m).trim()) set.add(String(m).trim());
      });

      if (incluirCatalogoBase) {
        const claveConstante = Object.keys(MODELOS_COMUNES).find(
          (k) => k.toLowerCase() === clave
        );
        if (claveConstante) {
          MODELOS_COMUNES[claveConstante].forEach((m) => set.add(m));
        }
      }

      return Array.from(set).sort((a, b) => a.localeCompare(b));
    },
    [modelosPorMarca, incluirCatalogoBase]
  );

  return {
    marcas,
    marcasApi,
    cargarModelosDeMarca,
    obtenerModelosSugeridos,
  };
}
