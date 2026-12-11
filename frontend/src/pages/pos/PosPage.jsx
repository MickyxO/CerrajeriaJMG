import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import EncabezadoPos from "./components/EncabezadoPos";
import TabsMovil from "./components/TabsMovil";
import CatalogoPanel from "./components/CatalogoPanel";
import TicketPanel from "./components/TicketPanel";
import ModalVentaExitosa from "./components/ModalVentaExitosa";
import TicketTermico from "../../components/ticket/TicketTermico";
import { successModalATicketProps } from "./utils/ticket";
import ModalGasto from "./components/ModalGasto";
import ModalPrestamo from "./components/ModalPrestamo";
import ModalDesperdicio from "./components/ModalDesperdicio";
import ModalVincularRefaccion from "./components/ModalVincularRefaccion";
import LightboxImagen from "./components/LightboxImagen";
import { usePosCatalogo } from "./hooks/usePosCatalogo";
import { useAtajosResidenciales } from "./hooks/useAtajosResidenciales";
import { useNavegacionCatalogo } from "./hooks/useNavegacionCatalogo";
import { usePosCobro } from "./hooks/usePosCobro";
import { useAgregarAlTicket } from "./hooks/useAgregarAlTicket";
import { useVincularRefaccion } from "./hooks/useVincularRefaccion";
import { useDesperdicio } from "./hooks/useDesperdicio";
import { useGastoRapido } from "./hooks/useGastoRapido";
import { usePrestamoCambio } from "./hooks/usePrestamoCambio";
import { useImpresionTicket } from "../../components/ticket/useImpresionTicket";
import { useVistaPreviaImagen } from "./hooks/useVistaPreviaImagen";

