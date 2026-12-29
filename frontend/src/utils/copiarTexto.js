/**
 * Copia texto al portapapeles.
 * Usa navigator.clipboard.writeText si está disponible; si no existe o falla,
 * intenta document.execCommand("copy") seleccionando el textarea proporcionado
 * (dentro de Ventana el foco está atrapado, por lo que no se crean nodos en body).
 * Devuelve true solo si el copiado tuvo éxito.
 */
export async function copiarTexto(texto, textareaEl = null) {
  const valor = texto == null ? "" : String(texto);

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(valor);
      return true;
    } catch {
      // Continuar al respaldo con execCommand
    }
  }

  if (
    !textareaEl ||
    typeof document === "undefined" ||
    typeof document.execCommand !== "function"
  ) {
    return false;
  }

  const prevStart = textareaEl.selectionStart;
  const prevEnd = textareaEl.selectionEnd;
  const prevDir = textareaEl.selectionDirection;
  try {
    textareaEl.focus();
    textareaEl.select();
    if (typeof textareaEl.setSelectionRange === "function") {
      textareaEl.setSelectionRange(0, textareaEl.value.length);
    }
    const ok = Boolean(document.execCommand("copy"));
    if (ok && typeof prevStart === "number" && typeof prevEnd === "number") {
      textareaEl.setSelectionRange(prevStart, prevEnd, prevDir || "none");
    }
    return ok;
  } catch {
    return false;
  }
}
