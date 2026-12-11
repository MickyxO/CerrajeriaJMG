import { round2, formatMoney } from "../../../utils/formato";

export default function TicketTotales({
  subtotalEditado,
  setSubtotalEditado,
  totals,
  subtotalEfectivo,
  subtotalCalculado,
  motivoAjuste,
  setMotivoAjuste,
  requiereFactura,
  montoIva,
  totalPagar,
  setRequiereFactura,
}) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
      {/* Subtotal editable */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-slate-700">Subtotal:</span>
          {subtotalEditado !== null && (
            <button
              type="button"
              onClick={() => setSubtotalEditado(null)}
              className="text-[10px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
              title="Restablecer subtotal al total de productos"
            >
              (Restablecer)
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="font-bold text-slate-500">$</span>
          <input
            type="number"
            step="any"
            min="0"
            value={subtotalEditado !== null ? subtotalEditado : (totals.total || 0)}
            onChange={(e) => setSubtotalEditado(e.target.value)}
            className="w-28 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-right text-xs font-black text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-1 focus:ring-blue-400 focus:outline-none"
            placeholder="0.00"
            title="Puedes editar el subtotal manualmente"
          />
        </div>
      </div>

      {/* Ajuste explícito (subtotal editado vs. suma de líneas) */}
      {subtotalEditado !== null && subtotalEditado !== "" && round2(subtotalEfectivo - subtotalCalculado) !== 0 && (
        <div className="flex flex-col gap-1.5 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-600">Ajuste (vs. {formatMoney(subtotalCalculado)}):</span>
            <span className={`font-black ${subtotalEfectivo - subtotalCalculado < 0 ? "text-rose-600" : "text-emerald-600"}`}>
              {subtotalEfectivo - subtotalCalculado > 0 ? "+" : "-"}
              {formatMoney(Math.abs(round2(subtotalEfectivo - subtotalCalculado)))}
            </span>
          </div>
          <input
            type="text"
            value={motivoAjuste}
            onChange={(e) => setMotivoAjuste(e.target.value)}
            maxLength={120}
            placeholder="Motivo del ajuste (opcional)"
            className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-400 focus:outline-none"
          />
        </div>
      )}

      {/* IVA si está activo */}
      {requiereFactura && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-slate-600">IVA (16%):</span>
          <span className="font-black text-slate-800">+{formatMoney(montoIva)}</span>
        </div>
      )}

      {/* Total a Pagar */}
      <div className="mt-0.5 flex items-center justify-between border-t border-slate-200 pt-1.5">
        <span className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
          Total a Pagar:
        </span>
        <span className="text-2xl font-black text-blue-700">{formatMoney(totalPagar)}</span>
      </div>

      {/* Checkbox de IVA justo debajo de Total a Pagar */}
      <div className="border-t border-slate-200/90 pt-2">
        <label className="flex items-center gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/60 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer select-none hover:bg-blue-100/50 transition-colors">
          <input
            type="checkbox"
            checked={requiereFactura}
            onChange={(e) => setRequiereFactura(e.target.checked)}
            className="h-4 w-4 rounded-md border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <div className="flex flex-1 items-center justify-between">
            <span className={requiereFactura ? "text-blue-900 font-black" : "text-slate-700 font-bold"}>
              + IVA (Factura 16%)
            </span>
            {requiereFactura && (
              <span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                +{formatMoney(montoIva)}
              </span>
            )}
          </div>
        </label>
      </div>
    </div>
  );
}
