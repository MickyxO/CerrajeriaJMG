
export default function StockSection({ form }) {
  const {
    alertaStock,
    setAlertaStock,
    stockActual,
    setStockActual,
    stockMinimo,
    setStockMinimo,
  } = form;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={alertaStock}
          onChange={(e) => setAlertaStock(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
        <div className="flex flex-col">
          <span className="text-xs font-black text-slate-800">
            ¿Contar y controlar stock de este producto?
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Actívalo para contabilizar piezas y recibir alertas de bajo stock en el mostrador.
          </span>
        </div>
      </label>

      {alertaStock && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-slate-200/80">
          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Stock Inicial (Piezas)</label>
            <input
              type="number"
              min="0"
              step="1"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none"
              value={stockActual}
              onChange={(e) => setStockActual(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Stock Mínimo para Alerta</label>
            <input
              type="number"
              min="0"
              step="1"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              value={stockMinimo}
              onChange={(e) => setStockMinimo(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
