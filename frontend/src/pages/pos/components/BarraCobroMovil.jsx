import { createPortal } from "react-dom";
import { Receipt } from "lucide-react";
import { formatMoney } from "../../../utils/formato";
import BotonCobrar from "./BotonCobrar";

/**
 * Barra fija de celular y tablet, encima de la navegación inferior (unos 61 px).
 * Va en document.body porque la animación de la página usa transform y desplazaría un fixed interior.
 */
export default function BarraCobroMovil({
  mobileView,
  setMobileView,
  lines,
  totalPagar,
  faltante,
  handleCobrar,
  isCharging,
}) {
  const totalArticulos = lines.reduce((acc, l) => acc + l.cantidad, 0);
  const enTicket = mobileView === "ticket";

  return createPortal(
    <div
      role="region"
      aria-label="Total del ticket"
      className="fixed inset-x-0 bottom-[calc(61px+env(safe-area-inset-bottom,0px))] z-30 flex items-center gap-3 border-t border-slate-200 bg-white px-3 py-2 shadow-[0_-4px_16px_rgba(15,23,42,0.12)] sm:px-4 lg:hidden print:hidden"
    >
      <div className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-slate-500">
          {totalArticulos} {totalArticulos === 1 ? "artículo" : "artículos"}
        </span>
        <strong className="block truncate text-lg font-black leading-tight tabular-nums text-blue-700">
          {formatMoney(totalPagar)}
        </strong>
      </div>

      <div className="w-[58%] max-w-xs shrink-0">
        {enTicket ? (
          <BotonCobrar
            compacto
            handleCobrar={handleCobrar}
            isCharging={isCharging}
            lines={lines}
            totalPagar={totalPagar}
            faltante={faltante}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileView("ticket");
              window.scrollTo({ top: 0 });
            }}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-3 text-sm font-black text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-98 cursor-pointer"
          >
            <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ver ticket</span>
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
