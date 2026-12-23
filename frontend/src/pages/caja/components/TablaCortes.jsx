import { formatMoney } from "../../../utils/formato";
import { fmtDate, fmtHorarioTurno } from "../utils/formatos";

export default function TablaCortes({
  cortesFiltrados,
  setCorteModal,
  setSelectedDate,
  setActiveTab,
}) {
  return (
    <div>
      {cortesFiltrados.length === 0 ? (
        <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
          </div>
          <p className="mt-2 text-xs font-semibold">No se encontraron cortes de caja registrados con ese criterio.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4"># Corte</th>
                <th className="py-3 px-4">Fecha & Horario</th>
                <th className="py-3 px-4">Fondo Inicial</th>
                <th className="py-3 px-4">Ventas / Gastos Ef.</th>
                <th className="py-3 px-4">Esperado Sistema</th>
                <th className="py-3 px-4">Físico Contado</th>
                <th className="py-3 px-4">Diferencia</th>
                <th className="py-3 px-4">Responsables</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {cortesFiltrados.map((corte) => {
                const isCorteCerrado = corte?.estado === "CERRADA";
                const horarioCorte = fmtHorarioTurno(corte);
                const isAutoClose = horarioCorte.isAutoClose;
                const dif = corte?.diferencia;
                const hasDif = isCorteCerrado && !isAutoClose && dif !== null && dif !== undefined;
                const prestamosEf = Number(corte?.prestamos_efectivo ?? 0);
                const prestamosDevEf = Number(corte?.prestamos_devueltos_efectivo ?? 0);
                const devVentasEf = Number(corte?.devoluciones_efectivo ?? 0);

                return (
                  <tr key={`corte-row-${corte.id_caja}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 text-sm">#{corte.id_caja}</span>
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-black ${
                          isCorteCerrado
                            ? "bg-slate-100 text-slate-700 border border-slate-200"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}>
                          {corte.estado}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <strong className="block font-bold text-slate-800">
                        {fmtDate(corte.fecha_apertura)}
                      </strong>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {horarioCorte.display}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-bold text-slate-700">
                      {formatMoney(corte.monto_inicial)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-emerald-700 font-bold block">+{formatMoney(corte.ventas_efectivo)}</span>
                      <span className="text-rose-600 font-bold block">−{formatMoney(corte.gastos_efectivo)}</span>
                      {prestamosEf > 0 && (
                        <span className="text-indigo-700 font-bold block text-[11px]">
                          +{formatMoney(prestamosEf)} Prést.
                        </span>
                      )}
                      {prestamosDevEf > 0 && (
                        <span className="text-amber-700 font-bold block text-[11px]">
                          −{formatMoney(prestamosDevEf)} Dev. prést.
                        </span>
                      )}
                      {devVentasEf > 0 && (
                        <span className="text-blue-700 font-bold block text-[11px]">
                          −{formatMoney(devVentasEf)} Dev. venta
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-black text-slate-900">
                      {formatMoney(corte.monto_actual)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {!isCorteCerrado ? (
                        <span className="text-slate-400 italic">En curso</span>
                      ) : isAutoClose || corte.monto_final === null || corte.monto_final === undefined ? (
                        <span className="font-semibold text-slate-500">Sin contar</span>
                      ) : (
                        <strong className="text-emerald-700 font-black text-sm">
                          {formatMoney(corte.monto_final)}
                        </strong>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {!hasDif ? (
                        <span className="text-slate-400">—</span>
                      ) : Math.abs(dif) < 0.01 ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700 border border-emerald-200">
                          <span>✓</span>
                          <span>Cuadrada</span>
                        </span>
                      ) : dif > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1 text-xs font-black text-blue-700 border border-blue-200">
                          <span>+{formatMoney(dif)}</span>
                          <span className="text-[10px] font-bold uppercase">(Sobrante)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-black text-rose-700 border border-rose-200">
                          <span>{formatMoney(dif)}</span>
                          <span className="text-[10px] font-bold uppercase">(Faltante)</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="block text-slate-700 font-medium">
                        <span className="text-slate-400 text-[10px] font-bold uppercase">Abrió:</span> {corte.usuario_apertura_nombre}
                      </span>
                      {isCorteCerrado && (
                        <span className="block text-slate-700 font-medium">
                          <span className="text-slate-400 text-[10px] font-bold uppercase">Cerró:</span> {corte.usuario_cierre_nombre || (isAutoClose ? "Sistema" : "—")}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCorteModal(corte)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer shadow-2xs"
                          title="Ver Ficha y Auditoría Completa"
                        >
                          <svg className="h-3.5 w-3.5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                          </svg>
                          <span>Ficha</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (corte.fecha_apertura) {
                              setSelectedDate(corte.fecha_apertura);
                              setActiveTab("MOVIMIENTOS");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer shadow-2xs"
                          title="Cargar y ver todos los movimientos de este día"
                        >
                          <svg className="h-3.5 w-3.5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                            <line x1="16" x2="16" y1="2" y2="6" />
                            <line x1="8" x2="8" y1="2" y2="6" />
                            <line x1="3" x2="21" y1="10" y2="10" />
                          </svg>
                          <span>Ver Día</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
