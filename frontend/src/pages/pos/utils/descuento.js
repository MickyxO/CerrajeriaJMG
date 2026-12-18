import { round2, formatMoney } from "../../../utils/formato";

/**
 * Calcula el subtotal efectivo a partir de la suma de líneas y un descuento opcional.
 * Modos:
 * - "pct": suma * (1 - valor / 100), valor entre 0 y 100
 * - "monto": suma - valor, mínimo 0
 * - "final": valor (>= 0; puede ser mayor que la suma como ajuste a favor)
 */
export function calcularSubtotalConDescuento(suma, descuento) {
  const base = round2(Number(suma) || 0);
  if (!descuento || typeof descuento !== "object") return base;

  const valor = Number(descuento.valor);
  if (!Number.isFinite(valor)) return base;

  if (descuento.modo === "pct") {
    const pct = Math.min(100, Math.max(0, valor));
    return round2(Math.max(0, base * (1 - pct / 100)));
  }

  if (descuento.modo === "monto") {
    const monto = Math.max(0, valor);
    return round2(Math.max(0, base - monto));
  }

  if (descuento.modo === "final") {
    if (valor < 0) return base;
    return round2(valor);
  }

  return base;
}

/**
 * Valida la entrada del formulario de descuento antes de aplicarlo.
 * Devuelve { ok: true, valor } o { ok: false, error }.
 */
export function validarDescuento(modo, valorTexto, suma) {
  const texto = String(valorTexto ?? "").trim();
  if (texto === "") {
    return { ok: false, error: "Ingresa un valor." };
  }

  const num = Number(texto);
  if (!Number.isFinite(num)) {
    return { ok: false, error: "Ingresa un número válido." };
  }

  const base = round2(Number(suma) || 0);

  if (modo === "pct") {
    if (num <= 0 || num > 100) {
      return { ok: false, error: "El porcentaje debe ser mayor a 0 y hasta 100." };
    }
    return { ok: true, valor: round2(num) };
  }

  if (modo === "monto") {
    if (num <= 0) {
      return { ok: false, error: "El monto debe ser mayor a $0." };
    }
    if (round2(num) > base) {
      return {
        ok: false,
        error: `El monto no puede superar ${formatMoney(base)}.`,
      };
    }
    return { ok: true, valor: round2(num) };
  }

  if (modo === "final") {
    if (num < 0) {
      return { ok: false, error: "El precio final no puede ser negativo." };
    }
    return { ok: true, valor: round2(num) };
  }

  return { ok: false, error: "Tipo de descuento no válido." };
}

function textoBaseDescuento(descuento) {
  if (!descuento || typeof descuento !== "object") return "";
  const valor = round2(Number(descuento.valor) || 0);

  if (descuento.modo === "pct") {
    return `Descuento ${valor} %`;
  }
  if (descuento.modo === "monto") {
    return `Descuento ${formatMoney(valor)}`;
  }
  if (descuento.modo === "final") {
    return "Precio final";
  }
  return "";
}

/**
 * Arma el texto que se muestra en el renglón del descuento aplicado en el ticket.
 * Si el precio final es mayor que la suma (montoDescuento < 0), indica «Ajuste · precio final».
 */
export function formatearEtiquetaDescuento(descuento, montoDescuento = 0) {
  if (!descuento) return "";
  const motivo = String(descuento.motivo || "").trim();

  if (descuento.modo === "final" && round2(montoDescuento) < 0) {
    return motivo ? `Ajuste · precio final · ${motivo}` : "Ajuste · precio final";
  }

  const base = textoBaseDescuento(descuento);
  if (!base) return "";
  return motivo ? `${base} · ${motivo}` : base;
}

/**
 * Arma el motivoAjuste que se envía al servidor (máx. 120 caracteres).
 * Si el ajuste resultante es 0, devuelve cadena vacía.
 */
export function formatearMotivoAjuste(descuento, ajuste) {
  if (!descuento || round2(ajuste) === 0) return "";
  const base = textoBaseDescuento(descuento);
  if (!base) return "";
  const motivo = String(descuento.motivo || "").trim();
  const texto = motivo ? `${base} · ${motivo}` : base;
  return texto.slice(0, 120);
}

/**
 * Calcula el faltante de efectivo cuando el método es Efectivo, el monto recibido
 * no está vacío, es numérico y resulta menor al total a pagar.
 */
export function calcularFaltanteEfectivo(metodoPago, montoRecibido, totalPagar) {
  if (metodoPago !== "Efectivo") return 0;
  const texto = String(montoRecibido ?? "").trim();
  if (texto === "") return 0;
  const recibido = Number(texto);
  const total = round2(Number(totalPagar) || 0);
  if (!Number.isFinite(recibido) || recibido >= total) return 0;
  return round2(total - recibido);
}
