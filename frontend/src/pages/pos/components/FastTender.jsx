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
      className={`flex flex-col gap-1.5 rounded-xl border p-2.5 lg:p-2 transition-colors ${
        hayFaltante
          ? "border-rose-300 bg-rose-50"
          : "border-emerald-200 bg-emerald-50/60"
      }`}
    >
      {/* Fila 1: monto recibido + cambio o faltante */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`shrink-0 text-xs font-bold ${
            hayFaltante ? "text-rose-800" : "text-emerald-800"
          }`}
        >
          Recibido $
        </span>
        <input
          type="text"
          inputMode="decimal"
          placeholder="Vacío = pago exacto"
          title="Vacío = pago exacto"
          aria-label="Efectivo recibido (vacío = pago exacto)"
          className={`min-h-[44px] lg:min-h-0 lg:h-9 min-w-[88px] flex-1 rounded-lg border bg-white px-2.5 py-1 text-sm font-bold text-slate-800 placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 focus:outline-none ${
            hayFaltante
              ? "border-rose-400 focus:border-rose-600"
              : "border-emerald-300 focus:border-emerald-500"
          }`}
          value={montoRecibido}
          onChange={handleRecibidoChange}
          onBlur={handleRecibidoBlur}
        />
        {hayFaltante ? (
          <span className="shrink-0 rounded-lg bg-rose-600 px-2 py-1 text-xs font-black tabular-nums text-white">
            Faltan {formatMoney(faltante)}
          </span>
        ) : cambio > 0 ? (
          <span className="shrink-0 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-black tabular-nums text-white">
            Cambio: {formatMoney(cambio)}
          </span>
        ) : null}
      </div>

      {/* Fila 2: Exacto y billetes sugeridos */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => setMontoRecibido(String(totalPagar))}
          className="min-h-[44px] lg:min-h-0 lg:h-[30px] rounded-lg border border-emerald-300 bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-800 shadow-2xs hover:bg-emerald-100 cursor-pointer"
        >
          Exacto ({formatMoney(totalPagar)})
        </button>
        {suggestedBills.map((bill) => (
          <button
            key={bill}
            type="button"
            onClick={() => setMontoRecibido(String(bill))}
            className="min-h-[44px] lg:min-h-0 lg:h-[30px] rounded-lg border border-emerald-300 bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-800 shadow-2xs hover:bg-emerald-100 cursor-pointer"
          >
            ${bill}
          </button>
        ))}
      </div>
    </div>
  );
}