export default function PosPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lines, totals, addItem, setQty, setPrice, setLineNote, inc, dec, remove, clear } = useCart();

  const [addedFeedback, setAddedFeedback] = useState(null);

  // Vista mobile: 'catalogo' | 'ticket'  (en xl siempre se muestran ambas columnas)
  const [mobileView, setMobileView] = useState("catalogo");

  const { catalogo, setCatalogo, isLoadingCatalog, catalogError, reloadCatalog } = usePosCatalogo();

  const {
    activeFastKeySubmenu,
    setActiveFastKeySubmenu,
    activeKeyConfig,
    modelsForActiveSubmenu,
    handleFastKeyClick,
    handleSelectSubmenuModel,
  } = useAtajosResidenciales({ catalogo, addItem, setAddedFeedback });
  const {
    macroTab,
    subCategoriaId,
    setSubCategoriaId,
    autoBrandFilter,
    setAutoBrandFilter,
    autoButtonsFilter,
    setAutoButtonsFilter,
    autoMechanismFilter,
    setAutoMechanismFilter,
    autoOnlyInStock,
    setAutoOnlyInStock,
    autoModelSearch,
    setAutoModelSearch,
    searchQuery,
    setSearchQuery,
    searchByCoordinateOnly,
    setSearchByCoordinateOnly,
    searchInputRef,
    resetAutoFilters,
    handleMacroTabChange,
    handleSelectSubcategoria,
    categoriasPorMacro,
    articulosEnMacroActiva,
    articulosSubcategoriaAutomotriz,
    autoFilterOptions,
    articulosParaMostrar,
    subCategoriaActivaNombre,
  } = useNavegacionCatalogo({ setActiveFastKeySubmenu, catalogo });
  const {
    editingPriceKey,
    setEditingPriceKey,
    editingPriceVal,
    setEditingPriceVal,
    subtotalEditado,
    setSubtotalEditado,
    motivoAjuste,
    setMotivoAjuste,
    metodoPago,
    setMetodoPago,
    montoRecibido,
    setMontoRecibido,
    nombreCliente,
    setNombreCliente,
    notas,
    setNotas,
    requiereFactura,
    setRequiereFactura,
    showExtraDetails,
    setShowExtraDetails,
    isCharging,
    chargeError,
    setChargeError,
    successModal,
    setSuccessModal,
    handleInlinePriceChange,
    handleSaveInlinePrice,
    subtotalCalculado,
    subtotalEfectivo,
    montoIva,
    totalPagar,
    suggestedBills,
    cambio,
    handleCobrar,
  } = usePosCobro({ lines, setPrice, totals, user, setCatalogo, reloadCatalog, clear });
  const { handleAddQuickService, handleAddItemWithLinkedPart } = useAgregarAlTicket({ catalogo, setChargeError, addItem, setEditingPriceKey, setEditingPriceVal, setAddedFeedback });
  const {
    vincularModal,
    setVincularModal,
    handleOpenVincularRefaccion,
    handleSelectRefaccionToLink,
    busqueda,
    cerrarVincularModal,
  } = useVincularRefaccion({ addItem, setAddedFeedback, catalogo });
  const {
    showDesperdicioModal,
    setShowDesperdicioModal,
    desperdicioSearch,
    setDesperdicioSearch,
    desperdicioItem,
    setDesperdicioItem,
    desperdicioCantidad,
    setDesperdicioCantidad,
    desperdicioMotivo,
    setDesperdicioMotivo,
    desperdicioOtroMotivo,
    setDesperdicioOtroMotivo,
    isSavingDesperdicio,
    desperdicioError,
    setDesperdicioError,
    articulosParaDesperdicio,
    handleSaveDesperdicio,
  } = useDesperdicio({ catalogo, user, setCatalogo, reloadCatalog, setAddedFeedback });
  const {
    showGastoModal,
    setShowGastoModal,
    gastoMonto,
    setGastoMonto,
    gastoConcepto,
    setGastoConcepto,
    gastoMetodo,
    setGastoMetodo,
    isSavingGasto,
    gastoError,
    handleSaveGasto,
  } = useGastoRapido({ user });
  const {
    showPrestamoModal,
    setShowPrestamoModal,
    prestamoTipo,
    setPrestamoTipo,
    prestamoMonto,
    setPrestamoMonto,
    prestamoTrabajador,
    setPrestamoTrabajador,
    prestamoNota,
    setPrestamoNota,
    isSavingPrestamo,
    prestamoError,
    setPrestamoError,
    handleGuardarPrestamo,
  } = usePrestamoCambio({ user, setAddedFeedback });
  const { handlePrintTicket } = useImpresionTicket({ atajoP: Boolean(successModal) });
  const { previewImage, setPreviewImage } = useVistaPreviaImagen();

  // Remover línea del carrito y cualquier refacción vinculada a ella
  const handleRemoveLine = (key) => {
    remove(key);
    // Eliminar también cualquier refacción vinculada a este servicio
    const linked = lines.filter((l) => l.refaccionDeKey === key);
    linked.forEach((l) => remove(l.key));
  };

  return (
    <div className="posFastContainer flex flex-col gap-3 pb-8 w-full max-w-full overflow-x-hidden">
      {/* 1. BARRA SUPERIOR: BRANDING, VENDEDOR Y ACCIONES RÁPIDAS */}
      <EncabezadoPos
        user={user}
        setShowDesperdicioModal={setShowDesperdicioModal}
        setDesperdicioError={setDesperdicioError}
        setPrestamoTipo={setPrestamoTipo}
        setPrestamoMonto={setPrestamoMonto}
        setPrestamoTrabajador={setPrestamoTrabajador}
        setPrestamoNota={setPrestamoNota}
        setPrestamoError={setPrestamoError}
        setShowPrestamoModal={setShowPrestamoModal}
        setShowGastoModal={setShowGastoModal}
        navigate={navigate}
      />

      {/* ══ TAB SWITCHER MOBILE: Catálogo ↔ Ticket (solo < xl) ══ */}
      <TabsMovil
        setMobileView={setMobileView}
        mobileView={mobileView}
        lines={lines}
      />

      {/* 2. ÁREA PRINCIPAL: DIVIDIDA EN CATÁLOGO TÁCTIL (IZQUIERDA) Y TICKET/COBRO (DERECHA) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr] w-full min-w-0 max-w-full">
        <CatalogoPanel
          mobileView={mobileView}
          handleMacroTabChange={handleMacroTabChange}
          macroTab={macroTab}
          searchInputRef={searchInputRef}
          searchByCoordinateOnly={searchByCoordinateOnly}
          subCategoriaId={subCategoriaId}
          subCategoriaActivaNombre={subCategoriaActivaNombre}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          setActiveFastKeySubmenu={setActiveFastKeySubmenu}
          setSearchByCoordinateOnly={setSearchByCoordinateOnly}
          isLoadingCatalog={isLoadingCatalog}
          catalogError={catalogError}
          setSubCategoriaId={setSubCategoriaId}
          resetAutoFilters={resetAutoFilters}
          articulosParaMostrar={articulosParaMostrar}
          autoBrandFilter={autoBrandFilter}
          setAutoBrandFilter={setAutoBrandFilter}
          articulosSubcategoriaAutomotriz={articulosSubcategoriaAutomotriz}
          autoFilterOptions={autoFilterOptions}
          setAutoButtonsFilter={setAutoButtonsFilter}
          autoButtonsFilter={autoButtonsFilter}
          setAutoMechanismFilter={setAutoMechanismFilter}
          autoMechanismFilter={autoMechanismFilter}
          setAutoOnlyInStock={setAutoOnlyInStock}
          autoOnlyInStock={autoOnlyInStock}
          autoModelSearch={autoModelSearch}
          setAutoModelSearch={setAutoModelSearch}
          handleAddItemWithLinkedPart={handleAddItemWithLinkedPart}
          setPreviewImage={setPreviewImage}
          categoriasPorMacro={categoriasPorMacro}
          articulosEnMacroActiva={articulosEnMacroActiva}
          activeFastKeySubmenu={activeFastKeySubmenu}
          handleFastKeyClick={handleFastKeyClick}
          activeKeyConfig={activeKeyConfig}
          modelsForActiveSubmenu={modelsForActiveSubmenu}
          addedFeedback={addedFeedback}
          handleSelectSubmenuModel={handleSelectSubmenuModel}
          catalogo={catalogo}
          addItem={addItem}
          setAddedFeedback={setAddedFeedback}
          handleSelectSubcategoria={handleSelectSubcategoria}
          handleAddQuickService={handleAddQuickService}
        />

        <TicketPanel
          mobileView={mobileView}
          lines={lines}
          clear={clear}
          editingPriceKey={editingPriceKey}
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
          setMetodoPago={setMetodoPago}
          metodoPago={metodoPago}
          cambio={cambio}
          setMontoRecibido={setMontoRecibido}
          suggestedBills={suggestedBills}
          montoRecibido={montoRecibido}
          setShowExtraDetails={setShowExtraDetails}
          showExtraDetails={showExtraDetails}
          nombreCliente={nombreCliente}
          setNombreCliente={setNombreCliente}
          notas={notas}
          setNotas={setNotas}
          chargeError={chargeError}
          handleCobrar={handleCobrar}
          isCharging={isCharging}
        />
      </div>

      {/* ===================== 3. MODAL DE VENTA COMPLETADA ===================== */}
      {successModal && (
        <ModalVentaExitosa
          successModal={successModal}
          handlePrintTicket={handlePrintTicket}
          setSuccessModal={setSuccessModal}
          searchInputRef={searchInputRef}
        />
      )}

      {/* ===================== TICKET TÉRMICO IMPRIMIBLE POS (58mm / 80mm) ===================== */}
      {successModal && (
        <TicketTermico {...successModalATicketProps(successModal)} />
      )}

      {/* ===================== 4. MODAL DE GASTO RÁPIDO ===================== */}
      {showGastoModal && (
        <ModalGasto
          setShowGastoModal={setShowGastoModal}
          setGastoConcepto={setGastoConcepto}
          setGastoMonto={setGastoMonto}
          handleSaveGasto={handleSaveGasto}
          gastoConcepto={gastoConcepto}
          gastoMonto={gastoMonto}
          gastoMetodo={gastoMetodo}
          setGastoMetodo={setGastoMetodo}
          gastoError={gastoError}
          isSavingGasto={isSavingGasto}
        />
      )}

      {/* ===================== 5. MODAL DE PRÉSTAMO / DEVOLUCIÓN DE CAMBIO ===================== */}
      {showPrestamoModal && (
        <ModalPrestamo
          setShowPrestamoModal={setShowPrestamoModal}
          setPrestamoTipo={setPrestamoTipo}
          prestamoTipo={prestamoTipo}
          setPrestamoMonto={setPrestamoMonto}
          prestamoMonto={prestamoMonto}
          handleGuardarPrestamo={handleGuardarPrestamo}
          prestamoTrabajador={prestamoTrabajador}
          setPrestamoTrabajador={setPrestamoTrabajador}
          prestamoNota={prestamoNota}
          setPrestamoNota={setPrestamoNota}
          prestamoError={prestamoError}
          isSavingPrestamo={isSavingPrestamo}
        />
      )}

      {/* ===================== MODAL DE MATERIAL DESPERDICIADO ===================== */}
      {showDesperdicioModal && (
        <ModalDesperdicio
          setShowDesperdicioModal={setShowDesperdicioModal}
          setDesperdicioItem={setDesperdicioItem}
          setDesperdicioSearch={setDesperdicioSearch}
          setDesperdicioError={setDesperdicioError}
          desperdicioItem={desperdicioItem}
          desperdicioSearch={desperdicioSearch}
          articulosParaDesperdicio={articulosParaDesperdicio}
          setDesperdicioCantidad={setDesperdicioCantidad}
          desperdicioCantidad={desperdicioCantidad}
          setDesperdicioMotivo={setDesperdicioMotivo}
          desperdicioMotivo={desperdicioMotivo}
          desperdicioOtroMotivo={desperdicioOtroMotivo}
          setDesperdicioOtroMotivo={setDesperdicioOtroMotivo}
          desperdicioError={desperdicioError}
          isSavingDesperdicio={isSavingDesperdicio}
          handleSaveDesperdicio={handleSaveDesperdicio}
        />
      )}

      {/* MODAL PARA VINCULAR REFACCIÓN FÍSICA A UN SERVICIO */}
      {vincularModal.isOpen && (
        <ModalVincularRefaccion
          vincularModal={vincularModal}
          setVincularModal={setVincularModal}
          busqueda={busqueda}
          cerrarVincularModal={cerrarVincularModal}
          handleSelectRefaccionToLink={handleSelectRefaccionToLink}
        />
      )}

      {/* Modal de Vista Previa de Imagen en Grande (Lightbox) */}
      {previewImage && (
        <LightboxImagen
          setPreviewImage={setPreviewImage}
          previewImage={previewImage}
          handleAddItemWithLinkedPart={handleAddItemWithLinkedPart}
        />
      )}
    </div>
  );
}
