import { useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Calendar, CalendarDays } from "lucide-react";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import { useCalendarioCitas } from "../../hooks/useCalendarioCitas";
import CalendarioCitas from "./CalendarioCitas";
import {
  agruparCitasPorDia,
  citasDelDia,
  citasPendientes,
  contarPendientesAtrasados,
  formatearFechaEncabezado,
  formatearHora12,
} from "../../pages/agenda/utils/agenda";

function EtiquetaAtrasados({ count, onClick, compacto = false, className = "" }) {
  if (!count) return null;
  const textoCorto = count === 1 ? "1 atrasado" : `${count} atrasados`;
  const textoLargo =
    count === 1 ? "1 pendiente atrasado" : `${count} pendientes atrasados`;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${
        compacto ? "hidden md:inline-flex min-h-[26px] px-2" : "inline-flex min-h-[32px] px-2.5"
      } shrink-0 items-center rounded-full bg-rose-100 text-xs font-bold text-rose-700 hover:bg-rose-200/80 transition-colors cursor-pointer ${className}`}
    >
      <span className={compacto ? "xl:hidden" : "sm:hidden"}>{textoCorto}</span>
      <span className={compacto ? "hidden xl:inline" : "hidden sm:inline"}>
        {textoLargo}
      </span>
    </button>
  );
}

function BotonVerAgenda({ onClick, compacto = false, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${
        compacto
          ? "hidden md:inline-flex min-h-[30px] rounded-lg px-2.5"
          : "inline-flex min-h-[40px] md:min-h-[34px] rounded-xl px-3"
      } shrink-0 items-center justify-center border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer ${className}`}
    >
      Ver agenda
    </button>
  );
}

