import { round2, formatMoney } from "../../../utils/formato";

export default function FastTender({
  cambio,
  faltante = 0,
  setMontoRecibido,
  totalPagar,
  suggestedBills,
  montoRecibido,
}) {
  const hayFaltante = faltante > 0;

  const handleRecibidoChange = (e) => {
    const raw = e.target.value.replace(",", ".");
    if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
      setMontoRecibido(raw);
    }
  };

  const handleRecibidoBlur = () => {
    const texto = String(montoRecibido ?? "").trim();
    if (texto === "") {
      setMontoRecibido("");
      return;
    }
    const n = Number(texto);
    if (Number.isFinite(n)) {
      setMontoRecibido(String(round2(n)));
    }
  };

  return (
    <div
      className={`flex flex-col gap-2 rounded-2xl border p-3 transition-colors ${
        hayFaltante
          ? "border-rose-300 bg-rose-50"
          : "border-emerald-200 bg-emerald-50/60"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`text-xs font-extrabold uppercase tracking-wider ${
            hayFaltante ? "text-rose-900" : "text-emerald-900"
          }`}
        >
          Pago en Efectivo
        </span>
        {hayFaltante ? (
          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-black text-white">
            Faltan {formatMoney(faltante)}
          </span>
        ) : cambio > 0 ? (
          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-black text-white">
            Cambio: {formatMoney(cambio)}
          </span>
        ) : null}
      </div>

      {/* Botones rápidos de billetes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMontoRecibido(String(totalPagar))}
          className="min-h-[44px] rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs hover:bg-emerald-100 cursor-pointer"
        >
          Exacto ({formatMoney(totalPagar)})
        </button>
        {suggestedBills.map((bill) => (
          <button
            key={bill}
            type="button"
            onClick={() => setMontoRecibido(String(bill))}
            className="min-h-[44px] rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs hover:bg-emerald-100 cursor-pointer"
          >
            ${bill}
          </button>
        ))}
      </div>

      {/* Input de monto recibido */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span
            className={`shrink-0 text-xs font-semibold ${
              hayFaltante ? "text-rose-800" : "text-emerald-800"
            }`}
          >
            Recibido: $
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            className={`min-h-[44px] w-full rounded-xl border bg-white px-3 py-1.5 text-sm font-bold text-slate-800 focus:outline-none ${
              hayFaltante
                ? "border-rose-400 focus:border-rose-600"
                : "border-emerald-300 focus:border-emerald-500"
            }`}
            value={montoRecibido}
            onChange={handleRecibidoChange}
            onBlur={handleRecibidoBlur}
          />
        </div>
        <p className="text-[11px] text-slate-500">Vacío = pago exacto.</p>
      </div>
    </div>
  );
}
