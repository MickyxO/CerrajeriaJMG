import Ventana from "../../../components/common/Ventana";
import { RefreshCw } from "lucide-react";
import { useAnulacionPrevia } from "../../../components/ventas/useAnulacionPrevia";
import { estadoAvisoAnulacion, motivoAnulacionValido } from "../../../utils/anulacion";

export default function AnularVentaModal({
  ventaAccion,
  motivoAccion,
  setMotivoAccion,
  accionError,
  isAccionando,
  setVentaAccion,
  doAnularVenta,
}) {
  const { previa, cargando, error, recargar } = useAnulacionPrevia(
    ventaAccion?.id,
    Boolean(ventaAccion?.id)
  );
  const aviso = estadoAvisoAnulacion({ previa, cargando, error });
  const confirmarDeshabilitado =
    isAccionando || !aviso.puedeConfirmar || !motivoAnulacionValido(motivoAccion);

  async function handleConfirmar() {
    if (confirmarDeshabilitado) return;
    const res = await doAnularVenta({ conDevolucionEsperada: previa.conDevolucion });
    if (res?.conflicto) recargar();
  }

  return (
    <Ventana
      etiqueta={`Anular venta ${ventaAccion.id}`}
      onCerrar={() => setVentaAccion(null)}
      ocupado={isAccionando}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 className="text-base font-black text-slate-800">
          ¿Anular Venta #{ventaAccion.id}?
        </h3>

        <div className={`mt-3 rounded-2xl border p-3 text-xs font-medium ${aviso.claseCaja}`}>
          <p>{aviso.texto}</p>
          {aviso.tipo === "error" && (
            <button
              type="button"
              onClick={recargar}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reintentar</span>
            </button>
          )}
        </div>

        <div className="my-4">
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            <span>Motivo de anulación (obligatorio):</span>
            <input
              type="text"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              value={motivoAccion}
              onChange={(e) => setMotivoAccion(e.target.value)}
              placeholder="Ej: Cliente canceló, cobro duplicado..."
              disabled={isAccionando}
            />
          </label>
        </div>

        {accionError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700">
            {accionError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            data-cerrar-ventana
            disabled={isAccionando}
            className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={confirmarDeshabilitado}
            className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-black text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isAccionando ? "Anulando…" : "Anular Venta"}
          </button>
        </div>
      </div>
    </Ventana>
  );
}
