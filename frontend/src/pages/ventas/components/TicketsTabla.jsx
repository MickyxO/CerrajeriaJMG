import { CalendarRange, Receipt } from "lucide-react";
import { formatFechaHoraDetallada, formatMoney } from "../../../utils/formato";
import { DetalleAnulacionTicket, EtiquetaEstadoTicket } from "./EstadoTicket";
import { obtenerClienteVisible } from "../hooks/useVentasLista";

export default function TicketsTabla({
  ventas,
  isLoading,
  abrirTicket,
  mensajeVacio,
  mostrarBuscarTodas,
  onBuscarTodas,
}) {
  return (
    <div className="hidden xl:block overflow-x-auto">
      <table className="w-full table-fixed text-left border-collapse text-sm">
        <colgroup>
          <col className="w-[184px]" />
          <col />
          <col className="w-[148px]" />
          <col className="w-[128px]" />
          <col className="w-[144px]" />
        </colgroup>
        <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-black text-xs uppercase tracking-wider">
          <tr>
            <th className="py-3 px-3 whitespace-nowrap">Folio y fecha</th>
            <th className="py-3 px-3">Concepto</th>
            <th className="py-3 px-3 whitespace-nowrap">Pago y estado</th>
            <th className="py-3 px-3 text-right whitespace-nowrap">Total</th>
            <th className="py-3 px-3 text-center whitespace-nowrap">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {!isLoading && ventas.length === 0 && mensajeVacio ? (
            <tr>
              <td colSpan={5} className="py-12 px-4 text-center">
                <div className="flex flex-col items-center gap-3">
                  <p className="text-sm text-slate-500 font-medium">{mensajeVacio}</p>
                  {mostrarBuscarTodas && (
                    <button
                      type="button"
                      onClick={onBuscarTodas}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
                    >
                      <CalendarRange className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Buscar en todas las fechas</span>
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ) : null}

          {ventas.map((v) => {
            const concepto = v.Concepto || "Venta en mostrador";
            const metodoPago = v.MetodoPago || "Efectivo";
            const clienteVisible = obtenerClienteVisible(v);

            return (
              <tr key={v.IdVenta} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3 px-3 align-top">
                  <div className="font-black text-slate-900 text-sm whitespace-nowrap">
                    <span className="text-xs text-slate-400">#</span>
                    {v.IdVenta}
                  </div>
                  <div className="mt-0.5 font-medium text-slate-600 text-xs whitespace-nowrap">
                    {formatFechaHoraDetallada(v.FechaVenta)}
                  </div>
                </td>

                <td className="py-3 px-3 align-top min-w-0">
                  <p
                    className="font-bold text-slate-800 text-sm leading-snug line-clamp-2 break-words"
                    title={concepto}
                  >
                    {concepto}
                  </p>
                  {clienteVisible && (
                    <p
                      className="mt-0.5 text-xs font-medium text-slate-500 truncate"
                      title={clienteVisible}
                    >
                      Cliente: {clienteVisible}
                    </p>
                  )}
                  <DetalleAnulacionTicket venta={v} className="mt-1" />
                </td>

                <td className="py-3 px-3 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className="inline-flex items-center max-w-full truncate px-2.5 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 whitespace-nowrap"
                      title={metodoPago}
                    >
                      {metodoPago}
                    </span>
                    <EtiquetaEstadoTicket venta={v} />
                  </div>
                </td>

                <td className="py-3 px-3 align-top text-right font-black text-slate-900 text-sm tabular-nums whitespace-nowrap">
                  {formatMoney(v.Total)}
                </td>

                <td className="py-3 px-3 align-top text-center">
                  <button
                    type="button"
                    onClick={() => abrirTicket(v.IdVenta)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[32px] px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-all border border-indigo-200 whitespace-nowrap cursor-pointer"
                  >
                    <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
