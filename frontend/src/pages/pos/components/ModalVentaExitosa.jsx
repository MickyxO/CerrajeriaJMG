import Ventana from "../../../components/common/Ventana";
import { formatMoney } from "../../../utils/formato";

export default function ModalVentaExitosa({ successModal, handlePrintTicket, setSuccessModal, searchInputRef }) {
  const empezarNueva = () => {
    setSuccessModal(null);
    if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
      searchInputRef.current?.focus();
    }
  };

  return (
    <Ventana
      etiqueta="Venta registrada"
      onCerrar={empezarNueva}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h3 className="mt-3 text-lg font-black text-slate-800">¡Venta Registrada!</h3>
        <p className="text-xs text-slate-500">
          Ticket #{typeof successModal.idVenta === "object" ? (successModal.idVenta?.idVenta ?? successModal.idVenta?.IdVenta ?? "") : successModal.idVenta}
        </p>

        <div className="my-4 flex w-full flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Método:</span>
            <strong className="text-slate-800">{successModal.metodoPago}</strong>
          </div>
          {successModal.ajuste ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Subtotal de líneas:</span>
                <strong className="text-slate-800">{formatMoney(successModal.sumaLineas)}</strong>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Ajuste{successModal.motivoAjuste ? ` (${successModal.motivoAjuste})` : ""}:</span>
                <strong className="text-slate-800">
                  {successModal.ajuste > 0 ? "+" : "-"}{formatMoney(Math.abs(successModal.ajuste))}
                </strong>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Subtotal:</span>
              <strong className="text-slate-800">{formatMoney(successModal.subtotal ?? successModal.total)}</strong>
            </div>
          )}
          {successModal.requiereFactura && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>IVA (16%):</span>
              <strong className="text-slate-800">+{formatMoney(successModal.iva)}</strong>
            </div>
          )}
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Total Cobrado:</span>
            <strong className="text-base text-blue-700">{formatMoney(successModal.total)}</strong>
          </div>
          {successModal.cambio > 0 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-xs">
              <span className="font-extrabold text-emerald-800">Cambio a entregar:</span>
              <strong className="text-base font-black text-emerald-600">
                {formatMoney(successModal.cambio)}
              </strong>
            </div>
          )}
        </div>

        <div className="mt-2 flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={handlePrintTicket}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-3 text-sm font-black text-slate-950 shadow-md hover:bg-amber-400 active:scale-98 cursor-pointer transition-all"
          >
            <svg className="h-4 w-4 text-slate-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Imprimir Ticket (P)</span>
          </button>

          <button
            type="button"
            data-cerrar-ventana
            data-foco-inicial
            className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 active:scale-98 cursor-pointer"
          >
            Nueva Venta (Enter)
          </button>
        </div>
      </div>
    </Ventana>
  );
}
