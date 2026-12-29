import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import { copiarTexto } from "../../../utils/copiarTexto";
import { CLASE_CAMPO_AGENDA } from "../../agenda/utils/agenda";
import { formatearListaWhatsApp } from "../utils/compras";

const URL_WHATSAPP_BASE = "https://wa.me/?text=";
const MAX_LARGO_ENLACE_WA = 1900;
const TEXTO_CORTO_WA_LARGO = "Lista de compras:";
const DURACION_COPIADA_MS = 2000;

export default function MandarListaModal({ grupos, onCerrar }) {
  const [texto, setTexto] = useState(() => formatearListaWhatsApp(grupos));
  const [copiada, setCopiada] = useState(false);
  const [aviso, setAviso] = useState(null); // null | { tipo: "info" | "error", texto: string }

  const textareaRef = useRef(null);
  const timerCopiadaRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerCopiadaRef.current) {
        window.clearTimeout(timerCopiadaRef.current);
      }
    };
  }, []);

  const urlCompleta = `${URL_WHATSAPP_BASE}${encodeURIComponent(texto)}`;
  const esLarga = urlCompleta.length > MAX_LARGO_ENLACE_WA;
  const textoVacio = !texto.trim();

  const seleccionarTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    el.select();
    if (typeof el.setSelectionRange === "function") {
      el.setSelectionRange(0, el.value.length);
    }
  };

  const marcarCopiadaTemporal = () => {
    if (timerCopiadaRef.current) {
      window.clearTimeout(timerCopiadaRef.current);
    }
    setCopiada(true);
    timerCopiadaRef.current = window.setTimeout(() => {
      setCopiada(false);
      timerCopiadaRef.current = null;
    }, DURACION_COPIADA_MS);
  };

  const manejarCopiar = async () => {
    if (textoVacio) return;
    const ok = await copiarTexto(texto, textareaRef.current);
    if (ok) {
      setAviso(null);
      marcarCopiadaTemporal();
    } else {
      setCopiada(false);
      setAviso({
        tipo: "error",
        texto: "No se pudo copiar. Selecciona el texto y cópialo a mano.",
      });
      seleccionarTextarea();
    }
  };

  const manejarAbrirWhatsApp = async () => {
    if (textoVacio) return;

    if (!esLarga) {
      setAviso(null);
      window.open(urlCompleta, "_blank", "noopener,noreferrer");
      return;
    }

    const ok = await copiarTexto(texto, textareaRef.current);
    if (!ok) {
      setCopiada(false);
      setAviso({
        tipo: "error",
        texto: "No se pudo copiar. Selecciona el texto y cópialo a mano.",
      });
      seleccionarTextarea();
      return;
    }

    const urlCorta = `${URL_WHATSAPP_BASE}${encodeURIComponent(TEXTO_CORTO_WA_LARGO)}`;
    window.open(urlCorta, "_blank", "noopener,noreferrer");
    setAviso({
      tipo: "info",
      texto: "La lista es larga: ya quedó copiada. Pégala en el chat.",
    });
  };

  return (
    <Ventana
      etiqueta="Mandar lista por WhatsApp"
      onCerrar={onCerrar}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-800">
            Mandar lista por WhatsApp
          </h3>
          <button
            type="button"
            data-cerrar-ventana
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="block text-xs font-bold text-slate-700">
              Mensaje
            </span>
            <textarea
              ref={textareaRef}
              rows={10}
              data-foco-inicial
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                if (aviso) setAviso(null);
              }}
              className={`${CLASE_CAMPO_AGENDA} py-2.5 text-sm leading-relaxed`}
            />
            <span className="block text-xs text-slate-500">
              {esLarga
                ? "La lista es larga: se copia sola y la pegas en el chat."
                : "WhatsApp te deja elegir a quién mandarla."}
            </span>
          </label>

          {aviso && (
            <div
              role={aviso.tipo === "error" ? "alert" : "status"}
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                aviso.tipo === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {aviso.texto}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={textoVacio}
              onClick={manejarCopiar}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {copiada ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Copiada</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copiar</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={textoVacio}
              onClick={manejarAbrirWhatsApp}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Abrir WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </Ventana>
  );
}
