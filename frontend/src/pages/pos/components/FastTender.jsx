import { formatMoney } from "../../../utils/formato";

export default function FastTender({ cambio, setMontoRecibido, totalPagar, suggestedBills, montoRecibido }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
          Pago en Efectivo
        </span>
        {cambio > 0 && (
          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-black text-white">
            Cambio: {formatMoney(cambio)}
          </span>
        )}
      </div>

      {/* Botones rápidos de billetes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMontoRecibido(String(totalPagar))}
          className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-xs hover:bg-emerald-100 cursor-pointer"
        >
          Exacto ({formatMoney(totalPagar)})
        </button>
        {suggestedBills.map((bill) => (
          <button
            key={bill}
            type="button"
            onClick={() => setMontoRecibido(String(bill))}
            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-xs hover:bg-emerald-100 cursor-pointer"
          >
            ${bill}
          </button>
        ))}
      </div>

      {/* Input de monto recibido */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-emerald-800">Recibido: $</span>
        <input
          type="number"
          placeholder="0.00"
          className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 focus:border-emerald-500 focus:outline-none"
          value={montoRecibido}
          onChange={(e) => setMontoRecibido(e.target.value)}
        />
      </div>
    </div>
  );
}
