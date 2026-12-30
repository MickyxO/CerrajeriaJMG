import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  formatearFechaEncabezado,
  formatearMesAnio,
} from "../../pages/agenda/utils/agenda";

const ENCABEZADOS_DIAS = [
  { corto: "L", completo: "Lunes" },
  { corto: "M", completo: "Martes" },
  { corto: "M", completo: "Miércoles" },
  { corto: "J", completo: "Jueves" },
  { corto: "V", completo: "Viernes" },
  { corto: "S", completo: "Sábado" },
  { corto: "D", completo: "Domingo" },
];

const CLASE_BOTON_BASE =
  "inline-flex min-h-[40px] md:min-h-[34px] items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer";

const CLASE_BOTON_COMPACTO_BASE =
  "inline-flex min-h-[36px] md:min-h-[28px] items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer";

export const CLASE_BOTON_CALENDARIO = `${CLASE_BOTON_BASE} px-3`;

function etiquetaCitasDia(fecha, total) {
  const nombreDia = formatearFechaEncabezado(fecha);
  if (!total) return `${nombreDia}, sin citas`;
  if (total === 1) return `${nombreDia}, 1 cita`;
  return `${nombreDia}, ${total} citas`;
}

function tituloTooltipDia(etiquetaBase, marca) {
  if (!marca?.total) return undefined;
  if (marca.sinCerrar) return `${etiquetaBase}, sin cerrar`;
  if (marca.atendidas) return `${etiquetaBase}, atendidas`;
  return etiquetaBase;
}

export default function CalendarioCitas({
  hoy,
  mesVisible,
  dias,
  marcas,
  seleccionado,
  elegirDia,
  irMes,
  irHoy,
  errorAtendidas,
  reintentarAtendidas,
  compacto = false,
}) {
  const tituloMes = formatearMesAnio(mesVisible?.anio, mesVisible?.mes);
  const claseBotonHoy = compacto
    ? `${CLASE_BOTON_COMPACTO_BASE} px-2.5`
    : `${CLASE_BOTON_BASE} px-3`;
  const claseBotonFlecha = compacto
    ? `${CLASE_BOTON_COMPACTO_BASE} px-2`
    : `${CLASE_BOTON_BASE} px-2`;

  return (
    <div>
      {/* Cabecera */}
      <div className={`${compacto ? "mb-1" : "mb-1.5"} flex items-center gap-1.5`}>
        <p className="flex-1 truncate text-sm font-extrabold text-slate-800">
          {tituloMes}
        </p>

        <button
          type="button"
          onClick={irHoy}
          className={claseBotonHoy}
        >
          Hoy
        </button>

        <button
          type="button"
          onClick={() => irMes(-1)}
          aria-label="Mes anterior"
          className={claseBotonFlecha}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => irMes(1)}
          aria-label="Mes siguiente"
          className={claseBotonFlecha}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Rejilla de 7 columnas */}
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {ENCABEZADOS_DIAS.map((d) => (
          <div
            key={d.completo}
            className={
              compacto
                ? "pb-0.5 text-[11px] font-bold leading-none text-slate-500"
                : "py-1 text-[11px] font-bold text-slate-500"
            }
          >
            <span aria-hidden="true">{d.corto}</span>
            <span className="sr-only">{d.completo}</span>
          </div>
        ))}

        {(dias || []).map((celda) => {
          const marca = marcas?.get(celda.fecha);
          const esHoy = Boolean(hoy && celda.fecha === hoy);
          const esElegido = Boolean(seleccionado && celda.fecha === seleccionado);
          const ariaLabel = etiquetaCitasDia(celda.fecha, marca?.total || 0);

          let claseDia = "text-slate-700 hover:bg-blue-50";
          if (esElegido) {
            claseDia = "bg-gradient-to-r from-blue-700 to-indigo-700 text-white";
          } else if (esHoy) {
            claseDia = "ring-2 ring-inset ring-blue-600 text-blue-700 hover:bg-blue-50";
          } else if (celda.fueraDeMes) {
            claseDia = "text-slate-400 hover:bg-blue-50";
          }

          return (
            <button
              key={celda.fecha}
              type="button"
              onClick={() => elegirDia(celda.fecha)}
              aria-pressed={esElegido}
              aria-current={esHoy ? "date" : undefined}
              aria-label={ariaLabel}
              title={compacto ? tituloTooltipDia(ariaLabel, marca) : undefined}
              className={`flex ${
                compacto
                  ? "h-[34px] md:h-[26px] rounded-lg"
                  : "h-[38px] md:h-[30px] rounded-[10px]"
              } w-full flex-col items-center justify-center text-[13px] font-bold leading-none transition-colors cursor-pointer ${claseDia}`}
            >
              <span>{celda.dia}</span>
              <span
                className={`${
                  compacto ? "mt-px" : "mt-0.5"
                } flex h-[5px] items-center justify-center gap-[2px]`}
                aria-hidden="true"
              >
                {marca?.sinCerrar && (
                  <span
                    className={`h-[5px] w-[5px] rounded-full ${
                      esElegido ? "bg-white" : "bg-rose-600"
                    }`}
                  />
                )}
                {marca?.porVenir && (
                  <span
                    className={`h-[5px] w-[5px] rounded-full ${
                      esElegido ? "bg-white" : "bg-blue-600"
                    }`}
                  />
                )}
                {marca?.atendidas && (
                  <span
                    className={`h-[5px] w-[5px] rounded-full ${
                      esElegido ? "bg-white" : "bg-slate-400"
                    }`}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Leyenda (solo en modo normal) */}
      {!compacto && (
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[6px] w-[6px] rounded-full bg-blue-600" aria-hidden="true" />
            Con citas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[6px] w-[6px] rounded-full bg-rose-600" aria-hidden="true" />
            Sin cerrar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[6px] w-[6px] rounded-full bg-slate-400" aria-hidden="true" />
            Atendidas
          </span>
        </div>
      )}

      {errorAtendidas && (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-rose-700"
        >
          <span>No se pudieron cargar las citas atendidas.</span>
          <button
            type="button"
            onClick={reintentarAtendidas}
            className="underline font-bold hover:text-rose-800 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
