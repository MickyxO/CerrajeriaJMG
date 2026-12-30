import { useMemo } from "react";
import { CalendarDays } from "lucide-react";
import { CLASE_BOTON_CALENDARIO } from "../../../components/agenda/CalendarioCitas";
import {
  agruparCitasPorDia,
  citasDelDia,
  citasPendientes,
  formatearFechaEncabezado,
} from "../utils/agenda";
import TarjetaCita from "./TarjetaCita";

export default function PanelCitas({
  citas,
  seleccionado,
  hoy,
  ahoraMs,
  cargandoAtendidas,
  ocupadosIds,
  onVerTodas,
  onYaVino,
  onWhatsApp,
  onEditar,
  onNoVino,
  onCancelar,
  onDeshacer,
}) {
  const pendientes = useMemo(() => citasPendientes(citas), [citas]);
  const gruposPendientes = useMemo(
    () => agruparCitasPorDia(pendientes, hoy),
    [pendientes, hoy]
  );
  const citasSeleccionadas = useMemo(
    () => citasDelDia(citas, seleccionado),
    [citas, seleccionado]
  );

  const titulo = seleccionado
    ? `${formatearFechaEncabezado(seleccionado)} (${citasSeleccionadas.length})`
    : `Citas pendientes (${pendientes.length})`;

  return (
    <section
      aria-label="Citas"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="flex min-h-[52px] items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h2 className="min-w-0 truncate text-base font-extrabold text-slate-800">
          {titulo}
        </h2>
        {seleccionado && (
          <button
            type="button"
            onClick={onVerTodas}
            className={`${CLASE_BOTON_CALENDARIO} shrink-0`}
          >
            Ver todas
          </button>
        )}
      </div>

      {seleccionado ? (
        citasSeleccionadas.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
            <CalendarDays className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-500">
              {cargandoAtendidas ? "Cargando citas…" : "No hay citas este día"}
            </p>
          </div>
        ) : (
          <div>
            {citasSeleccionadas.map((cita) => (
              <TarjetaCita
                key={cita.IdAgenda}
                cita={cita}
                hoy={hoy}
                ahoraMs={ahoraMs}
                mostrarSinCerrar
                ocupado={ocupadosIds.has(cita.IdAgenda)}
                onYaVino={onYaVino}
                onWhatsApp={onWhatsApp}
                onEditar={onEditar}
                onNoVino={onNoVino}
                onCancelar={onCancelar}
                onDeshacer={onDeshacer}
              />
            ))}
          </div>
        )
      ) : gruposPendientes.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
          <CalendarDays className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-500">
            No hay citas pendientes
          </p>
        </div>
      ) : (
        <div>
          {gruposPendientes.map((grupo) => (
            <div key={grupo.fecha}>
              <div
                className={`border-b border-slate-100 px-4 py-1.5 text-xs font-extrabold ${
                  grupo.sinCerrar
                    ? "bg-rose-50 text-rose-700"
                    : "bg-slate-50 text-slate-600"
                }`}
              >
                {grupo.titulo}
              </div>
              <div>
                {grupo.citas.map((cita) => (
                  <TarjetaCita
                    key={cita.IdAgenda}
                    cita={cita}
                    hoy={hoy}
                    ahoraMs={ahoraMs}
                    mostrarSinCerrar={!grupo.sinCerrar}
                    ocupado={ocupadosIds.has(cita.IdAgenda)}
                    onYaVino={onYaVino}
                    onWhatsApp={onWhatsApp}
                    onEditar={onEditar}
                    onNoVino={onNoVino}
                    onCancelar={onCancelar}
                    onDeshacer={onDeshacer}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
