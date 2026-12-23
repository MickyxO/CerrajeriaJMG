import { useCallback, useEffect, useRef } from "react";
import { formatMoney } from "../../../utils/formato";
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
  subtotalCalculado,
  descuento,
  montoDescuento,
  aplicarDescuento,
  quitarDescuento,
  requiereFactura,
  montoIva,
  totalPagar,
  setRequiereFactura,
  setMetodoPago,
  metodoPago,
  cambio,
  faltante,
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
  const zonaCentralRef = useRef(null);
  const lineRefs = useRef(new Map());
  const prevQtyByKeyRef = useRef(null);
  const ignorarScrollKeyRef = useRef(null);

  // Al editar cantidad manualmente en el campo numérico no debe desplazarse la lista
  const handleSetQtySinScroll = useCallback(
    (key, cantidad) => {
      ignorarScrollKeyRef.current = key;
      setQty(key, cantidad);
    },
    [setQty]
  );

  // Al agregar un producto o aumentar la cantidad de uno ya existente, desplazar hasta ese renglón
  useEffect(() => {
    const currQtyByKey = new Map();
    for (const l of lines) {
      currQtyByKey.set(l.key, l.cantidad);
    }

    const prev = prevQtyByKeyRef.current;
    prevQtyByKeyRef.current = currQtyByKey;

    if (prev === null) {
      ignorarScrollKeyRef.current = null;
      return;
    }

    const ignorarKey = ignorarScrollKeyRef.current;
    ignorarScrollKeyRef.current = null;
    const escribiendoCantidad = document.activeElement?.dataset?.posQtyInput === "true";

    let targetKey = null;

    // Prioridad 1: producto recién agregado
    for (const l of lines) {
      if (!prev.has(l.key)) {
        targetKey = l.refaccionDeKey || l.key;
      }
    }

    // Prioridad 2: producto existente cuya cantidad aumentó (excepto escritura manual en input de cantidad)
    if (!targetKey && !escribiendoCantidad) {
      for (const l of lines) {
        const anterior = prev.get(l.key);
        if (anterior !== undefined && l.cantidad > anterior && l.key !== ignorarKey) {
          targetKey = l.refaccionDeKey || l.key;
        }
      }
    }

    if (!targetKey) return;

    const contenedor = zonaCentralRef.current;
    const el = lineRefs.current.get(targetKey);
    if (!el || !contenedor || contenedor.scrollHeight <= contenedor.clientHeight) return;

    const contRect = contenedor.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (elRect.top < contRect.top) {
      contenedor.scrollBy({ top: elRect.top - contRect.top - 8, behavior: "smooth" });
    } else if (elRect.bottom > contRect.bottom) {
      contenedor.scrollBy({ top: elRect.bottom - contRect.bottom + 8, behavior: "smooth" });
    }
  }, [lines]);

  return (
    <section
      className={`${
        mobileView === "ticket" ? "flex" : "hidden"
      } lg:flex lg:sticky lg:top-[80px] lg:self-start lg:max-h-[calc(100dvh-172px)] min-w-0 flex-col gap-2 rounded-3xl border border-slate-200/90 bg-white p-3 lg:overflow-hidden shadow-xs`}
    >
      {/* A. CABECERA DEL TICKET */}
      <div className="shrink-0">
        <TicketCabecera
          lines={lines}
          clear={clear}
        />
      </div>

      {/* B. ZONA CENTRAL FLEXIBLE (SCROLL PROPIO EN ESCRITORIO) */}
      <div
        ref={zonaCentralRef}
        className="flex flex-col gap-2.5 lg:min-h-0 lg:flex-auto lg:overflow-y-auto lg:pr-1"
      >
        {/* LISTA DE PRODUCTOS EN EL TICKET */}
        {lines.length === 0 ? (
          <div className="flex h-32 lg:h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
            <svg className="h-9 w-9 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M16 8h-8" />
              <path d="M16 12h-8" />
              <path d="M14 16h-6" />
            </svg>
            <p className="mt-1.5 text-xs font-semibold">El ticket está vacío.</p>
            <p className="text-[12px] text-slate-400">Toca cualquier producto o servicio para añadirlo.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {lines.filter((l) => !l.refaccionDeKey).map((line) => (
              <TicketLinea
                key={line.key}
                rowRef={(el) => {
                  if (el) {
                    lineRefs.current.set(line.key, el);
                  } else {
                    lineRefs.current.delete(line.key);
                  }
                }}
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
                setQty={handleSetQtySinScroll}
              />
            ))}
          </div>
        )}

        {/* SUMA, DESCUENTO E IVA/FACTURA */}
        <TicketTotales
          subtotalCalculado={subtotalCalculado}
          descuento={descuento}
          montoDescuento={montoDescuento}
          aplicarDescuento={aplicarDescuento}
          quitarDescuento={quitarDescuento}
          requiereFactura={requiereFactura}
          montoIva={montoIva}
          setRequiereFactura={setRequiereFactura}
        />

        {/* DETALLES ADICIONALES (COLAPSABLE: CLIENTE, NOTAS) */}
        <DetallesExtraTicket
          setShowExtraDetails={setShowExtraDetails}
          showExtraDetails={showExtraDetails}
          nombreCliente={nombreCliente}
          setNombreCliente={setNombreCliente}
          notas={notas}
          setNotas={setNotas}
        />
      </div>

      {/* C. PIE SIEMPRE VISIBLE: TOTAL, MÉTODO DE PAGO, EFECTIVO, ERROR Y COBRAR */}
      <div className="shrink-0 flex flex-col gap-1.5 border-t border-slate-200 pt-2">
        {/* Total a pagar (una sola vez en escritorio; en móvil se muestra en BarraCobroMovil) */}
        <div className="hidden lg:flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Total a pagar
          </span>
          <span className="text-xl font-black tabular-nums leading-none text-blue-700">
            {formatMoney(totalPagar)}
          </span>
        </div>

        {/* Selección de método de pago */}
        <MetodoPagoSelector
          setMetodoPago={setMetodoPago}
          metodoPago={metodoPago}
        />

        {/* Efectivo recibido y billetes sugeridos */}
        {metodoPago === "Efectivo" && totalPagar > 0 && (
          <FastTender
            cambio={cambio}
            faltante={faltante}
            setMontoRecibido={setMontoRecibido}
            totalPagar={totalPagar}
            suggestedBills={suggestedBills}
            montoRecibido={montoRecibido}
          />
        )}

        {/* Mensaje de error de cobro */}
        {chargeError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700">
            {chargeError}
          </div>
        )}

        {/* Botón de cobro en escritorio (en móvil vive en BarraCobroMovil) */}
        <div className="hidden lg:block">
          <BotonCobrar
            handleCobrar={handleCobrar}
            isCharging={isCharging}
            lines={lines}
            totalPagar={totalPagar}
            faltante={faltante}
          />
        </div>
      </div>
    </section>
  );
}
