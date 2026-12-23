import { formatMoney } from "../../../utils/formato";
import { esCierreAutomatico, fmtDate, fmtHorarioTurno } from "../utils/formatos";

function construirRenglonesEfectivo(corte) {
  const prestamosEf = Number(corte?.prestamos_efectivo ?? 0);
  const prestamosDevEf = Number(corte?.prestamos_devueltos_efectivo ?? 0);
  const devVentasEf = Number(corte?.devoluciones_efectivo ?? 0);

  const renglones = [
    {
      etiqueta: "Fondo",
      montoTexto: formatMoney(corte?.monto_inicial),
      colorMonto: "text-slate-700",
    },
    {
      etiqueta: "Ventas",
      montoTexto: `+${formatMoney(corte?.ventas_efectivo)}`,
      colorMonto: "text-emerald-700",
    },
    {
      etiqueta: "Gastos",
      montoTexto: `−${formatMoney(corte?.gastos_efectivo)}`,
      colorMonto: "text-rose-600",
    },
  ];

  if (prestamosEf > 0) {
    renglones.push({
      etiqueta: "Préstamos",
      montoTexto: `+${formatMoney(prestamosEf)}`,
      colorMonto: "text-indigo-700",
    });
  }

  if (prestamosDevEf > 0) {
    renglones.push({
      etiqueta: "Dev. préstamos",
      montoTexto: `−${formatMoney(prestamosDevEf)}`,
      colorMonto: "text-amber-700",
    });
  }

  if (devVentasEf > 0) {
    renglones.push({
      etiqueta: "Dev. ventas",
      montoTexto: `−${formatMoney(devVentasEf)}`,
      colorMonto: "text-blue-700",
    });
  }

  return renglones;
}

function obtenerEstadoArqueo(corte, isAutoClose) {
  const isCorteCerrado = corte?.estado === "CERRADA";
  const dif = corte?.diferencia;
  const hasDif =
    isCorteCerrado && !isAutoClose && dif !== null && dif !== undefined;

  let contado;
  if (!isCorteCerrado) {
    contado = {
      tipo: "en_curso",
      texto: "En curso",
      clase: "whitespace-nowrap text-xs italic text-slate-400",
    };
  } else if (
    isAutoClose ||
    corte?.monto_final === null ||
    corte?.monto_final === undefined
  ) {
    contado = {
      tipo: "sin_contar",
      texto: "Sin contar",
      clase: "whitespace-nowrap text-xs font-semibold text-slate-500",
    };
  } else {
    contado = {
      tipo: "monto",
      texto: formatMoney(corte.monto_final),
      clase:
        "whitespace-nowrap text-sm font-black tabular-nums text-emerald-700",
    };
  }

  let diferencia = null;
  if (hasDif) {
    const difNum = Number(dif);
    if (Math.abs(difNum) < 0.01) {
      diferencia = {
        prefijo: "✓",
        etiqueta: "Cuadrada",
        clase: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    } else if (difNum > 0) {
      diferencia = {
        prefijo: `+${formatMoney(difNum)}`,
        etiqueta: "(Sobrante)",
        clase: "border-blue-200 bg-blue-50 text-blue-700",
      };
    } else {
      diferencia = {
        prefijo: `−${formatMoney(Math.abs(difNum))}`,
        etiqueta: "(Faltante)",
        clase: "border-rose-200 bg-rose-50 text-rose-700",
      };
    }
  }

  return { contado, diferencia };
}

export function EstadoCorteBadge({ estado }) {
  const isCorteCerrado = estado === "CERRADA";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-black ${
        isCorteCerrado
          ? "border border-slate-200 bg-slate-100 text-slate-700"
          : "border border-emerald-200 bg-emerald-100 text-emerald-800"
      }`}
    >
      {estado}
    </span>
  );
}

export function MovimientoEfectivoCorte({ corte }) {
  const renglones = construirRenglonesEfectivo(corte);

  return (
    <div className="flex flex-col gap-0.5 text-xs">
      {renglones.map((r) => (
        <div
          key={r.etiqueta}
          className="flex items-baseline justify-between gap-2"
        >
          <span className="whitespace-nowrap font-medium text-slate-500">
            {r.etiqueta}
          </span>
          <span
            className={`whitespace-nowrap font-bold tabular-nums ${r.colorMonto}`}
          >
            {r.montoTexto}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ContadoYDiferenciaCorte({ corte, isAutoClose }) {
  const autoClose =
    typeof isAutoClose === "boolean" ? isAutoClose : esCierreAutomatico(corte);
  const { contado, diferencia } = obtenerEstadoArqueo(corte, autoClose);

  return (
    <div className="flex flex-col items-start gap-1">
      {contado.tipo === "monto" ? (
        <strong className={contado.clase}>{contado.texto}</strong>
      ) : (
        <span className={contado.clase}>{contado.texto}</span>
      )}

      {diferencia && (
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-black tabular-nums ${diferencia.clase}`}
        >
          <span>{diferencia.prefijo}</span>
          <span className="text-[11px] font-bold">{diferencia.etiqueta}</span>
        </span>
      )}
    </div>
  );
}

