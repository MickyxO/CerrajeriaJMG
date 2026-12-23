import Ventana from "../../../components/common/Ventana";
import Select from "../../../components/common/Select";

export default function EditarGastoModal({
  editGasto,
  setEditGasto,
  accionError,
  isAccionando,
  doGuardarGasto,
}) {
  return (
    <Ventana
      etiqueta={`Editar gasto ${editGasto.id}`}
      onCerrar={() => setEditGasto(null)}
      ocupado={isAccionando}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 className="text-base font-black text-slate-800">
          Editar Gasto #{editGasto.id}
        </h3>

        <div className="my-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            <span>Monto ($):</span>
            <input
              type="number"
              inputMode="decimal"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
              value={editGasto.montoStr}
              onChange={(e) => setEditGasto((v) => ({ ...v, montoStr: e.target.value }))}
              disabled={isAccionando}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            <span>Método de Pago:</span>
            <Select
              value={editGasto.metodoPago}
              onChange={(e) => setEditGasto((v) => ({ ...v, metodoPago: e.target.value }))}
              disabled={isAccionando}
              options={["Efectivo", "Transferencia", "Tarjeta"]}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            <span>Concepto:</span>
            <input
              type="text"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              value={editGasto.concepto}
              onChange={(e) => setEditGasto((v) => ({ ...v, concepto: e.target.value }))}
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
            onClick={doGuardarGasto}
            disabled={isAccionando}
            className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {isAccionando ? "Guardando…" : "Guardar Cambios"}
          </button>
        </div>
      </div>
    </Ventana>
  );
}
