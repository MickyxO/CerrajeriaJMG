import { formatMoney } from "../../../utils/formato";

export default function DesgloseMetodosPago({
  ventasMenosGastos,
  desgloseUnificado,
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-5 mb-2 gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 shadow-inner">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Ventas menos gastos del día</h2>
            <p className="text-xs sm:text-sm text-slate-500 font-semibold">Desglose por método de pago · No descuenta el costo de los productos</p>
          </div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-indigo-100/40 border border-indigo-200 px-6 py-3 text-right shadow-sm min-w-[200px] shrink-0 whitespace-nowrap">
          <span className="block text-[12px] font-extrabold uppercase tracking-widest text-indigo-600 mb-0.5">Total neto</span>
          <strong className="text-3xl sm:text-4xl font-black text-indigo-700 tracking-tighter">{formatMoney(ventasMenosGastos)}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {desgloseUnificado.map((item) => {
          const tieneDevoluciones = Number(item.devoluciones || 0) > 0;
          return (
            <div key={`uni-${item.metodo_pago}`} className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">
                    {item.metodo_pago === "Efectivo" ? (
                      <svg className="h-5 w-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="6" width="20" height="12" rx="2" />
                        <circle cx="12" cy="12" r="2" />
                      </svg>
                    ) : item.metodo_pago === "Tarjeta" ? (
                      <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="20" height="14" x="2" y="5" rx="2" />
                        <line x1="2" x2="22" y1="10" y2="10" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                        <line x1="12" x2="12.01" y1="18" y2="18" />
                      </svg>
                    )}
                  </span>
                  <span className="font-bold text-slate-800 text-sm">{item.metodo_pago}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Queda</span>
                  <strong className="text-base font-black text-slate-900">{formatMoney(item.queda)}</strong>
                </div>
              </div>

              <div className={`grid grid-cols-2 ${tieneDevoluciones ? "sm:grid-cols-3" : ""} gap-3 pt-1`}>
                <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-100 shadow-sm">
                  <span className="text-[12px] font-bold text-slate-500">Ventas</span>
                  <span className="text-xs font-black text-emerald-600">+{formatMoney(item.ventas)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-100 shadow-sm">
                  <span className="text-[12px] font-bold text-slate-500">Gastos</span>
                  <span className="text-xs font-black text-rose-600">−{formatMoney(item.gastos)}</span>
                </div>
                {tieneDevoluciones && (
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-blue-100 shadow-sm col-span-2 sm:col-span-1">
                    <span className="text-[12px] font-bold text-slate-500">Devoluciones</span>
                    <span className="text-xs font-black text-blue-600">−{formatMoney(item.devoluciones)}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {desgloseUnificado.length === 0 && (
          <div className="py-8 text-center text-sm font-semibold text-slate-400 border border-dashed border-slate-200 rounded-2xl lg:col-span-2">
            No hay movimientos registrados en esta fecha.
          </div>
        )}
      </div>
    </section>
  );
}
