import { formatoFechaAnulacion } from "../../../utils/anulacion";
import { formatDateTime, formatMoney } from "../utils/formatos";

export default function TicketsTabla({
  ventas,
  isLoading,
  abrirTicket,
}) {
  return (
  <div className="hidden md:block overflow-x-auto">
    <table className="w-full text-left border-collapse text-sm">
      <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider">
        <tr>
          <th className="py-3 px-4">Folio</th>
          <th className="py-3 px-4">Fecha y Hora</th>
          <th className="py-3 px-4">Concepto</th>
          <th className="py-3 px-4">Método</th>
          
          <th className="py-3 px-4 text-center">Estado</th>
          <th className="py-3 px-4 text-right">Total</th>
          <th className="py-3 px-4 text-center">Acciones</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {!isLoading && ventas.length === 0 ? (
          <tr>
            <td colSpan={8} className="py-12 text-center text-sm text-slate-400 font-medium">
              No se encontraron tickets con los filtros aplicados.
            </td>
          </tr>
        ) : null}

        {ventas.map((v) => {
          const isAnulada =
            (v.Notas && String(v.Notas).includes("[ANULADA]")) ||
            String(v.Estado).toUpperCase() === "ANULADA" ||
            Number(v.Total) === 0;

          return (
            <tr key={v.IdVenta} className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3.5 px-4 font-black text-slate-900">
                <span className="text-xs text-slate-400">#</span>
                {v.IdVenta}
              </td>
              <td className="py-3.5 px-4 font-medium text-slate-600 text-xs whitespace-nowrap">
                {formatDateTime(v.FechaVenta)}
              </td>
              <td className="py-3.5 px-4 font-bold text-slate-800 max-w-[280px] lg:max-w-[380px] truncate" title={v.Concepto}>
                {v.Concepto || "Venta en mostrador"}
              </td>
              <td className="py-3.5 px-4">
                <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200">
                  {v.MetodoPago || "Efectivo"}
                </span>
              </td>
              
              <td className="py-3.5 px-4 text-center">
                <span
                  className={`text-xs font-black px-2.5 py-1 rounded-full border ${
                    isAnulada
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {isAnulada ? "Anulada" : "Completada"}
                </span>
                {isAnulada && formatoFechaAnulacion(v.FechaAnulacion) && (
                  <div
                    className="mt-1 text-[10px] font-semibold text-rose-600 max-w-[200px] mx-auto truncate"
                    title={v.MotivoAnulacion || undefined}
                  >
                    {formatoFechaAnulacion(v.FechaAnulacion)}
                    {v.MotivoAnulacion ? ` · ${v.MotivoAnulacion}` : ""}
                  </div>
                )}
              </td>
              <td className="py-3.5 px-4 text-right font-black text-slate-900 text-base">
                {formatMoney(v.Total)}
              </td>
              <td className="py-3.5 px-4 text-center">
                <button
                  type="button"
                  onClick={() => abrirTicket(v.IdVenta)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-all border border-indigo-200 cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                    <path d="M8 7h8M8 11h8M8 15h5" />
                  </svg>
                  <span>Ver Ticket</span>
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
  );
}
