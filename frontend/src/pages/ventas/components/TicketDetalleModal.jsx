import Ventana from "../../../components/common/Ventana";
import TicketComprobante from "./TicketComprobante";
import FormularioAnulacion from "./FormularioAnulacion";

export default function TicketDetalleModal({
  selectedTicketId,
  cerrarTicket,
  loadingDetalle,
  detalleError,
  ticketDetalle,
  detalleLineas,
  ticketEsAnulado,
  ticketAnulacionFecha,
  ticketAnulacionMotivo,
  showAnularModal,
  setShowAnularModal,
  motivoAnular,
  setMotivoAnular,
  isAnulando,
  anularError,
  handleAnularTicket,
  handlePrintTicket,
}) {
  return (
      <Ventana
        etiqueta={`Ticket ${selectedTicketId}`}
        onCerrar={cerrarTicket}
        ocupado={isAnulando}
        avisarCambios={showAnularModal}
        cerrarAlFondo
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      >
        <div
          className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden my-8"
        >
          {/* Cabecera del Modal */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                  <path d="M8 7h8M8 11h8M8 15h5" />
                </svg>
              </div>
              <span className="font-black text-slate-900">
                Comprobante de Ticket #{selectedTicketId}
              </span>
            </div>
            <button
              type="button"
              data-cerrar-ventana
              className="text-slate-400 hover:text-slate-600 bg-slate-200 rounded-full w-7 h-7 flex items-center justify-center transition-colors"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-6 space-y-6">
            {loadingDetalle ? (
              <div className="py-12 text-center text-sm text-slate-400 font-medium">
                Cargando información del comprobante...
              </div>
            ) : detalleError ? (
              <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl text-xs font-bold border border-rose-200">
                {detalleError}
              </div>
            ) : ticketDetalle ? (
              <>
              <TicketComprobante
                ticketDetalle={ticketDetalle}
                selectedTicketId={selectedTicketId}
                detalleLineas={detalleLineas}
                ticketEsAnulado={ticketEsAnulado}
                ticketAnulacionFecha={ticketAnulacionFecha}
                ticketAnulacionMotivo={ticketAnulacionMotivo}
              />

              {/* Formulario de Anulación (desplegable si se solicita) */}
              {showAnularModal && (
                <FormularioAnulacion
                  idVenta={ticketDetalle?.IdVenta ?? ticketDetalle?.id_venta ?? selectedTicketId}
                  motivoAnular={motivoAnular}
                  setMotivoAnular={setMotivoAnular}
                  isAnulando={isAnulando}
                  anularError={anularError}
                  setShowAnularModal={setShowAnularModal}
                  handleAnularTicket={handleAnularTicket}
                />
              )}

                {/* Botones de Acción del Modal */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handlePrintTicket}
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-slate-200 cursor-pointer"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 6 2 18 2 18 9" />
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                      <rect x="6" y="14" width="12" height="8" />
                    </svg>
                    <span>Imprimir Ticket</span>
                  </button>

                  {!ticketEsAnulado && !showAnularModal && (
                    <button
                      type="button"
                      onClick={() => setShowAnularModal(true)}
                      className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-2xl font-black text-xs sm:text-sm border border-rose-200 transition-all cursor-pointer"
                    >
                      Anular / Devolver
                    </button>
                  )}

                  <button
                    type="button"
                    data-cerrar-ventana
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-xs sm:text-sm border border-slate-200"
                  >
                    Cerrar
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </Ventana>
  );
}
