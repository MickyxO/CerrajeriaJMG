import { CheckCircle2 } from "lucide-react";
import TarjetaPendiente from "./TarjetaPendiente";

export default function PanelPendientes({
  pendientesAgrupados,
  hoy,
  ocupadosIds,
  onPonerPrecio,
  onWhatsApp,
  onCerrarHecho,
  onEditar,
  onCancelar,
}) {
  const { atrasados = [], paraHoy = [], despues = [] } = pendientesAgrupados || {};

  const grupos = [
    {
      id: "atrasados",
      titulo: `Atrasados (${atrasados.length})`,
      claseEncabezado: "bg-rose-50 text-rose-700 border-b border-rose-100",
      items: atrasados,
    },
    {
      id: "paraHoy",
      titulo: `Para hoy (${paraHoy.length})`,
      claseEncabezado: "bg-slate-50 text-slate-600 border-b border-slate-200",
      items: paraHoy,
    },
    {
      id: "despues",
      titulo: `Después (${despues.length})`,
      claseEncabezado: "bg-slate-50 text-slate-600 border-b border-slate-200",
      items: despues,
    },
  ].filter((g) => g.items.length > 0);

  return (
    <section
      aria-label="Pendientes con clientes"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 px-4 py-4">
        <h2 className="text-base font-extrabold text-slate-800">
          Pendientes con clientes
        </h2>
      </div>

      {grupos.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
          <CheckCircle2 className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-500">
            No le debes aviso a nadie
          </p>
        </div>
      ) : (
        <div>
          {grupos.map((grupo, idx) => (
            <div
              key={grupo.id}
              className={idx > 0 ? "border-t border-slate-200" : ""}
            >
              <div className={`px-4 py-2 text-xs font-extrabold ${grupo.claseEncabezado}`}>
                {grupo.titulo}
              </div>
              <div>
                {grupo.items.map((registro) => (
                  <TarjetaPendiente
                    key={registro.IdAgenda}
                    registro={registro}
                    hoy={hoy}
                    ocupado={ocupadosIds.has(registro.IdAgenda)}
                    onPonerPrecio={onPonerPrecio}
                    onWhatsApp={onWhatsApp}
                    onCerrarHecho={onCerrarHecho}
                    onEditar={onEditar}
                    onCancelar={onCancelar}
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
