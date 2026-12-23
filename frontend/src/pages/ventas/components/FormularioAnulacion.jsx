import { RefreshCw } from "lucide-react";
import { useAnulacionPrevia } from "../../../components/ventas/useAnulacionPrevia";
import { estadoAvisoAnulacion, motivoAnulacionValido } from "../../../utils/anulacion";

export default function FormularioAnulacion({
  idVenta,
  motivoAnular,
  setMotivoAnular,
  isAnulando,
  anularError,
  setShowAnularModal,
  handleAnularTicket,
}) {
  const { previa, cargando, error, recargar } = useAnulacionPrevia(idVenta, Boolean(idVenta));
  const aviso = estadoAvisoAnulacion({ previa, cargando, error });
  const confirmarDeshabilitado =
    isAnulando || !aviso.puedeConfirmar || !motivoAnulacionValido(motivoAnular);

  async function handleConfirmar() {
    if (confirmarDeshabilitado) return;
    const res = await handleAnularTicket({ conDevolucionEsperada: previa.conDevolucion });
    if (res?.conflicto) recargar();
  }

  return (
              <div className="p-4 bg-rose-50 border-2 border-rose-200 rounded-2xl space-y-3">
                <div className="font-black text-rose-800 text-sm flex items-center gap-1.5">
                  <svg className="h-4 w-4 text-rose-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>¿Anular este ticket de venta?</span>
                </div>
                <div className={`p-2.5 rounded-xl border text-xs font-medium ${aviso.claseCaja}`}>
                  <p>{aviso.texto}</p>
                  {aviso.tipo === "error" && (
                    <button
                      type="button"
                      onClick={recargar}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-rose-300 text-rose-700 rounded-xl text-xs font-bold hover:bg-rose-50 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reintentar</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={motivoAnular}
                  onChange={(e) => setMotivoAnular(e.target.value)}
                  placeholder="Motivo de la anulación (obligatorio, mínimo 3 caracteres)..."
                  className="w-full px-3 py-2 bg-white rounded-xl border border-rose-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  disabled={isAnulando}
                />

                {anularError && (
                  <div className="p-2 bg-red-100 text-red-700 rounded-lg text-xs font-bold">
                    {anularError}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAnularModal(false)}
                    disabled={isAnulando}
                    className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmar}
                    disabled={confirmarDeshabilitado}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAnulando ? "Anulando..." : "Confirmar Anulación"}
                  </button>
                </div>
              </div>
  );
}
