import { useState } from "react";
import { CalendarDays } from "lucide-react";
import TarjetaCita from "./TarjetaCita";

const PESTANAS = [
  { id: "hoy", etiqueta: "Hoy", vacio: "No hay citas para hoy" },
  { id: "manana", etiqueta: "Mañana", vacio: "No hay citas para mañana" },
  { id: "proximas", etiqueta: "Próximas", vacio: "No hay citas próximas" },
];

export default function PanelCitas({
  citasAgrupadas,
  hoy,
  ahoraMs,
  ocupadosIds,
  onYaVino,
  onWhatsApp,
  onEditar,
  onNoVino,
  onCancelar,
  onDeshacer,
}) {
  const [pestana, setPestana] = useState("hoy");

  const lista = citasAgrupadas?.[pestana] || [];
  const pestanaActual = PESTANAS.find((p) => p.id === pestana) || PESTANAS[0];

  return (
    <section
      aria-label="Citas"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="space-y-3 border-b border-slate-200 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-800">Citas</h2>
        </div>

        <div
          role="tablist"
          aria-label="Filtro de citas"
          className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
        >
          {PESTANAS.map((tab) => {
            const activa = tab.id === pestana;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => setPestana(tab.id)}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-bold transition-colors cursor-pointer ${
                  activa
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.etiqueta}
              </button>
            );
          })}
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
          <CalendarDays className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-500">{pestanaActual.vacio}</p>
        </div>
      ) : (
        <div>
          {lista.map((cita) => (
            <TarjetaCita
              key={cita.IdAgenda}
              cita={cita}
              hoy={hoy}
              ahoraMs={ahoraMs}
              mostrarDia={pestana === "proximas"}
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
      )}
    </section>
  );
}