export function ResponsablesCorte({ corte, isAutoClose, enTabla = false }) {
  const isCorteCerrado = corte?.estado === "CERRADA";
  const autoClose =
    typeof isAutoClose === "boolean" ? isAutoClose : esCierreAutomatico(corte);
  const nombreApertura = corte?.usuario_apertura_nombre || "—";
  const nombreCierre =
    corte?.usuario_cierre_nombre || (autoClose ? "Sistema" : "—");

  return (
    <div
      className={`flex min-w-0 flex-col gap-1 ${
        enTabla ? "max-w-[126px]" : "w-full"
      }`}
    >
      <p
        className="line-clamp-2 text-xs font-medium leading-snug text-slate-700"
        title={`Abrió: ${nombreApertura}`}
      >
        <span className="text-[11px] font-bold uppercase text-slate-400">
          Abrió:
        </span>{" "}
        {nombreApertura}
      </p>
      {isCorteCerrado && (
        <p
          className="line-clamp-2 text-xs font-medium leading-snug text-slate-700"
          title={`Cerró: ${nombreCierre}`}
        >
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Cerró:
          </span>{" "}
          {nombreCierre}
        </p>
      )}
    </div>
  );
}

export function BotonesCorte({
  corte,
  onVerFicha,
  onVerDia,
  disposicion = "apilados",
}) {
  const esTarjeta = disposicion === "mitad";
  const claseContenedor = esTarjeta
    ? "grid grid-cols-2 gap-2"
    : "mx-auto flex w-[92px] flex-col gap-1.5";
  const claseBoton = esTarjeta
    ? "inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
    : "inline-flex min-h-[32px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-100 cursor-pointer";

  return (
    <div className={claseContenedor}>
      <button
        type="button"
        onClick={() => onVerFicha(corte)}
        className={claseBoton}
        title="Ver Ficha y Auditoría Completa"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0 text-blue-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
        <span>Ficha</span>
      </button>

      <button
        type="button"
        onClick={() => onVerDia(corte)}
        className={claseBoton}
        title="Cargar y ver todos los movimientos de este día"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
        <span>Ver Día</span>
      </button>
    </div>
  );
}

export default function TarjetaCorte({ corte, onVerFicha, onVerDia }) {
  const horarioCorte = fmtHorarioTurno(corte);

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* Encabezado: corte, estado, fecha y horario */}
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-sm font-black text-slate-900">
              #{corte.id_caja}
            </span>
            <EstadoCorteBadge estado={corte.estado} />
          </div>
          <strong className="whitespace-nowrap text-xs font-bold text-slate-800">
            {fmtDate(corte.fecha_apertura)}
          </strong>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {horarioCorte.display}
        </span>
      </div>

      {/* Movimiento de efectivo */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
        <MovimientoEfectivoCorte corte={corte} />
      </div>

      {/* Esperado, contado y diferencia */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
        <div className="min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Esperado
          </span>
          <strong className="mt-0.5 block whitespace-nowrap text-sm font-black tabular-nums text-slate-900">
            {formatMoney(corte.monto_actual)}
          </strong>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Contado y diferencia
          </span>
          <div className="mt-0.5">
            <ContadoYDiferenciaCorte
              corte={corte}
              isAutoClose={horarioCorte.isAutoClose}
            />
          </div>
        </div>
      </div>

      {/* Responsables */}
      <div className="border-t border-slate-100 pt-2.5">
        <ResponsablesCorte
          corte={corte}
          isAutoClose={horarioCorte.isAutoClose}
        />
      </div>

      {/* Acciones */}
      <div className="mt-auto pt-1">
        <BotonesCorte
          corte={corte}
          onVerFicha={onVerFicha}
          onVerDia={onVerDia}
          disposicion="mitad"
        />
      </div>
    </article>
  );
}
