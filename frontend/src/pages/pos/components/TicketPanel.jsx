import TicketCabecera from "./TicketCabecera";
import TicketLinea from "./TicketLinea";
import TicketTotales from "./TicketTotales";
import MetodoPagoSelector from "./MetodoPagoSelector";
import FastTender from "./FastTender";
import DetallesExtraTicket from "./DetallesExtraTicket";
import BotonCobrar from "./BotonCobrar";

export default function TicketPanel({
  mobileView,
  lines,
  clear,
  editingPriceKey,
  editingPriceVal,
  handleInlinePriceChange,
  handleSaveInlinePrice,
  setEditingPriceKey,
  setEditingPriceVal,
  handleRemoveLine,
  setLineNote,
  handleOpenVincularRefaccion,
  dec,
  inc,
  remove,
  setQty,
  subtotalEditado,
  setSubtotalEditado,
  totals,
  subtotalEfectivo,
  subtotalCalculado,
  motivoAjuste,
  setMotivoAjuste,
  requiereFactura,
  montoIva,
  totalPagar,
  setRequiereFactura,
  setMetodoPago,
  metodoPago,
  cambio,
  setMontoRecibido,
  suggestedBills,
  montoRecibido,
  setShowExtraDetails,
  showExtraDetails,
  nombreCliente,
  setNombreCliente,
  notas,
  setNotas,
  chargeError,
  handleCobrar,
  isCharging,
}) {
  return (
    <section className={`${mobileView === "ticket" ? "flex" : "hidden"} lg:flex flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs`}>
      {/* A. CABECERA DEL TICKET */}
      <TicketCabecera
        lines={lines}
        clear={clear}
      />

      {/* B. LISTA DE PRODUCTOS EN EL TICKET */}
      {lines.length === 0 ? (
        <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
          <svg className="h-10 w-10 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
            <path d="M16 8h-8" />
            <path d="M16 12h-8" />
            <path d="M14 16h-6" />
          </svg>
          <p className="mt-2 text-xs font-semibold">El ticket está vacío.</p>
          <p className="text-[11px] text-slate-400">Toca cualquier producto o servicio para añadirlo.</p>
        </div>
      ) : (
        <div className="flex max-h-[360px] flex-col gap-2.5 overflow-y-auto pr-1">
          {lines.filter((l) => !l.refaccionDeKey).map((line) => {
        return (
          <TicketLinea
            key={line.key}
            editingPriceKey={editingPriceKey}
            line={line}
            lines={lines}
            editingPriceVal={editingPriceVal}
            handleInlinePriceChange={handleInlinePriceChange}
            handleSaveInlinePrice={handleSaveInlinePrice}
            setEditingPriceKey={setEditingPriceKey}
            setEditingPriceVal={setEditingPriceVal}
            handleRemoveLine={handleRemoveLine}
            setLineNote={setLineNote}
            handleOpenVincularRefaccion={handleOpenVincularRefaccion}
            dec={dec}
            inc={inc}
            remove={remove}
            setQty={setQty}
          />
        );
      })}
    </div>
  )}

  {/* C. TOTALES DEL TICKET */}
      <TicketTotales
        subtotalEditado={subtotalEditado}
        setSubtotalEditado={setSubtotalEditado}
        totals={totals}
        subtotalEfectivo={subtotalEfectivo}
        subtotalCalculado={subtotalCalculado}
        motivoAjuste={motivoAjuste}
        setMotivoAjuste={setMotivoAjuste}
        requiereFactura={requiereFactura}
        montoIva={montoIva}
        totalPagar={totalPagar}
        setRequiereFactura={setRequiereFactura}
      />

      {/* D. SELECCIÓN DE MÉTODO DE PAGO */}
      <MetodoPagoSelector
        setMetodoPago={setMetodoPago}
        metodoPago={metodoPago}
      />

      {/* E. FAST-TENDER (SI ES EFECTIVO: SUGERENCIAS DE BILLETES Y CÁLCULO DE CAMBIO) */}
      {metodoPago === "Efectivo" && totalPagar > 0 && (
        <FastTender
          cambio={cambio}
          setMontoRecibido={setMontoRecibido}
          totalPagar={totalPagar}
          suggestedBills={suggestedBills}
          montoRecibido={montoRecibido}
        />
      )}

      {/* F. DETALLES ADICIONALES (COLAPSABLE: CLIENTE, NOTAS) */}
      <DetallesExtraTicket
        setShowExtraDetails={setShowExtraDetails}
        showExtraDetails={showExtraDetails}
        nombreCliente={nombreCliente}
        setNombreCliente={setNombreCliente}
        notas={notas}
        setNotas={setNotas}
      />

      {/* MENSAJE DE ERROR DE COBRO */}
      {chargeError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
          {chargeError}
        </div>
      )}

      {/* G. BOTÓN GIGANTE DE COBRO */}
      <BotonCobrar
        handleCobrar={handleCobrar}
        isCharging={isCharging}
        lines={lines}
        totalPagar={totalPagar}
      />
    </section>
  );
}
