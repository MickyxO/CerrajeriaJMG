import { formatMoney } from "../../../utils/formato";

export default function TarjetaFondoInicial({
  isEditingMontoInicial,
  setIsEditingMontoInicial,
  montoInicialEdit,
  setMontoInicialEdit,
  handleActualizarMontoInicial,
  isUpdatingMontoInicial,
  montoInicialEditError,
  cajaData,
  resumen,
  isToday,
  estado,
  gananciaNeta,
}) {
  return (
    <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-700">
            <svg className="h-3.5 w-3.5 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" />
              <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
            </svg>
            <span>Fondo Inicial (Base de Cambio)</span>
          </span>

          {isEditingMontoInicial ? (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xl font-bold text-slate-700">$</span>
              <input
                type="number"
                className="w-32 rounded-xl border border-blue-500 bg-white px-3 py-1.5 text-lg font-black text-slate-800 focus:outline-none"
                value={montoInicialEdit}
                onChange={(e) => setMontoInicialEdit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleActualizarMontoInicial();
                  if (e.key === "Escape") setIsEditingMontoInicial(false);
                }}
              />
              <button
                type="button"
                onClick={handleActualizarMontoInicial}
                disabled={isUpdatingMontoInicial}
                className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>Guardar</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditingMontoInicial(false)}
                className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-baseline gap-3">
              <div className="text-3xl font-black text-slate-800 sm:text-4xl">
                {formatMoney(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0)}
              </div>
              {isToday && estado === "ABIERTA" && (
                <button
                  type="button"
                  onClick={() => {
                    setMontoInicialEdit(String(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0));
                    setIsEditingMontoInicial(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                >
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  </svg>
                  <span>Modificar Fondo</span>
                </button>
              )}
            </div>
          )}

          <p className="mt-1 text-xs text-slate-400 font-medium">
            Dinero con el que arrancó el mostrador. Modificable en cualquier momento.
          </p>
          {montoInicialEditError && (
            <div className="mt-1 text-xs font-bold text-rose-600">{montoInicialEditError}</div>
          )}
        </div>

        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          </svg>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="text-slate-500 font-medium">
          Ganancia Neta (Ventas - Gastos):
        </span>
        <strong className="text-base font-black text-slate-800">
          {formatMoney(gananciaNeta)}
        </strong>
      </div>
    </div>
  );
}
