/**
 * Evita que girar la rueda del ratón cambie por accidente el valor de un
 * <input type="number"> con foco. Quita el foco del campo y deja que la página
 * se desplace normalmente sin bloquear el evento.
 */
let listenerInstalado = false;

function manejarRuedaEnNumero(evento) {
  const elementoActivo = document.activeElement;
  if (
    elementoActivo instanceof HTMLInputElement &&
    elementoActivo.type === "number" &&
    (evento.target === elementoActivo || elementoActivo.contains(evento.target))
  ) {
    elementoActivo.blur();
  }
}

export function instalarProteccionRuedaEnNumeros() {
  if (listenerInstalado || typeof document === "undefined") return;
  listenerInstalado = true;
  document.addEventListener("wheel", manejarRuedaEnNumero, {
    passive: true,
    capture: true,
  });
}
