import { formatMoney } from "../../../utils/formato";
import { fmtDate, fmtHorarioTurno } from "../utils/formatos";
import TarjetaCorte, {
  BotonesCorte,
  ContadoYDiferenciaCorte,
  EstadoCorteBadge,
  MovimientoEfectivoCorte,
  ResponsablesCorte,
} from "./TarjetaCorte";

export default function TablaCortes({
  cortesFiltrados,
  setCorteModal,
  setSelectedDate,
  setActiveTab,
}) {
  const handleVerFicha = (corte) => {
    setCorteModal(corte);
  };

  const handleVerDia = (corte) => {
    if (corte?.fecha_apertura) {
      setSelectedDate(corte.fecha_apertura);
      setActiveTab("MOVIMIENTOS");
    }
  };

  return (
    <div>
      {cortesFiltrados.length === 0 ? (
        <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
          </div>
          <p className="mt-2 text-xs font-semibold">
            No se encontraron cortes de caja registrados con ese criterio.
          </p>
        </div>
      ) : (
        <>
          {/* Tarjetas por debajo de xl (1 columna; 2 columnas desde md) */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {cortesFiltrados.map((corte) => (
              <TarjetaCorte
                key={`corte-card-${corte.id_caja}`}
                corte={corte}
                onVerFicha={handleVerFicha}
                onVerDia={handleVerDia}
              />
            ))}
          </div>

          {/* Tabla desde xl (1280 px) con 6 columnas */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 xl:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3">Corte</th>
                  <th className="px-3 py-3">Movimiento de efectivo</th>
                  <th className="px-3 py-3">Esperado</th>
                  <th className="px-3 py-3">Contado y diferencia</th>
                  <th className="max-w-[150px] px-3 py-3">Responsables</th>
                  <th className="px-3 py-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {cortesFiltrados.map((corte) => {
                  const horarioCorte = fmtHorarioTurno(corte);

                  return (
                    <tr
                      key={`corte-row-${corte.id_caja}`}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-3 py-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="whitespace-nowrap text-sm font-black text-slate-900">
                            #{corte.id_caja}
                          </span>
                          <EstadoCorteBadge estado={corte.estado} />
                        </div>
                        <strong className="mt-1 block whitespace-nowrap text-xs font-bold text-slate-800">
                          {fmtDate(corte.fecha_apertura)}
                        </strong>
                        <span className="mt-0.5 block text-[12px] font-medium leading-snug text-slate-500">
                          {horarioCorte.display}
                        </span>
                      </td>

                      <td className="px-3 py-3 align-top">
                        <MovimientoEfectivoCorte corte={corte} />
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 align-top text-sm font-black tabular-nums text-slate-900">
                        {formatMoney(corte.monto_actual)}
                      </td>

                      <td className="px-3 py-3 align-top">
                        <ContadoYDiferenciaCorte
                          corte={corte}
                          isAutoClose={horarioCorte.isAutoClose}
                        />
                      </td>

                      <td className="max-w-[150px] px-3 py-3 align-top">
                        <ResponsablesCorte
                          corte={corte}
                          isAutoClose={horarioCorte.isAutoClose}
                          enTabla
                        />
                      </td>

                      <td className="px-3 py-3 align-top text-center">
                        <BotonesCorte
                          corte={corte}
                          onVerFicha={handleVerFicha}
                          onVerDia={handleVerDia}
                          disposicion="apilados"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
