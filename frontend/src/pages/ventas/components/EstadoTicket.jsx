import { Ban } from "lucide-react";
import { formatoFechaAnulacion } from "../../../utils/anulacion";
import { esVentaAnulada } from "../../../utils/ventas";

export function EtiquetaEstadoTicket({ venta, className = "" }) {
  const anulada = esVentaAnulada(venta);

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap text-xs font-black px-2.5 py-0.5 rounded-full border ${
        anulada
          ? "bg-rose-50 text-rose-700 border-rose-200"
          : "bg-emerald-50 text-emerald-700 border-emerald-200"
      } ${className}`.trim()}
    >
      {anulada ? "Anulada" : "Completada"}
    </span>
  );
}

export function DetalleAnulacionTicket({ venta, className = "" }) {
  if (!esVentaAnulada(venta)) return null;

  const fecha = formatoFechaAnulacion(venta?.FechaAnulacion);
  const motivo = String(venta?.MotivoAnulacion ?? "").trim();
  if (!fecha && !motivo) return null;

  const texto = fecha
    ? `Anulada el ${fecha}${motivo ? ` · ${motivo}` : ""}`
    : `Anulada · ${motivo}`;

  return (
    <p
      className={`flex items-start gap-1 text-xs font-semibold text-rose-600 leading-snug ${className}`.trim()}
      title={texto}
    >
      <Ban className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span className="min-w-0 line-clamp-2 break-words">{texto}</span>
    </p>
  );
}
