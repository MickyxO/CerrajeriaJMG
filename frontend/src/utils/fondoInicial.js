// El fondo inicial siempre se escribe (aunque sea 0): abrir en $0 sin querer descuadra el corte.
export function leerFondoInicial(valor) {
  const texto = String(valor ?? "").trim();
  if (texto === "") {
    return { monto: null, error: "Escribe con cuánto dinero abres. Si no hay, escribe 0." };
  }
  const monto = Number(texto);
  if (!Number.isFinite(monto) || monto < 0) {
    return { monto: null, error: "Escribe un fondo inicial válido (0 o mayor)." };
  }
  return { monto, error: null };
}
