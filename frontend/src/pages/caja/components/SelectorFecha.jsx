
export default function SelectorFecha({
  selectedDate,
  setSelectedDate,
  todayStr,
  isToday,
  fechasDisponibles,
}) {
  return (
    <section className="flex flex-col gap-2.5 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-extrabold text-slate-700">Fecha consultada:</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="rounded-xl bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-xs font-extrabold text-blue-700 hover:bg-blue-100 cursor-pointer"
            >
              Volver a Hoy
            </button>
          )}
        </div>

        {/* CHIPS DE FECHAS RECIENTES */}
        {Array.isArray(fechasDisponibles) && fechasDisponibles.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 py-0.5">
            <span className="text-[11px] font-bold text-slate-400">Recientes:</span>
            {fechasDisponibles.slice(0, 6).map((f) => {
              const d = String(f).slice(0, 10);
              const active = d === selectedDate;
              return (
                <button
                  key={`fecha-${d}`}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {d === todayStr ? "Hoy" : d}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
