import { formatMoney } from "../../../utils/formato";

export default function ResumenTickets({
  metricas,
  enTodasLasFechas = false,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-wider">
          <span>Total Facturado</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
        </div>
        <div className="text-2xl lg:text-3xl font-black text-slate-900 mt-2">
          {formatMoney(metricas.totalFacturado)}
        </div>
        <div className="text-xs text-slate-500 font-medium mt-2">
          {metricas.countCompletadas} tickets completados con éxito
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-wider">
          <span>Tickets Emitidos</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          </div>
        </div>
        <div className="text-2xl lg:text-3xl font-black text-indigo-600 mt-2">
          {metricas.totalTickets}
        </div>
        <div className="text-xs text-slate-500 font-medium mt-2">
          {enTodasLasFechas ? "En todas las fechas" : "En el rango de fechas seleccionado"}
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-wider">
          <span>Tickets Anulados</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          </div>
        </div>
        <div className="text-2xl lg:text-3xl font-black text-rose-600 mt-2">
          {metricas.countAnuladas}
        </div>
        <div className="text-xs text-slate-500 font-medium mt-2">
          Devoluciones o errores cancelados
        </div>
      </div>
    </div>
  );
}
