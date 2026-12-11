
const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 2,
});

export function fmtMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "$0.00";
  return money.format(n);
}

export function fmtDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}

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
  if (!value) return "-";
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

export function fmtHorarioTurno(corte) {
  if (!corte) return { openStr: "-", closeStr: "-", display: "-" };

  // 1. Apertura
  let openStr = "8:00 a.m.";
  if (corte.hora_apertura) {
    const dOpen = new Date(corte.hora_apertura);
    if (!Number.isNaN(dOpen.getTime())) {
      const h = dOpen.getHours();
      // Si fue abierto en jornada regular (8am - 9pm), mostramos la hora real.
      // Si fue apertura automática nocturna / recuperación (antes de 8am o después de 9pm), forzamos 8:00 a.m.
      if (h >= 8 && h < 21) {
        openStr = dOpen.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
      } else {
        openStr = "8:00 a.m.";
      }
    }
  }

  // 2. Cierre
  let closeStr = "";
  const isAutoClose = corte.estado === "CERRADA" && !corte.id_usuario_cierre;

  if (corte.estado !== "CERRADA") {
    closeStr = "(En curso)";
  } else if (isAutoClose) {
    closeStr = "8:00 p.m. (Auto)";
  } else if (corte.hora_cierre) {
    const dClose = new Date(corte.hora_cierre);
    if (!Number.isNaN(dClose.getTime())) {
      closeStr = dClose.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
    } else {
      closeStr = "8:00 p.m.";
    }
  } else {
    closeStr = "8:00 p.m.";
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
