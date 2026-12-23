export function fmtDate(value) {
  if (!value) return "-";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const clean = value.slice(0, 10);
    const [yyyy, mm, dd] = clean.split("-");
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    return d.toLocaleDateString("es-MX", { dateStyle: "medium" });
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("es-MX", { dateStyle: "medium" });
}

export function fmtTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
  }
  if (typeof value === "string" && value.includes(":")) {
    const clean = value.trim();
    if (!clean.includes("-") && !clean.includes("T")) {
      const parts = clean.split(":");
      if (parts.length >= 2) {
        let h = parseInt(parts[0], 10);
        const m = parts[1];
        const ampm = h >= 12 ? "p.m." : "a.m.";
        h = h % 12 || 12;
        return `${h}:${m} ${ampm}`;
      }
    }
  }
  return String(value);
}

export function esCierreAutomatico(corte) {
  if (!corte) return false;
  if (typeof corte.cierre_automatico === "boolean") return corte.cierre_automatico;
  if (typeof corte.CierreAutomatico === "boolean") return corte.CierreAutomatico;
  const estado = corte.estado ?? corte.Estado;
  const usuarioCierre = corte.id_usuario_cierre ?? corte.UsuarioCierre;
  return estado === "CERRADA" && (usuarioCierre === null || usuarioCierre === undefined);
}

export function fmtHorarioTurno(corte) {
  if (!corte) return { openStr: "—", closeStr: "—", display: "—", isAutoClose: false };

  const horaApertura = corte.hora_apertura ?? corte.HoraApertura;
  const horaCierre = corte.hora_cierre ?? corte.HoraCierre;
  const estado = corte.estado ?? corte.Estado;

  // 1. Apertura: siempre la hora real; si no hay dato, guion largo.
  const openStr = horaApertura ? fmtTime(horaApertura) : "—";

  // 2. Cierre: en curso, cierre automático (sin hora), hora real o guion largo.
  const isAutoClose = esCierreAutomatico(corte);
  let closeStr = "—";

  if (estado !== "CERRADA") {
    closeStr = "(En curso)";
  } else if (isAutoClose) {
    closeStr = "Cierre automático";
  } else if (horaCierre) {
    closeStr = fmtTime(horaCierre);
  }

  return {
    openStr,
    closeStr,
    display: `${openStr} → ${closeStr}`,
    isAutoClose,
  };
}

export function sumByKey(rows, key) {
  if (!Array.isArray(rows)) return 0;
  return rows.reduce((acc, r) => acc + Number(r?.[key] ?? 0), 0);
}
