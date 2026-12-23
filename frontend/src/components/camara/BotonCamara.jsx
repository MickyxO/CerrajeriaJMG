import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Camera, CheckCircle2, Loader2, X } from "lucide-react";
import Ventana from "../common/Ventana";
import { cargarLector, leerCodigoDeFoto, leerCodigoDeImageData } from "../../utils/leerCodigoImagen";
import { esDispositivoTactil, puedeUsarVideo } from "../../utils/dispositivo";

const PAUSA_ENTRE_CUADROS_MS = 120;
// El mismo código no se repite mientras siga frente a la cámara
const MS_SIN_VER_PARA_REPETIR = 1500;
const ANCHO_CUADRO = 960;

const ESTILO_ESTADO = {
  ok: "border-emerald-300 bg-emerald-50 text-emerald-800",
  error: "border-rose-300 bg-rose-50 text-rose-800",
  leyendo: "border-slate-200 bg-slate-50 text-slate-700",
};

/**
 * Botón que lee un código de barras con la cámara del celular o tableta.
 * Con conexión segura muestra video en vivo; por la red local abre la cámara para tomar una foto.
 * - `onCodigo(codigo)` puede devolver { tipo: "ok" | "error", texto } para mostrar el resultado.
 * - `continuo` deja la ventana abierta para leer varios códigos seguidos.
 */
export default function BotonCamara({ onCodigo, continuo = false, titulo = "Leer con la cámara", texto, className = "" }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState(null);
  const [errorVideo, setErrorVideo] = useState("");
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const onCodigoRef = useRef(onCodigo);

  useEffect(() => {
    onCodigoRef.current = onCodigo;
  }, [onCodigo]);

  const conVideo = puedeUsarVideo() && !errorVideo;

  const cerrar = useCallback(() => {
    setAbierto(false);
    setEstado(null);
    setErrorVideo("");
  }, []);

  const entregarCodigo = useCallback(
    async (codigo) => {
      navigator.vibrate?.(80);
      if (!continuo) {
        cerrar();
        onCodigoRef.current(codigo);
        return;
      }
      const respuesta = await onCodigoRef.current(codigo);
      setEstado(respuesta?.texto ? respuesta : { tipo: "ok", texto: `Código leído: ${codigo}` });
    },
    [cerrar, continuo]
  );

  useEffect(() => {
    if (!abierto || !conVideo) return undefined;
    let activo = true;
    let stream = null;
    let temporizador = null;
    let ultimo = { codigo: null, visto: 0 };
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    const revisarCuadro = async () => {
      const video = videoRef.current;
      try {
        if (video?.videoWidth) {
          const escala = Math.min(1, ANCHO_CUADRO / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * escala);
          canvas.height = Math.round(video.videoHeight * escala);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const codigo = await leerCodigoDeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
          if (!activo) return;
          if (codigo) {
            const ahora = Date.now();
            const esNuevo = codigo !== ultimo.codigo || ahora - ultimo.visto > MS_SIN_VER_PARA_REPETIR;
            ultimo = { codigo, visto: ahora };
            if (esNuevo) await entregarCodigo(codigo);
            // Buscar el producto pudo tardar: el tiempo sin verlo cuenta desde ahora
            ultimo.visto = Date.now();
          }
        }
      } catch {
        if (activo) setErrorVideo("No se pudo leer el video.");
        return;
      }
      if (activo) temporizador = setTimeout(revisarCuadro, PAUSA_ENTRE_CUADROS_MS);
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (!activo) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        await cargarLector();
        if (activo) revisarCuadro();
      } catch (err) {
        if (!activo) return;
        setErrorVideo(
          err?.name === "NotAllowedError"
            ? "El navegador no tiene permiso para usar la cámara."
            : "No se pudo abrir la cámara en vivo."
        );
      }
    })();

    return () => {
      activo = false;
      clearTimeout(temporizador);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [abierto, conVideo, entregarCodigo]);

  const handleFoto = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir la misma foto
    if (!archivo) return;

    setAbierto(true);
    setEstado({ tipo: "leyendo", texto: "Leyendo el código..." });
    try {
      const codigo = await leerCodigoDeFoto(archivo);
      if (codigo) {
        await entregarCodigo(codigo);
      } else {
        setEstado({
          tipo: "error",
          texto: "No se distingue el código. Acércate, que salga completo, derecho y con luz.",
        });
      }
    } catch (err) {
      setEstado({ tipo: "error", texto: err?.message || "No se pudo leer la foto." });
    }
  };

  if (!esDispositivoTactil()) return null;

  const tomarFoto = () => inputRef.current?.click();
  const abrir = () => {
    if (puedeUsarVideo()) {
      setEstado(null);
      setAbierto(true);
    } else {
      cargarLector().catch(() => {}); // se va descargando mientras se toma la foto
      tomarFoto();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        aria-label={titulo}
        title={titulo}
        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-3 text-sm font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-95 cursor-pointer ${className}`}
      >
        <Camera className="h-5 w-5" aria-hidden="true" />
        {texto && <span>{texto}</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFoto}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        data-lector-camara=""
      />

      {abierto &&
        createPortal(
          <Ventana
            etiqueta={titulo}
            onCerrar={cerrar}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-4"
          >
            <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl bg-white p-4 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-black text-slate-900">{titulo}</h3>
                <button
                  type="button"
                  data-cerrar-ventana
                  aria-label="Cerrar"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {conVideo && (
                <div className="relative overflow-hidden rounded-2xl bg-slate-900">
                  <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" />
                  <div className="pointer-events-none absolute inset-x-6 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80" />
                </div>
              )}

              {conVideo && !estado && (
                <p className="text-center text-sm font-medium text-slate-600">Apunta al código de barras.</p>
              )}
              {errorVideo && (
                <p className="text-sm font-medium text-slate-600">{errorVideo} Puedes tomar una foto del código.</p>
              )}

              {estado && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-2xl border px-3.5 py-3 text-sm font-bold ${ESTILO_ESTADO[estado.tipo] || ESTILO_ESTADO.ok}`}
                >
                  {estado.tipo === "leyendo" ? (
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
                  ) : estado.tipo === "error" ? (
                    <AlertCircle className="h-5 w-5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                  )}
                  <span className="min-w-0 break-words">{estado.texto}</span>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  data-cerrar-ventana
                  className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 cursor-pointer"
                >
                  {continuo ? "Terminar" : "Cancelar"}
                </button>
                {!conVideo && (
                  <button
                    type="button"
                    onClick={tomarFoto}
                    disabled={estado?.tipo === "leyendo"}
                    className="inline-flex min-h-[48px] flex-[1.6] items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-black text-white disabled:opacity-60 cursor-pointer"
                  >
                    <Camera className="h-5 w-5" />
                    {estado?.tipo === "ok" ? "Leer otro" : "Tomar foto"}
                  </button>
                )}
              </div>
            </div>
          </Ventana>,
          document.body
        )}
    </>
  );
}
