import { formatFechaHoraDetallada, formatMoney } from "../../../utils/formato";

export default function TicketComprobante({
  ticketDetalle,
  selectedTicketId,
  detalleLineas,
  ticketEsAnulado,
  ticketAnulacionFecha,
  ticketAnulacionMotivo,
}) {
  return (
            <div className="p-5 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-4 font-mono text-xs text-slate-700">
              <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
                <div className="font-black text-base text-slate-900 font-sans">CERRAJERÍA JMG</div>
                <div className="text-slate-500">Comprobante de Venta</div>
                <div className="text-slate-400 font-sans">Folio: #{selectedTicketId}</div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Fecha:</span>
                  <span className="font-bold">{formatFechaHoraDetallada(ticketDetalle.FechaVenta ?? ticketDetalle.fecha_venta)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cliente:</span>
                  <span className="font-bold">{ticketDetalle.NombreCliente ?? ticketDetalle.nombre_cliente ?? "Mostrador"}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-slate-500">Método de pago:</span>
                  <span className="font-bold">{ticketDetalle.MetodoPago ?? ticketDetalle.metodo_pago ?? "Efectivo"}</span>
                </div>
              </div>

              {/* Desglose de Líneas de Producto */}
              <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                <div className="font-bold text-slate-900 flex justify-between uppercase">
                  <span>Cant · Descripción</span>
                  <span>Total</span>
                </div>
                {detalleLineas.map((l, i) => (
                  <div key={i} className="flex justify-between items-start gap-2">
                    <span className="truncate">
                      {l.cantidad}x {l.nombre_producto || "Producto"}
                      <span className="text-[10px] text-slate-400 block font-sans">
                        a {formatMoney(l.precio_unitario)} c/u
                      </span>
                    </span>
                    <span className="font-bold shrink-0">{formatMoney(l.subtotal)}</span>
                  </div>
                ))}
              </div>

              {/* Totales */}
              <div className="space-y-1 pt-1">
                {Number(ticketDetalle.Ajuste) !== 0 && !Number.isNaN(Number(ticketDetalle.Ajuste)) ? (
                  <>
                    <div className="flex justify-between">
                      <span>Subtotal de líneas:</span>
                      <span>{formatMoney(Number(ticketDetalle.Subtotal ?? 0) - Number(ticketDetalle.Ajuste))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ajuste{ticketDetalle.MotivoAjuste ? ` (${ticketDetalle.MotivoAjuste})` : ""}:</span>
                      <span>{Number(ticketDetalle.Ajuste) > 0 ? "+" : "-"}{formatMoney(Math.abs(Number(ticketDetalle.Ajuste)))}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatMoney(ticketDetalle.Subtotal ?? ticketDetalle.subtotal ?? 0)}</span>
                  </div>
                )}
                {Number(ticketDetalle.MontoIva ?? ticketDetalle.monto_iva ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span>IVA:</span>
                    <span>{formatMoney(ticketDetalle.MontoIva ?? ticketDetalle.monto_iva)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-slate-900 border-t border-slate-300 pt-2 font-sans">
                  <span>TOTAL:</span>
                  <span>{formatMoney(ticketDetalle.Total ?? ticketDetalle.total ?? 0)}</span>
                </div>
              </div>

              {/* Notas o Motivo de Anulación */}
              {(ticketDetalle.Notas || ticketDetalle.notas) && (
                <div className="pt-2 border-t border-dashed border-slate-300 text-[11px] text-slate-500 font-sans">
                  <span className="font-bold text-slate-700">Notas: </span>
                  {ticketDetalle.Notas ?? ticketDetalle.notas}
                </div>
              )}

              {ticketEsAnulado && (
                <div className="flex items-center justify-center gap-2 p-2.5 bg-rose-100 text-rose-800 font-black rounded-xl border border-rose-200 font-sans">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                  <span>ESTE TICKET HA SIDO ANULADO</span>
                </div>
              )}
              {ticketEsAnulado && (ticketAnulacionFecha || ticketAnulacionMotivo) && (
                <div className="p-2.5 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-[11px] font-sans space-y-0.5">
                  {ticketAnulacionFecha && (
                    <div><span className="font-bold">Anulada el:</span> {ticketAnulacionFecha}</div>
                  )}
                  {ticketAnulacionMotivo && (
                    <div><span className="font-bold">Motivo:</span> {ticketAnulacionMotivo}</div>
                  )}
                </div>
              )}
            </div>
  );
}
