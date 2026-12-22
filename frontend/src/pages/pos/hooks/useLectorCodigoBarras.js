import { useEffect, useRef } from "react";

// TODO: Escaneo por cámara (BarcodeDetector) pendiente: requiere contexto HTTPS y no está soportado en todos los navegadores.

const MAX_INTERVALO_MS = 35;
const MAX_ENTER_MS = 60;
const MIN_CARACTERES = 4;
const MIN_CARACTERES_OTRO_CAMPO = 6;
const TIPOS_INPUT_SOPORTADOS = new Set(["text", "number", "search"]);

function esElementoEditable(el) {
  if (!el) return false;
  const tag = String(el.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(el.isContentEditable);
}

function esCampoRestaurable(el) {
  if (!el) return false;
  const tag = String(el.tagName || "").toUpperCase();
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") {
    const tipo = String(el.type || "text").toLowerCase();
    return TIPOS_INPUT_SOPORTADOS.has(tipo);
  }
  return false;
}

function restaurarValorElemento(el, valor) {
  if (!el || typeof valor !== "string") return;
  const tag = String(el.tagName || "").toUpperCase();
  const prototipo =
    tag === "TEXTAREA"
      ? window.HTMLTextAreaElement?.prototype
      : window.HTMLInputElement?.prototype;
  const setter = prototipo
    ? Object.getOwnPropertyDescriptor(prototipo, "value")?.set
    : null;

  if (setter) {
    setter.call(el, valor);
  } else {
    el.value = valor;
  }

  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function obtenerMarcaTiempoEvento(e) {
  return Number.isFinite(e?.timeStamp) && e.timeStamp > 0 ? e.timeStamp : performance.now();
}

/**
 * Detecta lecturas de un escáner USB tipo teclado (HID) sin interferir con la escritura normal:
 * - Ráfaga rápida de teclas (<= 35 ms entre caracteres),
 * - Al menos 4 caracteres imprimibles en el buscador o sin foco (6 en otros campos de texto/número/textarea),
 * - Terminada en Enter.
 * Si el foco está en otro campo de texto, número o textarea, restaura su valor previo al confirmar el código.
 * Ignora SELECT y elementos contentEditable.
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
    let elementoRafaga = null;
    let valorInicial = null;

    const reiniciar = () => {
      buffer = "";
      ultimaTeclaMs = 0;
      elementoRafaga = null;
      valorInicial = null;
    };

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const activoEl = document.activeElement;
      const estaEnBuscadorPos = Boolean(searchInputRef?.current && activoEl === searchInputRef.current);
      const esOtroCampo = !estaEnBuscadorPos && esCampoRestaurable(activoEl);

      // SELECT, contentEditable y otros inputs no soportados se siguen ignorando por completo.
      if (esElementoEditable(activoEl) && !estaEnBuscadorPos && !esOtroCampo) {
        reiniciar();
        return;
      }

      // Si cambia el elemento con foco durante una ráfaga en curso, reiniciar.
      if (buffer.length > 0 && activoEl !== elementoRafaga) {
        reiniciar();
      }

      const ahora = obtenerMarcaTiempoEvento(e);

      if (e.key === "Enter") {
        const minCaracteres = esOtroCampo ? MIN_CARACTERES_OTRO_CAMPO : MIN_CARACTERES;
        const esRafagaValida =
          buffer.length >= minCaracteres &&
          ultimaTeclaMs > 0 &&
          ahora - ultimaTeclaMs <= MAX_ENTER_MS;

        if (esRafagaValida) {
          e.preventDefault();
          e.stopPropagation();
          const codigo = buffer.trim();
          const elementoARestaurar = elementoRafaga;
          const valorARestaurar = valorInicial;
          reiniciar();
          if (estaEnBuscadorPos && onLimpiarRef.current) {
            onLimpiarRef.current();
          } else if (esOtroCampo && elementoARestaurar) {
            restaurarValorElemento(elementoARestaurar, valorARestaurar);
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
          elementoRafaga = activoEl;
          valorInicial = esOtroCampo ? String(activoEl.value ?? "") : null;
        } else if (ahora - ultimaTeclaMs <= MAX_INTERVALO_MS) {
          buffer += e.key;
          ultimaTeclaMs = ahora;
        } else {
          // Intervalo lento (escritura humana): reiniciar el posible inicio de ráfaga con la tecla actual
          buffer = e.key;
          ultimaTeclaMs = ahora;
          elementoRafaga = activoEl;
          valorInicial = esOtroCampo ? String(activoEl.value ?? "") : null;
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
