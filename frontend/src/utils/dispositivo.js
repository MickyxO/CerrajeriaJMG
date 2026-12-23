export function esDispositivoTactil() {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

// El navegador solo permite video en vivo en https o localhost; por la red local (http) se usa la foto.
export function puedeUsarVideo() {
  return Boolean(typeof window !== "undefined" && window.isSecureContext && navigator.mediaDevices?.getUserMedia);
}
