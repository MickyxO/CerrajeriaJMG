const DIAS_SEMANA = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

const MESES_LARGOS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export const CLASE_CAMPO_AGENDA =
  "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 focus:border-blue-500 focus:outline-none";

/**
 * Parte una fecha "YYYY-MM-DD" sin pasar por `new Date("YYYY-MM-DD")`
 * (que se interpreta en UTC y resta un día en zonas horarias negativas como México).
 */
export function partirFecha(fechaStr) {
  if (typeof fechaStr !== "string") return null;
  const match = fechaStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return {
    anio: Number(match[1]),
    mes: Number(match[2]),
    dia: Number(match[3]),
  };
}

export function sumarDias(fechaStr, dias) {
  const partes = partirFecha(fechaStr);
  if (!partes) return "";
  const utc = new Date(Date.UTC(partes.anio, partes.mes - 1, partes.dia + dias));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diaSemanaDe(fechaStr) {
  const partes = partirFecha(fechaStr);
  if (!partes) return 0;
  return new Date(Date.UTC(partes.anio, partes.mes - 1, partes.dia)).getUTCDay();
}

/** "Martes 29 de diciembre" */
export function formatearFechaEncabezado(fechaStr) {
  const partes = partirFecha(fechaStr);
  if (!partes) return "";
  const diaSem = DIAS_SEMANA[diaSemanaDe(fechaStr)];
  const mes = MESES_LARGOS[partes.mes - 1] || "";
  return `${diaSem} ${partes.dia} de ${mes}`;
}

/** "Jueves 31 dic" */
export function formatearDiaProxima(fechaStr) {
  const partes = partirFecha(fechaStr);
  if (!partes) return "";
  const diaSem = DIAS_SEMANA[diaSemanaDe(fechaStr)];
  const mes = MESES_CORTOS[partes.mes - 1] || "";
  return `${diaSem} ${partes.dia} ${mes}`;
}

/** "Sin cerrar · Ayer" o "Sin cerrar · 27 dic" */
export function etiquetaSinCerrar(fechaStr, hoyStr) {
  if (!fechaStr || !hoyStr) return "Sin cerrar";
  if (fechaStr === sumarDias(hoyStr, -1)) {
    return "Sin cerrar · Ayer";
  }
  const partes = partirFecha(fechaStr);
  if (!partes) return "Sin cerrar";
  const mes = MESES_CORTOS[partes.mes - 1] || "";
  return `Sin cerrar · ${partes.dia} ${mes}`;
}

/** "Hoy", "Mañana", "Ayer" o "27 dic" */
export function formatearFechaRelativa(fechaStr, hoyStr) {
  if (!fechaStr) return "";
  if (hoyStr) {
    if (fechaStr === hoyStr) return "Hoy";
    if (fechaStr === sumarDias(hoyStr, 1)) return "Mañana";
    if (fechaStr === sumarDias(hoyStr, -1)) return "Ayer";
  }
  const partes = partirFecha(fechaStr);
  if (!partes) return fechaStr;
  const mes = MESES_CORTOS[partes.mes - 1] || "";
  return `${partes.dia} ${mes}`;
}

/** "16:40" -> "4:40 pm" */
export function formatearHora12(horaStr) {
  if (typeof horaStr !== "string") return "";
  const match = horaStr.trim().match(/^(\d{2}):(\d{2})/);
  if (!match) return horaStr;
  const h24 = Number(match[1]);
  const min = match[2];
  const sufijo = h24 >= 12 ? "pm" : "am";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${sufijo}`;
}

/** Formatea 10 dígitos, lada +52 / +52 1, o antepone '+' en otros largos */
export function formatearTelefono(telefono) {
  if (!telefono) return "";
  const digitos = String(telefono).replace(/\D/g, "");
  if (!digitos) return String(telefono);
  if (digitos.length === 10) {
    return `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`;
  }
  if (digitos.length === 12 && digitos.startsWith("52")) {
    return `+52 ${digitos.slice(2, 4)} ${digitos.slice(4, 8)} ${digitos.slice(8)}`;
  }
  if (digitos.length === 13 && digitos.startsWith("521")) {
    return `+52 1 ${digitos.slice(3, 5)} ${digitos.slice(5, 9)} ${digitos.slice(9)}`;
  }
  return `+${digitos}`;
}

export function yaPaso(registro, ahoraMs) {
  if (!registro?.FechaHora) return false;
  const ts = Date.parse(registro.FechaHora);
  if (Number.isNaN(ts)) return false;
  return ts <= ahoraMs;
}

/**
 * Fuente única de verdad para la etiqueta, color y botones de cada pendiente/cotización.
 */
export function describirPendiente(registro) {
  const tieneTelefono = Boolean(
    registro?.Telefono && String(registro.Telefono).replace(/\D/g, "")
  );

  if (registro?.Tipo === "COTIZACION") {
    const tieneMonto = registro.Monto !== null && registro.Monto !== undefined;
    if (!tieneMonto) {
      return {
        clave: "POR_COTIZAR",
        etiqueta: "Por cotizar",
        claseEtiqueta: "bg-amber-100 text-amber-800",
        accionPrincipal: {
          tipo: "poner_precio",
          texto: "Poner precio",
          esPrimarioAzul: true,
        },
        mostrarCambiarPrecio: false,
        mostrarWhatsApp: false,
      };
    }
    return {
      clave: "FALTA_AVISAR",
      etiqueta: "Falta avisar",
      claseEtiqueta: "bg-blue-100 text-blue-800",
      accionPrincipal: {
        tipo: "cerrar_hecho",
        texto: "Ya le avisé",
        esPrimarioAzul: false,
      },
      mostrarCambiarPrecio: true,
      mostrarWhatsApp: tieneTelefono,
    };
  }

  return {
    clave: "PENDIENTE",
    etiqueta: "Pendiente",
    claseEtiqueta: "bg-slate-200 text-slate-700",
    accionPrincipal: {
      tipo: "cerrar_hecho",
      texto: "Listo",
      esPrimarioAzul: false,
    },
    mostrarCambiarPrecio: false,
    mostrarWhatsApp: tieneTelefono,
  };
}

function compararRegistros(a, b) {
  const ta = a.FechaHora ? Date.parse(a.FechaHora) : 0;
  const tb = b.FechaHora ? Date.parse(b.FechaHora) : 0;
  if (ta !== tb) return ta - tb;
  return (a.IdAgenda || 0) - (b.IdAgenda || 0);
}

/**
 * Agrupa las citas en "hoy" (sin cerrar de días anteriores primero, luego abiertas de hoy,
 * al final las de hoy ya atendidas), "manana" y "proximas" (pasado mañana en adelante).
 */
export function agruparCitas(registros, hoyStr) {
  const citas = (registros || []).filter((r) => r.Tipo === "CITA");
  if (!hoyStr) {
    return {
      hoy: [],
      manana: [],
      proximas: [],
      conteoAbiertasHoyYAnteriores: 0,
    };
  }

  const mananaStr = sumarDias(hoyStr, 1);

  const sinCerrarAnteriores = [];
  const abiertasHoy = [];
  const atendidasHoy = [];
  const manana = [];
  const proximas = [];

  for (const c of citas) {
    if (c.Estado === "ABIERTO") {
      if (c.Fecha < hoyStr) {
        sinCerrarAnteriores.push(c);
      } else if (c.Fecha === hoyStr) {
        abiertasHoy.push(c);
      } else if (c.Fecha === mananaStr) {
        manana.push(c);
      } else if (c.Fecha > mananaStr) {
        proximas.push(c);
      }
    } else if (c.Estado === "HECHO" && c.Fecha === hoyStr) {
      atendidasHoy.push(c);
    }
  }

  sinCerrarAnteriores.sort(compararRegistros);
  abiertasHoy.sort(compararRegistros);
  atendidasHoy.sort(compararRegistros);
  manana.sort(compararRegistros);
  proximas.sort(compararRegistros);

  return {
    hoy: [...sinCerrarAnteriores, ...abiertasHoy, ...atendidasHoy],
    manana,
    proximas,
    conteoAbiertasHoyYAnteriores: sinCerrarAnteriores.length + abiertasHoy.length,
  };
}

/**
 * Agrupa cotizaciones y pendientes abiertos en "atrasados", "paraHoy" y "despues".
 */
export function agruparPendientes(registros, hoyStr, ahoraMs) {
  const pendientes = (registros || [])
    .filter((r) => r.Estado === "ABIERTO" && (r.Tipo === "COTIZACION" || r.Tipo === "PENDIENTE"))
    .sort(compararRegistros);

  const atrasados = [];
  const paraHoy = [];
  const despues = [];

  for (const p of pendientes) {
    if (yaPaso(p, ahoraMs)) {
      atrasados.push(p);
    } else if (!hoyStr || p.Fecha <= hoyStr) {
      paraHoy.push(p);
    } else {
      despues.push(p);
    }
  }

  return {
    atrasados,
    paraHoy,
    despues,
    total: pendientes.length,
  };
}

/**
 * Fecha y hora iniciales al crear un registro:
 * hoy y la siguiente hora en punto; si ya son las 23, mañana a las 10:00.
 */
export function sugerenciaFechaHoraCreacion(hoyStr, ahoraDate = new Date()) {
  const horaActual = ahoraDate.getHours();
  if (horaActual >= 23) {
    return {
      fecha: hoyStr ? sumarDias(hoyStr, 1) : "",
      hora: "10:00",
    };
  }
  const siguienteHora = String(horaActual + 1).padStart(2, "0");
  return {
    fecha: hoyStr || "",
    hora: `${siguienteHora}:00`,
  };
}

export function etiquetaTipo(tipo) {
  if (tipo === "COTIZACION") return "Cotización";
  if (tipo === "CITA") return "Cita";
  return "Pendiente";
}

/**
 * Fuente única para el conteo de pendientes atrasados (contador, Inicio y Agenda).
 */
export function contarPendientesAtrasados(registros, hoyStr, ahoraMs) {
  return agruparPendientes(registros, hoyStr, ahoraMs).atrasados.length;
}

/**
 * Citas abiertas que empiezan dentro de los próximos `minutos` y aún no han pasado,
 * ordenadas de la más cercana a la más lejana.
 */
export function citasProximas(registros, ahoraMs, minutos = 30) {
  const ventanaMs = minutos * 60_000;
  return (registros || [])
    .filter((r) => {
      if (r?.Tipo !== "CITA" || r?.Estado !== "ABIERTO" || !r?.FechaHora) {
        return false;
      }
      const ts = Date.parse(r.FechaHora);
      if (Number.isNaN(ts)) return false;
      const diff = ts - ahoraMs;
      return diff > 0 && diff <= ventanaMs;
    })
    .sort(compararRegistros);
}

/** Clave única de aviso por cita y su fecha/hora programada. */
export function claveAvisoCita(cita) {
  return `${cita?.IdAgenda ?? ""}:${cita?.FechaHora ?? ""}`;
}

/** "Cita en 25 minutos", "Cita en 1 minuto" o "Cita ahora" si falta menos de 1 minuto. */
export function textoTiempoRestanteCita(cita, ahoraMs) {
  const ts = cita?.FechaHora ? Date.parse(cita.FechaHora) : NaN;
  if (Number.isNaN(ts)) return "Cita próxima";
  const diffMs = ts - ahoraMs;
  if (diffMs < 60_000) return "Cita ahora";
  const minutos = Math.floor(diffMs / 60_000);
  if (minutos === 1) return "Cita en 1 minuto";
  return `Cita en ${minutos} minutos`;
}
