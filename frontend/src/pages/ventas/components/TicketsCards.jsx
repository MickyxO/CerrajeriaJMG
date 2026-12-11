import { Ban } from "lucide-react";
import { formatoFechaAnulacion } from "../../../utils/anulacion";
import { formatDateTime, formatMoney } from "../utils/formatos";

export default function TicketsCards({
  ventas,
  isLoading,
  abrirTicket,
}) {
  return (
  <div className="md:hidden divide-y divide-slate-100">
    {!isLoading && ventas.length === 0 ? (
      <div className="py-12 text-center text-sm text-slate-400 font-medium px-4">
        No se encontraron tickets con los filtros aplicados.
      </div>
    ) : (
      ventas.map((v) => {
        const isAnulada =
          (v.Notas && String(v.Notas).includes("[ANULADA]")) ||
          String(v.Estado).toUpperCase() === "ANULADA" ||
          Number(v.Total) === 0;

        return (
          <button
            key={v.IdVenta}
            type="button"
            onClick={() => abrirTicket(v.IdVenta)}
            className="w-full text-left px-4 py-3.5 hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            {/* Línea 1: Folio + Estado + Total */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-black text-slate-900 text-sm">
                  <span className="text-slate-400 font-bold">#</span>{v.IdVenta}
                </span>
                <span
                  className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    isAnulada
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {isAnulada ? "Anulada" : "Completada"}
                </span>
              </div>
              <span className="font-black text-slate-900 text-base shrink-0">
                {formatMoney(v.Total)}
              </span>
            </div>

            {/* Línea 2: Concepto de la Venta */}
            <div className="mb-2">
              <p className="text-xs font-bold text-slate-800 line-clamp-2 leading-relaxed" title={v.Concepto}>
                {v.Concepto || "Venta en mostrador"}
              </p>
            </div>

            {isAnulada && formatoFechaAnulacion(v.FechaAnulacion) && (
              <p className="mb-2 flex items-start gap-1 text-[11px] font-semibold text-rose-600">
                <Ban className="h-3.5 w-3.5 shrink-0 mt-px" />
                <span>
                  Anulada el {formatoFechaAnulacion(v.FechaAnulacion)}
                  {v.MotivoAnulacion ? ` · ${v.MotivoAnulacion}` : ""}
                </span>
              </p>
            )}

            {/* Línea 3: Fecha + Método + Chevron */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100/80">
              <span className="text-[11px] text-slate-400 font-medium">
                {formatDateTime(v.FechaVenta)}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg border border-slate-200">
                  {v.MetodoPago || "Efectivo"}
                </span>
                <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </div>
            </div>
          </button>
        );
      })
    )}
  </div>
  );
}
