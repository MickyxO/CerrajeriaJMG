

export default function DetallesExtraTicket({ setShowExtraDetails, showExtraDetails, nombreCliente, setNombreCliente, notas, setNotas }) {
  return (
    <div className="border-t border-slate-100 pt-1.5">
      <button
        type="button"
        onClick={() => setShowExtraDetails(!showExtraDetails)}
        className="flex min-h-[44px] lg:min-h-0 items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
      >
        <svg className="h-3.5 w-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {showExtraDetails ? (
            <polyline points="6 9 12 15 18 9" />
          ) : (
            <polyline points="9 18 15 12 9 6" />
          )}
        </svg>
        <span>Detalles adicionales (Cliente, Notas)</span>
      </button>

      {showExtraDetails && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <label className="flex flex-col gap-0.5 text-xs font-semibold text-slate-600">
            Cliente:
            <input
              type="text"
              placeholder="Mostrador (opcional)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              value={nombreCliente}
              onChange={(e) => setNombreCliente(e.target.value)}
            />
          </label>

          <label className="flex flex-col gap-0.5 text-xs font-semibold text-slate-600">
            Notas de venta:
            <input
              type="text"
              placeholder="Ej. Candado Phillips 50mm, llaves auto..."
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </label>
        </div>
      )}
    </div>
  );
}
