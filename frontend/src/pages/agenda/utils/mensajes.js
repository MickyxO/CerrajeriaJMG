import { formatMoney } from "../../../utils/formato";
import {
  formatearFechaEncabezado,
  formatearHora12,
  sumarDias,
} from "./agenda";

/**
 * Normaliza un teléfono para wa.me:
 * - 10 dígitos -> antepone 52
 * - 13 dígitos que empiezan con 521 -> 52 + últimos 10
 * - otros largos -> los mismos dígitos
 * - sin teléfono -> null
 */
export function numeroWhatsApp(telefono) {
  if (telefono === null || telefono === undefined) return null;
  const digitos = String(telefono).replace(/\D/g, "");
  if (!digitos) return null;
  if (digitos.length === 10) {
    return `52${digitos}`;
  }
  if (digitos.length === 13 && digitos.startsWith("521")) {
    return `52${digitos.slice(3)}`;
  }
  return digitos;
}

/**
 * Construye el enlace https://wa.me/<numero>?text=<mensaje codificado>
 */
export function enlaceWhatsApp(telefono, mensaje = "") {
  const numero = numeroWhatsApp(telefono);
  if (!numero) return null;
  const texto = mensaje == null ? "" : String(mensaje);
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

/**
 * Construye el enlace tel:+<numeroWhatsApp> para llamadas en celular.
 */
export function enlaceTelefono(telefono) {
  const numero = numeroWhatsApp(telefono);
  if (!numero) return null;
  return `tel:+${numero}`;
}

function fraseHora(horaStr) {
  const hora12Texto = formatearHora12(horaStr);
  if (!hora12Texto) return "";
  const match =
    typeof horaStr === "string" ? horaStr.trim().match(/^(\d{2}):(\d{2})/) : null;
  const h12 = match
    ? Number(match[1]) % 12 === 0
      ? 12
      : Number(match[1]) % 12
    : null;
  return `${h12 === 1 ? "a la" : "a las"} ${hora12Texto}`;
}

const PREFIJO_AVISO_LLEGADA = "Avisar que ya llegó: ";

/**
 * Construye el mensaje inicial para WhatsApp según el tipo de registro.
 */
export function mensajeInicial(registro, hoy) {
  const cliente = String(registro?.Cliente || "").trim();
  const saludo = cliente ? `Hola, ${cliente}.` : "Hola.";

  if (registro?.Tipo === "PENDIENTE") {
    const asunto = String(registro.Asunto || "").trim();
    if (asunto.startsWith(PREFIJO_AVISO_LLEGADA)) {
      const resto = asunto.slice(PREFIJO_AVISO_LLEGADA.length).trim();
      if (resto) {
        return `${saludo} Ya llegó su pedido a Cerrajería JMG: ${resto}. Puede pasar por él cuando guste.`;
      }
    }
  }

  if (
    registro?.Tipo === "COTIZACION" &&
    registro.Monto !== null &&
    registro.Monto !== undefined
  ) {
    const asunto = String(registro.Asunto || "").trim();
    const total = formatMoney(registro.Monto);
    return (
      `${saludo} Le compartimos su cotización de Cerrajería JMG:\n\n` +
      `${asunto}\n` +
      `Total: ${total}\n\n` +
      `¿Gusta que lo agendemos?`
    );
  }

  if (
    registro?.Tipo === "CITA" &&
    hoy &&
    registro.Fecha &&
    registro.Fecha >= hoy
  ) {
    const fechaLarga = formatearFechaEncabezado(registro.Fecha).toLowerCase();
    let fraseFecha = "";
    if (fechaLarga) {
      if (registro.Fecha === hoy) {
        fraseFecha = `hoy ${fechaLarga}`;
      } else if (registro.Fecha === sumarDias(hoy, 1)) {
        fraseFecha = `mañana ${fechaLarga}`;
      } else {
        fraseFecha = `el ${fechaLarga}`;
      }
    }

    const horaTexto = fraseHora(registro.Hora);
    const detalle =
      fraseFecha && horaTexto
        ? `${fraseFecha} ${horaTexto}`
        : fraseFecha || horaTexto;

    if (detalle) {
      return `${saludo} Le recordamos su cita en Cerrajería JMG: ${detalle}.`;
    }
  }

  return `${saludo} Le escribimos de Cerrajería JMG: `;
}
