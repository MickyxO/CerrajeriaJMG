import { useEffect, useRef, useState } from "react";
import { Check, MessageCircle, X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import { CLASE_CAMPO_AGENDA, formatearTelefono } from "../utils/agenda";
import { enlaceWhatsApp, mensajeInicial } from "../utils/mensajes";

const ESPERA_CONFIRMAR_MS = 350;

export default function MensajeWhatsAppModal({
  registro,
  hoy,
  onCerrar,
  onConfirmarEnviado,
}) {
  const [registroFijo] = useState(() => registro);
  const [mensaje, setMensaje] = useState(() => mensajeInicial(registro, hoy));
  const [whatsappAbierto, setWhatsappAbierto] = useState(false);
  const [confirmacionLista, setConfirmacionLista] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const fin = el.value.length;
    el.setSelectionRange(fin, fin);
  }, []);

  useEffect(() => {
    if (!whatsappAbierto) return undefined;
    const timer = window.setTimeout(() => {
      setConfirmacionLista(true);
    }, ESPERA_CONFIRMAR_MS);
    return () => window.clearTimeout(timer);
  }, [whatsappAbierto]);

  const esCita = registroFijo?.Tipo === "CITA";
  const esPendiente = registroFijo?.Tipo === "PENDIENTE";
  const telefonoFormateado = formatearTelefono(registroFijo?.Telefono);
  const textoVacio = !mensaje.trim();
  const enlace = enlaceWhatsApp(registroFijo?.Telefono, mensaje);
  const puedeAbrir = !textoVacio && Boolean(enlace);

  const abrirWhatsApp = () => {
    if (!puedeAbrir) return;
    window.open(enlace, "_blank", "noopener,noreferrer");
    if (!whatsappAbierto) {
      setConfirmacionLista(false);
      setWhatsappAbierto(true);
    }
  };

  const manejarConfirmarEnviado = () => {
    if (!confirmacionLista) return;
    onCerrar?.();
    onConfirmarEnviado?.(registroFijo);
  };

  return (
    <Ventana
      etiqueta={`Mensaje para ${registroFijo?.Cliente || "cliente"}`}
      onCerrar={onCerrar}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-slate-800 break-words">
              Mensaje para {registroFijo?.Cliente}
            </h3>
            {telefonoFormateado && (
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                {telefonoFormateado}
              </p>
            )}
          </div>
          <button
            type="button"
            data-cerrar-ventana
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {esPendiente && registroFijo?.Asunto && (
          <div className="mb-4 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <p className="break-words text-sm text-slate-600">
              <span className="font-bold text-slate-700">Tu nota:</span>{" "}
              {registroFijo.Asunto}
            </p>
          </div>
        )}

        <div className="space-y-4">
          <label className="block space-y-1">
            <span className="block text-xs font-bold text-slate-700">
              Mensaje
            </span>
            <textarea
              ref={textareaRef}
              rows={7}
              data-foco-inicial
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              className={`${CLASE_CAMPO_AGENDA} py-2.5 leading-relaxed`}
            />
            <span className="block text-xs text-slate-500">
              Se abre WhatsApp con este texto escrito. Tú lo envías.
            </span>
          </label>

          {!whatsappAbierto ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                data-cerrar-ventana
                className="min-h-[42px] rounded-xl px-4 text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!puedeAbrir}
                onClick={abrirWhatsApp}
                className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Abrir WhatsApp</span>
              </button>
            </div>
          ) : esCita ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={!puedeAbrir}
                onClick={abrirWhatsApp}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <MessageCircle className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Abrir otra vez</span>
              </button>
              <button
                type="button"
                data-cerrar-ventana
                className="w-full min-h-[42px] rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 sm:w-auto cursor-pointer"
              >
                Listo
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-sm font-bold text-slate-800">
                ¿Ya lo enviaste?
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={!puedeAbrir}
                  onClick={abrirWhatsApp}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Abrir otra vez</span>
                </button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    data-cerrar-ventana
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Todavía no
                  </button>
                  <button
                    type="button"
                    disabled={!confirmacionLista}
                    onClick={manejarConfirmarEnviado}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Sí, ya le avisé</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Ventana>
  );
}
