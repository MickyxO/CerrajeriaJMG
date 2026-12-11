import { useCallback, useState } from "react";
import { useCatalogoVehiculos } from "../../../hooks/useCatalogoVehiculos";
import { tieneFiltroVehiculo } from "../../../utils/compatibilidad";

const VEHICULO_VACIO = { marca: "", modelo: "", anio: "" };

/**
 * Estado del vehículo seleccionado durante la venta actual en el POS.
 * Se comparte entre el buscador del POS y el modal de vincular refacción,
 * y se limpia al cobrar o vaciar el ticket.
 */
export function useVehiculoVenta() {
  const [vehiculo, setVehiculo] = useState(VEHICULO_VACIO);
  const { marcas, cargarModelosDeMarca, obtenerModelosSugeridos } = useCatalogoVehiculos({
    activo: true,
    incluirCatalogoBase: true,
  });

  const setMarca = useCallback(
    (marca) => {
      setVehiculo((prev) => ({
        ...prev,
        marca,
        modelo: prev.marca.toLowerCase() === String(marca || "").toLowerCase() ? prev.modelo : "",
      }));
      if (marca) cargarModelosDeMarca(marca);
    },
    [cargarModelosDeMarca]
  );

  const setModelo = useCallback((modelo) => {
    setVehiculo((prev) => ({ ...prev, modelo }));
  }, []);

  const setAnio = useCallback((anio) => {
    setVehiculo((prev) => ({ ...prev, anio }));
  }, []);

  const aplicarSugerencia = useCallback(
    ({ marca = "", modelo = "", anio = "" }) => {
      setVehiculo({ marca, modelo, anio });
      if (marca) cargarModelosDeMarca(marca);
    },
    [cargarModelosDeMarca]
  );

  const limpiarVehiculo = useCallback(() => {
    setVehiculo(VEHICULO_VACIO);
  }, []);

  const modelosSugeridos = obtenerModelosSugeridos(vehiculo.marca);
  const hayVehiculo = tieneFiltroVehiculo(vehiculo);

  return {
    vehiculo,
    hayVehiculo,
    marcas,
    modelosSugeridos,
    setMarca,
    setModelo,
    setAnio,
    aplicarSugerencia,
    limpiarVehiculo,
  };
}
