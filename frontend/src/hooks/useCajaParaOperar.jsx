import { useCallback, useState } from "react";
import AbrirCajaModal from "../components/caja/AbrirCajaModal";

/**
 * Ejecuta operaciones que necesitan la caja abierta (vender, gasto, préstamo).
 * Si el servidor responde CAJA_CERRADA, pide abrirla con su fondo inicial y repite la operación.
 */
export function useCajaParaOperar({ userId }) {
  const [pedido, setPedido] = useState(null);

  const conCajaAbierta = useCallback(async (operacion, { textoBoton } = {}) => {
    try {
      return await operacion();
    } catch (err) {
      if (err?.data?.codigo !== "CAJA_CERRADA") throw err;
    }

    const abierta = await new Promise((resolver) => setPedido({ resolver, textoBoton }));
    setPedido(null);
    if (!abierta) {
      throw new Error("La caja sigue cerrada. Ábrela con su fondo inicial para continuar.");
    }
    return operacion();
  }, []);

  const abrirCajaModal = pedido ? (
    <AbrirCajaModal
      userId={userId}
      textoBoton={pedido.textoBoton}
      onAbierta={() => pedido.resolver(true)}
      onCancelar={() => pedido.resolver(false)}
    />
  ) : null;

  return { conCajaAbierta, pidiendoCaja: Boolean(pedido), abrirCajaModal };
}
