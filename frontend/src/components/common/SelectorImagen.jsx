import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ClipboardPaste, FolderOpen, X } from "lucide-react";
import { leerImagenDelPortapapeles, puedeLeerPortapapeles, useImagenPegada } from "../../hooks/useImagenPegada";

const BTN =
  "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:bg-slate-100 active:scale-95 cursor-pointer";

/**
 * Selector de imagen: "Tomar foto" (cámara en tablets/celulares), "Elegir archivo",
 * "Pegar imagen" (si el navegador lo permite) y pegado con Ctrl+V.
 * Entrega el File elegido por `onChange`; el redimensionado lo hace prepararImagenParaSubir al subir.
 */
export default function SelectorImagen({ archivo, onChange }) {
  const inputCamara = useRef(null);
  const inputArchivo = useRef(null);
  const [previewState, setPreviewState] = useState({ archivo: null, url: null });
  const [errorPegado, setErrorPegado] = useState("");
  const [mostrarPegar] = useState(() => puedeLeerPortapapeles());

  useEffect(() => {
    if (!archivo) return undefined;
    const url = URL.createObjectURL(archivo);
    const frame = requestAnimationFrame(() => {
      setPreviewState({ archivo, url });
    });
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [archivo]);

  const vistaPrevia = archivo && previewState.archivo === archivo ? previewState.url : null;

  const elegir = useCallback(
    (file) => {
      setErrorPegado("");
      onChange(file || null);
    },
    [onChange]
  );

  useImagenPegada(true, elegir);

  async function pegarDesdeBoton() {
    setErrorPegado("");
    try {
      const file = await leerImagenDelPortapapeles();
      if (file) elegir(file);
      else setErrorPegado("No hay una imagen en el portapapeles.");
    } catch {
      setErrorPegado("No se pudo leer el portapapeles. Usa Ctrl+V.");
    }
  }

  function alCambiarInput(e) {
    const file = e.target.files?.[0] || null;
    e.target.value = "";
    if (file) elegir(file);
  }

  return (
    <div className="flex flex-col gap-2">
      {archivo && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-2.5 text-xs font-bold text-blue-800">
          <div className="flex min-w-0 items-center gap-2.5">
            {vistaPrevia && (
              <img
                src={vistaPrevia}
                alt="Vista previa"
                className="h-12 w-12 shrink-0 rounded-xl border border-blue-200 bg-white object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}
            <span className="truncate">Foto nueva seleccionada: {archivo.name}</span>
          </div>
          <button
            type="button"
            onClick={() => elegir(null)}
            className="ml-2 inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-black text-blue-600 underline hover:text-blue-900"
          >
            <X className="h-3 w-3" />
            Quitar
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BTN} onClick={() => inputCamara.current?.click()}>
          <Camera className="h-3.5 w-3.5 text-blue-600" />
          <span>Tomar foto</span>
        </button>
        <button type="button" className={BTN} onClick={() => inputArchivo.current?.click()}>
          <FolderOpen className="h-3.5 w-3.5 text-blue-600" />
          <span>Elegir archivo</span>
        </button>
        {mostrarPegar && (
          <button type="button" className={BTN} onClick={pegarDesdeBoton}>
            <ClipboardPaste className="h-3.5 w-3.5 text-blue-600" />
            <span>Pegar imagen</span>
          </button>
        )}
      </div>

      <span className="text-[11px] text-slate-400">También puedes pegar una imagen (Ctrl+V)</span>
      {errorPegado && <span className="text-[11px] font-bold text-rose-600">{errorPegado}</span>}

      {/* Cámara trasera directa en tablets y celulares */}
      <input ref={inputCamara} type="file" accept="image/*" capture="environment" className="hidden" onChange={alCambiarInput} />
      {/* Selector de archivos normal, sin capture */}
      <input ref={inputArchivo} type="file" accept="image/*" className="hidden" onChange={alCambiarInput} />
    </div>
  );
}
