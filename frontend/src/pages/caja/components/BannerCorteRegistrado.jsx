import { formatMoney } from "../../../utils/formato";
import { fmtDate, fmtHorarioTurno } from "../utils/formatos";

export default function BannerCorteRegistrado({
  cajaData,
  selectedDate,
}) {
  const horarioHero = fmtHorarioTurno(cajaData);
  const isAutoClose = horarioHero.isAutoClose;
  const idCaja = cajaData?.IdCaja ?? cajaData?.Id;
  const tieneConteo =
    !isAutoClose && cajaData?.MontoFinal !== null && cajaData?.MontoFinal !== undefined;
  const tieneDiferencia =
    !isAutoClose && cajaData?.Diferencia !== null && cajaData?.Diferencia !== undefined;

  return (
    <div className="rounded-3xl border border-slate-700 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-5 text-white shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-inner">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-black uppercase tracking-wide border ${
                isAutoClose
                  ? "bg-slate-700/60 text-slate-200 border-slate-500/40"
                  : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
              }`}>
                {isAutoClose ? "Cierre Automático" : "Corte de Caja Registrado"}
              </span>
              {idCaja !== undefined && idCaja !== null && (
                <span className="text-xs text-slate-400 font-bold">
                  Caja #{idCaja}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-white mt-1">
              {isAutoClose
                ? `${horarioHero.closeStr} · ${cajaData?.UsuarioCierreNombre || "Sistema"}`
                : `Turno cerrado (${horarioHero.closeStr}) por ${cajaData?.UsuarioCierreNombre || "Cajero"}`}
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Apertura: {horarioHero.openStr} ({cajaData?.UsuarioAperturaNombre || "Turno Regular"}) · Fecha: {fmtDate(cajaData?.FechaApertura || selectedDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAutoClose ? (
            <div className="rounded-2xl bg-slate-100 border border-slate-200 px-4 py-2.5 text-right min-w-[130px]">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Arqueo físico</span>
              <strong className="text-lg font-black text-slate-500">
                Sin contar
              </strong>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 text-right min-w-[130px]">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Físico Contado</span>
              <strong className="text-lg font-black text-emerald-300">
                {tieneConteo ? formatMoney(cajaData.MontoFinal) : "Sin contar"}
              </strong>
            </div>
          )}

          <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 text-right min-w-[130px]">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Esperado Sistema</span>
            <strong className="text-lg font-black text-slate-200">
              {formatMoney(cajaData?.MontoActual ?? 0)}
            </strong>
          </div>

          {tieneDiferencia && (
            <div className={`rounded-2xl border px-4 py-2.5 text-right min-w-[130px] ${
              Math.abs(cajaData.Diferencia) < 0.01
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : cajaData.Diferencia > 0
                ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}>
              <span className="block text-[11px] font-extrabold uppercase tracking-wider">
                {Math.abs(cajaData.Diferencia) < 0.01 ? "Caja Cuadrada" : cajaData.Diferencia > 0 ? "Sobrante" : "Faltante"}
              </span>
              <strong className="text-lg font-black">
                {cajaData.Diferencia > 0 ? "+" : ""}{formatMoney(cajaData.Diferencia)}
              </strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
