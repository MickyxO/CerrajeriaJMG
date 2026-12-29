const pool = require("../../config/db");
const { BUSINESS_TZ } = require("../caja/caja.comun");

const MINUTOS_ANTES_CITA = 30;
const MAX_AVISOS_INDIVIDUALES = 3;

function datosHora12(horaStr) {
  if (typeof horaStr !== "string") return { h12: null, texto: "" };
  const match = horaStr.trim().match(/^(\d{2}):(\d{2})/);
  if (!match) return { h12: null, texto: horaStr.trim() };
  const h24 = Number(match[1]);
  const min = match[2];
  const sufijo = h24 >= 12 ? "pm" : "am";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { h12, texto: `${h12}:${min} ${sufijo}` };
}

function extraerHoraLocal(fechaHora) {
  if (fechaHora === null || fechaHora === undefined) return "";
  const fecha = fechaHora instanceof Date ? fechaHora : new Date(fechaHora);
  if (Number.isNaN(fecha.getTime())) return "";

  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);

  const hora = partes.find((p) => p.type === "hour")?.value;
  const minuto = partes.find((p) => p.type === "minute")?.value;
  if (!hora || !minuto) return "";
  return `${hora}:${minuto}`;
}

function hora12DeFila(fila) {
  if (typeof fila?.hora_local === "string" && /^\d{2}:\d{2}/.test(fila.hora_local.trim())) {
    return datosHora12(fila.hora_local);
  }
  return datosHora12(extraerHoraLocal(fila?.fecha_hora));
}

function timestampDe(valor) {
  if (valor instanceof Date) return valor.getTime();
  if (valor === null || valor === undefined) return NaN;
  return Date.parse(valor);
}

function compararFilasPorFecha(a, b) {
  const ta = timestampDe(a?.fecha_hora);
  const tb = timestampDe(b?.fecha_hora);
  if (!Number.isNaN(ta) && !Number.isNaN(tb) && ta !== tb) {
    return ta - tb;
  }
  return (Number(a?.id_agenda) || 0) - (Number(b?.id_agenda) || 0);
}

function armarAvisos(filas) {
  if (!Array.isArray(filas) || filas.length === 0) {
    return [];
  }

  if (filas.length > MAX_AVISOS_INDIVIDUALES) {
    const citas = filas.filter((f) => f?.tipo === "CITA").length;
    const pendientes = filas.length - citas;
    const partes = [];
    if (citas > 0) {
      partes.push(`Citas próximas: ${citas}.`);
    }
    if (pendientes > 0) {
      partes.push(`Pendientes por atender: ${pendientes}.`);
    }
    return [
      {
        titulo: `Agenda: ${filas.length} avisos`,
        cuerpo: partes.join(" "),
      },
    ];
  }

  const ordenadas = [...filas].sort(compararFilasPorFecha);

  return ordenadas.map((fila) => {
    const cliente = String(fila?.cliente ?? "").trim();
    const asunto = String(fila?.asunto ?? "").trim();

    if (fila?.tipo === "CITA") {
      const { h12, texto } = hora12DeFila(fila);
      const articulo = h12 === 1 ? "la" : "las";
      return {
        titulo: `Cita a ${articulo} ${texto}`,
        cuerpo: `${cliente}: ${asunto}`,
      };
    }

    if (fila?.tipo === "COTIZACION") {
      const tieneMonto =
        fila.monto !== null &&
        fila.monto !== undefined &&
        String(fila.monto).trim() !== "";
      return {
        titulo: tieneMonto
          ? `Falta avisar a ${cliente}`
          : `Falta cotizar a ${cliente}`,
        cuerpo: asunto,
      };
    }

    return {
      titulo: `Pendiente con ${cliente}`,
      cuerpo: asunto,
    };
  });
}

async function tomarRecordatorios() {
  const res = await pool.query(
    `UPDATE agenda
     SET recordado_en = timezone('UTC', now())
     WHERE estado = 'ABIERTO'
       AND recordado_en IS NULL
       AND (
         (
           tipo = 'CITA'
           AND fecha_hora > timezone('UTC', now())
           AND fecha_hora <= timezone('UTC', now()) + make_interval(mins => $2)
         )
         OR (
           tipo IN ('COTIZACION', 'PENDIENTE')
           AND fecha_hora <= timezone('UTC', now())
         )
       )
     RETURNING
       id_agenda,
       tipo,
       fecha_hora,
       to_char((fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE $1, 'HH24:MI') AS hora_local,
       cliente,
       asunto,
       monto`,
    [BUSINESS_TZ, MINUTOS_ANTES_CITA]
  );

  return armarAvisos(res.rows || []);
}

module.exports = {
  MINUTOS_ANTES_CITA,
  armarAvisos,
  tomarRecordatorios,
};