function RenglonCitaResumen({ cita }) {
  const esHecho = cita.Estado === "HECHO";
  return (
    <li className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-[5px] last:border-b-0">
      <span
        className={`w-[66px] shrink-0 text-xs font-extrabold ${
          esHecho ? "text-slate-400 line-through" : "text-blue-700"
        }`}
      >
        {formatearHora12(cita.Hora)}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-extrabold ${
            esHecho ? "text-slate-400 line-through" : "text-slate-800"
          }`}
        >
          {cita.Cliente}
        </p>
        <p
          className={`truncate text-xs ${
            esHecho ? "text-slate-400" : "text-slate-500"
          }`}
        >
          {cita.Asunto}
        </p>
      </div>
      {esHecho && (
        <span className="shrink-0 text-xs font-bold text-slate-400">
          Ya vino
        </span>
      )}
    </li>
  );
}

export default function ResumenAgendaInicio() {
  const navigate = useNavigate();
  const listaRef = useRef(null);

  const {
    hoy,
    registros,
    haCargado,
    cargandoInicial,
    errorCarga,
    ahoraMs,
    recargar,
  } = useDatosAgenda();

  const calendario = useCalendarioCitas({ hoy, registros });

  const atrasadosCount = useMemo(
    () => contarPendientesAtrasados(registros, hoy, ahoraMs),
    [registros, hoy, ahoraMs]
  );

  const pendientes = useMemo(
    () => citasPendientes(calendario.citas),
    [calendario.citas]
  );

  const gruposPendientes = useMemo(
    () => agruparCitasPorDia(pendientes, hoy),
    [pendientes, hoy]
  );

  const citasSeleccionadas = useMemo(
    () => citasDelDia(calendario.citas, calendario.seleccionado),
    [calendario.citas, calendario.seleccionado]
  );

  useEffect(() => {
    if (listaRef.current) {
      listaRef.current.scrollTop = 0;
    }
  }, [calendario.seleccionado]);

  const irAgenda = () => navigate("/agenda");
  const irPendientes = () =>
    navigate("/agenda", { state: { seccion: "pendientes" } });

  const tituloLista = calendario.seleccionado
    ? `${formatearFechaEncabezado(calendario.seleccionado)} (${citasSeleccionadas.length})`
    : `Citas pendientes (${pendientes.length})`;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
      {/* Cabecera: oculta desde md cuando ya cargó; visible siempre mientras carga o en error */}
      <div
        className={`flex items-center gap-2.5 border-b border-slate-100 px-4 ${
          haCargado ? "py-1.5 md:hidden" : "py-2"
        }`}
      >
        <CalendarDays className="h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
        <h2 className="shrink-0 text-base font-extrabold text-slate-800">Agenda</h2>

        {haCargado && (
          <EtiquetaAtrasados count={atrasadosCount} onClick={irPendientes} />
        )}

        <BotonVerAgenda onClick={irAgenda} className="ml-auto" />
      </div>

      {cargandoInicial && !haCargado ? (
        <p className="py-6 text-center text-sm font-semibold text-slate-500">
          Cargando agenda…
        </p>
      ) : !haCargado && errorCarga ? (
        <div
          role="alert"
          className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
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
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_292px]">
          {/* Calendario: arriba en celular, derecha desde md */}
          <div className="border-b border-slate-100 px-3 py-2 md:order-2 md:border-b-0">
            <CalendarioCitas
              compacto
              hoy={hoy}
              mesVisible={calendario.mesVisible}
              dias={calendario.dias}
              marcas={calendario.marcas}
              seleccionado={calendario.seleccionado}
              elegirDia={calendario.elegirDia}
              irMes={calendario.irMes}
              irHoy={calendario.irHoy}
              errorAtendidas={calendario.errorAtendidas}
              reintentarAtendidas={calendario.reintentarAtendidas}
            />
          </div>

          {/* Lista: debajo en celular, izquierda desde md con la misma altura que el calendario */}
          <div className="relative min-w-0 md:order-1 md:border-r md:border-slate-100">
            <div className="flex flex-col md:absolute md:inset-0">
              <div className="flex min-h-[44px] md:min-h-[42px] shrink-0 items-center gap-2 border-b border-slate-100 px-4 text-sm font-extrabold text-slate-800">
                <CalendarDays
                  className="hidden h-[18px] w-[18px] shrink-0 text-blue-600 lg:block"
                  aria-hidden="true"
                />
                <h3 className="min-w-0 truncate">{tituloLista}</h3>

                <EtiquetaAtrasados
                  count={atrasadosCount}
                  onClick={irPendientes}
                  compacto
                />

                <div className="ml-auto shrink-0">
                  {calendario.seleccionado ? (
                    <button
                      type="button"
                      onClick={calendario.verTodas}
                      className="inline-flex min-h-[36px] md:min-h-[30px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Ver todas
                    </button>
                  ) : (
                    <BotonVerAgenda onClick={irAgenda} compacto />
                  )}
                </div>
              </div>

              <div
                ref={listaRef}
                className="max-h-[200px] min-h-0 flex-1 overflow-y-auto md:max-h-none"
              >
                {calendario.seleccionado ? (
                  citasSeleccionadas.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center text-slate-500">
                      <Calendar className="h-6 w-6 text-slate-300" aria-hidden="true" />
                      <p className="mt-1.5 text-sm font-semibold text-slate-500">
                        {calendario.cargandoAtendidas
                          ? "Cargando citas…"
                          : "No hay citas este día"}
                      </p>
                    </div>
                  ) : (
                    <ul>
                      {citasSeleccionadas.map((cita) => (
                        <RenglonCitaResumen key={cita.IdAgenda} cita={cita} />
                      ))}
                    </ul>
                  )
                ) : gruposPendientes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-4 py-8 text-center text-slate-500">
                    <Calendar className="h-6 w-6 text-slate-300" aria-hidden="true" />
                    <p className="mt-1.5 text-sm font-semibold text-slate-500">
                      No hay citas pendientes
                    </p>
                  </div>
                ) : (
                  <div>
                    {gruposPendientes.map((grupo) => (
                      <div key={grupo.fecha}>
                        <div
                          className={`sticky top-0 px-4 py-0.5 text-xs font-extrabold ${
                            grupo.sinCerrar
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          {grupo.titulo}
                        </div>
                        <ul>
                          {grupo.citas.map((cita) => (
                            <RenglonCitaResumen key={cita.IdAgenda} cita={cita} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
