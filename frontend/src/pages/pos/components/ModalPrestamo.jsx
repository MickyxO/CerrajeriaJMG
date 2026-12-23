import Ventana from "../../../components/common/Ventana";
export default function ModalPrestamo({
  setShowPrestamoModal,
  setPrestamoTipo,
  prestamoTipo,
  setPrestamoMonto,
  prestamoMonto,
  handleGuardarPrestamo,
  prestamoTrabajador,
  setPrestamoTrabajador,
  prestamoNota,
  setPrestamoNota,
  prestamoError,
  isSavingPrestamo,
}) {
  return (
    <Ventana
      etiqueta="Préstamo o devolución de cambio"
      onCerrar={() => setShowPrestamoModal(false)}
      ocupado={isSavingPrestamo}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="flex w-full max-w-md flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="8" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
                <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">
                Préstamo / Devolución de Cambio
              </h3>
              <p className="text-[12px] text-slate-500 font-medium">
                Ajuste temporal de efectivo sin alterar ventas ni gastos
              </p>
            </div>
          </div>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer" aria-label="Cerrar"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Selector de Acción: Ingresar cambio vs Devolver cambio */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setPrestamoTipo("ENTRADA")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
              prestamoTipo === "ENTRADA"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>+</span>
            <span>Ingresar Cambio Prestado</span>
          </button>
          <button
            type="button"
            onClick={() => setPrestamoTipo("SALIDA")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
              prestamoTipo === "SALIDA"
                ? "bg-amber-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>-</span>
            <span>Devolver Cambio Prestado</span>
          </button>
        </div>

        {/* Mensaje explicativo del tipo seleccionado */}
        <div className={`mt-3 rounded-2xl border p-3 text-xs ${
          prestamoTipo === "ENTRADA"
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
            : "border-amber-200 bg-amber-50/70 text-amber-900"
        }`}>
          <div className="flex items-start gap-2">
            <span className="text-base">{prestamoTipo === "ENTRADA" ? "💡" : "🤝"}</span>
            <div>
              <strong className="block font-bold">
                {prestamoTipo === "ENTRADA" ? "Entrada de dinero a gaveta" : "Salida de dinero de gaveta"}
              </strong>
              <span className="text-[12px] leading-relaxed">
                {prestamoTipo === "ENTRADA"
                  ? "Se sumará al efectivo físico de la caja para que haya cambio. NO cuenta como venta ni altera ganancias."
                  : "Se retira de la caja física para devolvérselo al trabajador. NO cuenta como gasto del taller ni descuadra el corte."}
              </span>
            </div>
          </div>
        </div>

        {/* Chips Rápidos de Monto */}
        <div className="mt-3.5 flex flex-col gap-1.5">
          <span className="text-xs font-bold text-slate-500">Montos frecuentes:</span>
          <div className="grid grid-cols-4 gap-2">
            {[50, 100, 200, 500].map((monto) => (
              <button
                key={monto}
                type="button"
                onClick={() => setPrestamoMonto(String(monto))}
                className={`rounded-xl border py-2 text-center text-xs font-black transition-all cursor-pointer ${
                  prestamoMonto === String(monto)
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                ${monto}
              </button>
            ))}
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleGuardarPrestamo} className="mt-3.5 flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
              Monto ($ MXN) *
              <input
                type="number"
                step="any"
                min="1"
                required
                placeholder="0.00"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-black text-slate-900 focus:border-indigo-500 focus:outline-none"
                value={prestamoMonto}
                onChange={(e) => setPrestamoMonto(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
              ¿Quién prestó? *
              <input
                type="text"
                required
                placeholder="Nombre del trabajador"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                value={prestamoTrabajador}
                onChange={(e) => setPrestamoTrabajador(e.target.value)}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold text-slate-700">
            Nota u observaciones (opcional)
            <input
              type="text"
              placeholder="Ej. Monedas de $10 y $5, billetes de $20..."
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              value={prestamoNota}
              onChange={(e) => setPrestamoNota(e.target.value)}
            />
          </label>

          {prestamoError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-700">
              {prestamoError}
            </div>
          )}

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              data-cerrar-ventana
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSavingPrestamo}
              className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black text-white shadow-xs active:scale-95 disabled:opacity-50 cursor-pointer ${
                prestamoTipo === "ENTRADA" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>
                {isSavingPrestamo
                  ? "Registrando..."
                  : prestamoTipo === "ENTRADA"
                  ? "Ingresar a Caja"
                  : "Registrar Devolución"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
