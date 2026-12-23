import { useNavigate } from "react-router-dom";
import { formatMoney, formatFechaHoraMedia } from "../../../utils/formato";
import { tipoMovimientoCaja } from "../../../utils/movimientosCaja";

export default function ListaMovimientos({
  movimientosFiltrados,
  canMutate,
  isAccionando,
  abrirAnularVenta,
  abrirEditarGasto,
  abrirAnularGasto,
}) {
  const navigate = useNavigate();

  return (
    <div>
      {movimientosFiltrados.length === 0 ? (
        <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 7h8M8 11h8M8 15h5" />
            </svg>
          </div>
          <p className="mt-2 text-xs font-semibold">No hay movimientos para este filtro.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {movimientosFiltrados.map((m) => {
            const info = tipoMovimientoCaja(m);
            const isVenta = info.clave === "VENTA";
            const isDevolucionVenta = info.clave === "DEV_VENTA";
            const isPrestamoEntrada = info.clave === "PRESTAMO_CAMBIO";
            const isDevolucionCambio = info.clave === "DEV_CAMBIO";
            const isAnulado = info.esAnulado;

            return (
              <div
                key={`${m?.tipo}-${m?.id}-${m?.fechaHora}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 transition-all hover:bg-slate-50 hover:border-slate-200"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black ${info.badgeClass}`}
                  >
                    <span>{info.icono}</span>
                    <span>{info.etiqueta}</span>
                  </span>

                  <div className="flex flex-col">
                    <strong className="text-xs font-bold text-slate-800">
                      {m?.concepto || info.conceptoPorDefecto}
                    </strong>
                    <span className="text-[12px] text-slate-400">
                      {formatFechaHoraMedia(m?.fechaHora)} · {m?.metodoPago || "Efectivo"} · Cajero: {m?.usuario || "Turno"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className={`text-sm font-black ${info.montoClass}`}>
                      {info.signo}{formatMoney(m?.monto)}
                    </div>
                    {isAnulado && (
                      <span className="text-[11px] font-bold text-rose-600 uppercase">Anulado</span>
                    )}
                  </div>

                  {/* BOTONES DE ACCIÓN */}
                  <div className="flex items-center gap-1">
                    {isVenta ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate(`/ventas/${m?.id}`)}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirAnularVenta(m?.id)}
                          disabled={!canMutate || isAnulado || isAccionando}
                          className="rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          title="Anular venta y reintegrar stock"
                        >
                          Anular
                        </button>
                      </>
                    ) : isDevolucionVenta ? (
                      <span className="text-[12px] text-slate-400 italic px-1">
                        No es gasto
                      </span>
                    ) : isPrestamoEntrada ? (
                      <span className="text-[12px] text-slate-400 italic px-1">
                        Sin impacto en ventas
                      </span>
                    ) : (
                      <>
                        {!isDevolucionCambio && (
                          <button
                            type="button"
                            onClick={() => abrirEditarGasto(m)}
                            disabled={!canMutate || isAnulado || isAccionando}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            Editar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => abrirAnularGasto(m)}
                          disabled={!canMutate || isAnulado || isAccionando}
                          className="rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        >
                          Anular
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
