import { CalendarRange, ChevronRight } from "lucide-react";
import { formatFechaHoraDetallada, formatMoney } from "../../../utils/formato";
import { DetalleAnulacionTicket, EtiquetaEstadoTicket } from "./EstadoTicket";
import { obtenerClienteVisible } from "../hooks/useVentasLista";

export default function TicketsCards({
  ventas,
  isLoading,
  abrirTicket,
  mensajeVacio,
  mostrarBuscarTodas,
  onBuscarTodas,
}) {
  return (
    <div className="xl:hidden p-3 sm:p-4 bg-slate-50/50 grid grid-cols-1 md:grid-cols-2 gap-3">
      {!isLoading && ventas.length === 0 ? (
        mensajeVacio ? (
          <div className="col-span-full py-12 text-center px-4 flex flex-col items-center gap-3">
            <p className="text-sm text-slate-500 font-medium">{mensajeVacio}</p>
            {mostrarBuscarTodas && (
              <button
                type="button"
                onClick={onBuscarTodas}
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
              >
                <CalendarRange className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Buscar en todas las fechas</span>
              </button>
            )}
          </div>
        ) : null
      ) : (
        ventas.map((v) => {
          const concepto = v.Concepto || "Venta en mostrador";
          const metodoPago = v.MetodoPago || "Efectivo";
          const clienteVisible = obtenerClienteVisible(v);

          return (
            <button
              key={v.IdVenta}
              type="button"
              onClick={() => abrirTicket(v.IdVenta)}
              className="w-full min-w-0 min-h-[44px] flex flex-col justify-between text-left p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 shadow-xs transition-colors cursor-pointer"
            >
              <div className="w-full min-w-0">
                {/* Línea 1: Folio + Estado + Total */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-black text-slate-900 text-sm whitespace-nowrap">
                      <span className="text-slate-400 font-bold">#</span>
                      {v.IdVenta}
                    </span>
                    <EtiquetaEstadoTicket venta={v} className="shrink-0" />
                  </div>
                  <span className="font-black text-slate-900 text-sm tabular-nums whitespace-nowrap shrink-0">
                    {formatMoney(v.Total)}
                  </span>
                </div>

                {/* Línea 2: Concepto de la Venta */}
                <div className="mb-2">
                  <p
                    className="text-sm font-bold text-slate-800 line-clamp-2 break-words leading-snug"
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
                </div>

                <DetalleAnulacionTicket venta={v} className="mb-2" />
              </div>

              {/* Línea 3: Fecha + Método + Chevron */}
              <div className="w-full flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500 font-medium whitespace-nowrap">
                  {formatFechaHoraDetallada(v.FechaVenta)}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 whitespace-nowrap">
                    {metodoPago}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                </div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
