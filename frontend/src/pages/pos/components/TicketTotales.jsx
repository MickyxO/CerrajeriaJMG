import { formatMoney } from "../../../utils/formato";
import PanelDescuento from "./PanelDescuento";

export default function TicketTotales({
  subtotalCalculado,
  descuento,
  montoDescuento,
  aplicarDescuento,
  quitarDescuento,
  requiereFactura,
  montoIva,
  totalPagar,
  setRequiereFactura,
}) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
      {/* Suma de productos */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="font-bold text-slate-700">Suma de productos:</span>
        <span className="text-sm font-black tabular-nums text-slate-800">
          {formatMoney(subtotalCalculado)}
        </span>
      </div>

      {/* Botón / panel / renglón de descuento */}
      <PanelDescuento
        subtotalCalculado={subtotalCalculado}
        descuento={descuento}
        montoDescuento={montoDescuento}
        aplicarDescuento={aplicarDescuento}
        quitarDescuento={quitarDescuento}
      />

      {/* IVA si está activo */}
      {requiereFactura && (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-slate-600">IVA (16%):</span>
          <span className="font-black text-slate-800">+{formatMoney(montoIva)}</span>
        </div>
      )}

      {/* Total a pagar */}
      <div className="mt-0.5 flex items-center justify-between border-t border-slate-200 pt-1.5">
        <span className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
          Total a pagar:
        </span>
        <span className="text-2xl font-black text-blue-700">{formatMoney(totalPagar)}</span>
      </div>

      {/* Checkbox de IVA justo debajo de Total a pagar */}
      <div className="border-t border-slate-200/90 pt-2">
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/60 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer select-none hover:bg-blue-100/50 transition-colors">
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
