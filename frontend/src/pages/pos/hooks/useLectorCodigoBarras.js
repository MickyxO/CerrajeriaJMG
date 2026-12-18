import { useEffect, useRef } from "react";

// TODO: Escaneo por cámara (BarcodeDetector) pendiente: requiere contexto HTTPS y no está soportado en todos los navegadores.

const MAX_INTERVALO_MS = 35;
const MAX_ENTER_MS = 60;
const MIN_CARACTERES = 4;

function esElementoEditable(el) {
  if (!el) return false;
  const tag = String(el.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(el.isContentEditable);
}

function obtenerMarcaTiempoEvento(e) {
  return Number.isFinite(e?.timeStamp) && e.timeStamp > 0 ? e.timeStamp : performance.now();
}

/**
 * Detecta lecturas de un escáner USB tipo teclado (HID) sin interferir con la escritura normal:
 * - Ráfaga rápida de teclas (<= 35 ms entre caracteres),
 * - Al menos 4 caracteres imprimibles,
 * - Terminada en Enter.
 * Solo actúa cuando el foco NO está en un campo editable, o cuando está en el buscador principal del POS.
 */
export function useLectorCodigoBarras({
  activo = true,
  searchInputRef,
  onCodigoDetectado,
  onLimpiarBuscador,
}) {
  const onDetectadoRef = useRef(onCodigoDetectado);
  const onLimpiarRef = useRef(onLimpiarBuscador);

  useEffect(() => {
    onDetectadoRef.current = onCodigoDetectado;
    onLimpiarRef.current = onLimpiarBuscador;
  }, [onCodigoDetectado, onLimpiarBuscador]);

  useEffect(() => {
    if (!activo) return undefined;

    let buffer = "";
    let ultimaTeclaMs = 0;

    const reiniciar = () => {
      buffer = "";
      ultimaTeclaMs = 0;
    };

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const activoEl = document.activeElement;
      const estaEnBuscadorPos = Boolean(searchInputRef?.current && activoEl === searchInputRef.current);

      // Si el foco está en otro input editable (precio, cantidad, cliente, modal), ignorar por completo.
      if (esElementoEditable(activoEl) && !estaEnBuscadorPos) {
        reiniciar();
        return;
      }

      const ahora = obtenerMarcaTiempoEvento(e);

      if (e.key === "Enter") {
        const esRafagaValida =
          buffer.length >= MIN_CARACTERES &&
          ultimaTeclaMs > 0 &&
          ahora - ultimaTeclaMs <= MAX_ENTER_MS;

        if (esRafagaValida) {
          e.preventDefault();
          e.stopPropagation();
          const codigo = buffer.trim();
          reiniciar();
          if (estaEnBuscadorPos && onLimpiarRef.current) {
            onLimpiarRef.current();
          }
          if (codigo && onDetectadoRef.current) {
            onDetectadoRef.current(codigo);
          }
          return;
        }

        reiniciar();
        return;
      }

      // Ignorar tecla Shift intermedia (mayúsculas / símbolos en códigos Code128)
      if (e.key === "Shift") return;

      if (e.key.length === 1) {
        if (buffer.length === 0) {
          buffer = e.key;
          ultimaTeclaMs = ahora;
        } else if (ahora - ultimaTeclaMs <= MAX_INTERVALO_MS) {
          buffer += e.key;
          ultimaTeclaMs = ahora;
        } else {
          // Intervalo lento (escritura humana): reiniciar el posible inicio de ráfaga con la tecla actual
          buffer = e.key;
          ultimaTeclaMs = ahora;
        }
        return;
      }

      // Cualquier otra tecla de control (Backspace, Escape, flechas, Tab) invalida la ráfaga
      reiniciar();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activo, searchInputRef]);
}
