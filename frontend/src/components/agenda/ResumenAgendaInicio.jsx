import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Calendar, CalendarDays, CheckCircle2 } from "lucide-react";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import {
  agruparCitas,
  agruparPendientes,
  describirPendiente,
  etiquetaSinCerrar,
  formatearHora12,
  yaPaso,
} from "../../pages/agenda/utils/agenda";

const MAX_RENGLONES = 3;

export default function ResumenAgendaInicio() {
  const navigate = useNavigate();
  const {
    hoy,
    registros,
    haCargado,
    cargandoInicial,
    errorCarga,
    ahoraMs,
    recargar,
  } = useDatosAgenda();

  const pendientesAgrupados = useMemo(
    () => agruparPendientes(registros, hoy, ahoraMs),
    [registros, hoy, ahoraMs]
  );

  const citasAgrupadas = useMemo(
    () => agruparCitas(registros, hoy),
    [registros, hoy]
  );

  const atrasadosCount = pendientesAgrupados.atrasados.length;
  const pendientesLista = useMemo(
    () => [...pendientesAgrupados.atrasados, ...pendientesAgrupados.paraHoy],
    [pendientesAgrupados]
  );
  const pendientesVisibles = pendientesLista.slice(0, MAX_RENGLONES);
  const pendientesRestantes = Math.max(0, pendientesLista.length - MAX_RENGLONES);

  const citasAbiertasHoy = useMemo(
    () => citasAgrupadas.hoy.filter((c) => c.Estado === "ABIERTO"),
    [citasAgrupadas]
  );
  const citasVisibles = citasAbiertasHoy.slice(0, MAX_RENGLONES);
  const citasRestantes = Math.max(0, citasAbiertasHoy.length - MAX_RENGLONES);

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
          <h2 className="truncate text-base font-extrabold text-slate-800">
            Hoy en la agenda
          </h2>
        </div>

        <button
          type="button"
          onClick={() => navigate("/agenda")}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Ver agenda
        </button>
      </div>

      {cargandoInicial && !haCargado ? (
        <p className="py-6 text-center text-sm font-semibold text-slate-500">
          Cargando agenda…
        </p>
      ) : !haCargado && errorCarga ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>No se pudo cargar la agenda.</span>
          </div>
          <button
            type="button"
            onClick={() => recargar()}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-rose-300 bg-white px-3.5 text-sm font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : haCargado ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Columna 1: Pendientes */}
          <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-800">Pendientes</h3>
              {atrasadosCount > 0 && (
                <span className="shrink-0 text-xs font-extrabold text-rose-700">
                  {atrasadosCount === 1
                    ? "1 atrasado"
                    : `${atrasadosCount} atrasados`}
                </span>
              )}
            </div>

            {pendientesVisibles.length === 0 ? (
              <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-3 py-5 text-center text-slate-500">
                <CheckCircle2 className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="mt-1.5 text-sm font-semibold text-slate-500">
                  No le debes aviso a nadie
                </p>
              </div>
            ) : (
              <>
                <ul className="mt-3 space-y-2">
                  {pendientesVisibles.map((registro) => {
                    const descripcion = describirPendiente(registro);
                    const esAtrasado = yaPaso(registro, ahoraMs);
                    return (
                      <li
                        key={registro.IdAgenda}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                          esAtrasado
                            ? "border-rose-200/80 bg-rose-50/50"
                            : "border-slate-200/80 bg-white"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {registro.Cliente}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {registro.Asunto}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${descripcion.claseEtiqueta}`}
                        >
                          {descripcion.etiqueta}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {pendientesRestantes > 0 && (
                  <p className="mt-2.5 text-xs font-bold text-slate-500">
                    y {pendientesRestantes} más
                  </p>
                )}
              </>
            )}
          </div>

          {/* Columna 2: Citas de hoy */}
          <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-800">Citas de hoy</h3>
            </div>

            {citasVisibles.length === 0 ? (
              <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-3 py-5 text-center text-slate-500">
                <Calendar className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <p className="mt-1.5 text-sm font-semibold text-slate-500">
                  No hay citas para hoy
                </p>
              </div>
            ) : (
              <>
                <ul className="mt-3 space-y-2">
                  {citasVisibles.map((cita) => {
                    const esSinCerrar = Boolean(hoy && cita.Fecha && cita.Fecha < hoy);
                    return (
                      <li
                        key={cita.IdAgenda}
                        className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5"
                      >
                        <span className="w-[70px] shrink-0 pt-0.5 text-xs font-extrabold text-blue-700">
                          {formatearHora12(cita.Hora)}
                        </span>
                        <div className="min-w-0 flex-1">
                          {esSinCerrar && (
                            <span className="mb-1 inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                              {etiquetaSinCerrar(cita.Fecha, hoy)}
                            </span>
                          )}
                          <p className="truncate text-sm font-bold text-slate-800">
                            {cita.Cliente}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {cita.Asunto}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {citasRestantes > 0 && (
                  <p className="mt-2.5 text-xs font-bold text-slate-500">
                    y {citasRestantes} más
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
