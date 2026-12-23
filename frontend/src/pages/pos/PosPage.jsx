import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Barcode, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import { itemsService } from "../../services/items.service";
import EncabezadoPos from "./components/EncabezadoPos";
import TabsMovil from "./components/TabsMovil";
import CatalogoPanel from "./components/CatalogoPanel";
import TicketPanel from "./components/TicketPanel";
import BarraCobroMovil from "./components/BarraCobroMovil";
import ModalVentaExitosa from "./components/ModalVentaExitosa";
import TicketTermico from "../../components/ticket/TicketTermico";
import { successModalATicketProps } from "./utils/ticket";
import ModalGasto from "./components/ModalGasto";
import ModalPrestamo from "./components/ModalPrestamo";
import ModalDesperdicio from "./components/ModalDesperdicio";
import ModalVincularRefaccion from "./components/ModalVincularRefaccion";
import RecibirMercanciaModal from "../../components/inventario/RecibirMercanciaModal";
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
import { useVehiculoVenta } from "./hooks/useVehiculoVenta";
import { useLectorCodigoBarras } from "./hooks/useLectorCodigoBarras";
import { useAtajosTecladoPos } from "./hooks/useAtajosTecladoPos";

export default function PosPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lines, addItem, setQty, setPrice, setLineNote, inc, dec, remove, clear } = useCart();

  const [addedFeedback, setAddedFeedback] = useState(null);
  const [avisoEscaner, setAvisoEscaner] = useState(null);
  const [showRecibirModal, setShowRecibirModal] = useState(false);
  const avisoEscanerTimerRef = useRef(null);

  // Vista mobile: 'catalogo' | 'ticket'  (en xl siempre se muestran ambas columnas)
  const [mobileView, setMobileView] = useState("catalogo");

  const { catalogo, setCatalogo, isLoadingCatalog, catalogError, reloadCatalog } = usePosCatalogo();
  const vehiculoState = useVehiculoVenta();

  const handleClearTicket = useCallback(() => {
    clear();
    vehiculoState.limpiarVehiculo();
  }, [clear, vehiculoState]);

  const mostrarAvisoEscaner = useCallback((tipo, texto) => {
    if (avisoEscanerTimerRef.current) {
      clearTimeout(avisoEscanerTimerRef.current);
    }
    setAvisoEscaner({ tipo, texto });
    avisoEscanerTimerRef.current = setTimeout(() => {
      setAvisoEscaner(null);
    }, tipo === "error" ? 2600 : 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (avisoEscanerTimerRef.current) clearTimeout(avisoEscanerTimerRef.current);
    };
  }, []);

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
    coincidenciasFueraDeCategoria,
    subCategoriaActivaNombre,
  } = useNavegacionCatalogo({ setActiveFastKeySubmenu, catalogo, vehiculoVenta: vehiculoState.vehiculo });
  const {
    editingPriceKey,
    setEditingPriceKey,
    editingPriceVal,
    setEditingPriceVal,
    descuento,
    aplicarDescuento,
    quitarDescuento,
    montoDescuento,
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
    lineasEfectivas,
    subtotalCalculado,
    montoIva,
    totalPagar,
    suggestedBills,
    cambio,
    faltante,
    empezarVentaNueva,
    handleCobrar,
  } = usePosCobro({ lines, setPrice, user, setCatalogo, reloadCatalog, clear: handleClearTicket });
  const { handleAddQuickService, handleAddItemWithLinkedPart } = useAgregarAlTicket({ catalogo, setChargeError, addItem, setEditingPriceKey, setEditingPriceVal, setAddedFeedback });

  const handleCodigoBarrasDetectado = useCallback(
    async (codigo) => {
      const limpio = String(codigo || "").trim();
      if (!limpio) return;

      // 1) Buscar primero en el catálogo cargado en memoria
      let articulo = (catalogo.articulos || []).find(
        (a) => a.CodigoBarras && String(a.CodigoBarras).trim().toLowerCase() === limpio.toLowerCase()
      );

      // 2) Si no está en memoria, consultar el servidor
      if (!articulo) {
        try {
          articulo = await itemsService.getItemPorCodigo(limpio);
        } catch {
          articulo = null;
        }
      }

      if (articulo) {
        handleAddItemWithLinkedPart(articulo, 1);
        mostrarAvisoEscaner("ok", `Agregado: ${articulo.Nombre}`);
      } else {
        mostrarAvisoEscaner("error", `Código no encontrado (${limpio})`);
      }
    },
    [catalogo.articulos, handleAddItemWithLinkedPart, mostrarAvisoEscaner]
  );

  const {
    vincularModal,
    setVincularModal,
    handleOpenVincularRefaccion,
    handleSelectRefaccionToLink,
    busqueda,
    cerrarVincularModal,
  } = useVincularRefaccion({ addItem, setAddedFeedback, catalogo, vehiculoVenta: vehiculoState.vehiculo });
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

  // Debe ir después de los hooks de modales: usa su estado para pausar el lector.
  const hayModalAbierto = Boolean(
    successModal ||
      showGastoModal ||
      showPrestamoModal ||
      showDesperdicioModal ||
      showRecibirModal ||
      vincularModal.isOpen ||
      previewImage
  );

  // En celular y tablet: en el catálogo solo con productos; en el ticket siempre, porque ahí vive Cobrar
  const mostrarBarraCobro =
    !hayModalAbierto && (mobileView === "ticket" || lineasEfectivas.length > 0);

  const handleEntradaRegistrada = useCallback(
    (result) => {
      const lineasRes = Array.isArray(result?.lineas) ? result.lineas : [];
      if (lineasRes.length === 0) return;

      const porId = new Map();
      for (const l of lineasRes) {
        porId.set(Number(l.IdItem), l);
      }

      setCatalogo((prev) => {
        if (!prev?.articulos?.length) return prev;
        const nextArticulos = prev.articulos.map((art) => {
          const cambio = porId.get(Number(art.IdItem));
          if (!cambio) return art;
          const newStock = cambio.StockActual ?? art.StockActual;
          return {
            ...art,
            StockActual: newStock,
            stock_actual: newStock,
            CostoReferencia: cambio.CostoNuevo ?? art.CostoReferencia,
          };
        });
        return {
          ...prev,
          articulos: nextArticulos,
        };
      });
    },
    [setCatalogo]
  );

  useLectorCodigoBarras({
    activo: !hayModalAbierto,
    searchInputRef,
    onCodigoDetectado: handleCodigoBarrasDetectado,
    onLimpiarBuscador: () => setSearchQuery(""),
  });

  useAtajosTecladoPos({
    activo: !hayModalAbierto,
    puedeCobrar: lines.length > 0 && !isCharging && totalPagar > 0,
    onCobrar: handleCobrar,
    searchInputRef,
    setMobileView,
  });

  const handleBuscarEnter = useCallback(() => {
    const texto = searchQuery.trim();
    if (!texto) return;

    if (articulosParaMostrar.length > 0) {
      const primero = articulosParaMostrar[0];
      handleAddItemWithLinkedPart(primero, 1);
      setSearchQuery("");
      if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) {
        searchInputRef.current?.focus();
      }
      mostrarAvisoEscaner("ok", `Agregado: ${primero.Nombre}`);
    } else {
      mostrarAvisoEscaner("error", `Sin resultados para «${texto}»`);
    }
  }, [
    searchQuery,
    articulosParaMostrar,
    handleAddItemWithLinkedPart,
    setSearchQuery,
    searchInputRef,
    mostrarAvisoEscaner,
  ]);

  // Remover línea del carrito y cualquier refacción vinculada a ella; si queda vacío, iniciar venta nueva
  const handleRemoveLine = useCallback(
    (key) => {
      const restantes = lines.filter((l) => l.key !== key && l.refaccionDeKey !== key);
      if (restantes.length === 0) {
        empezarVentaNueva();
      } else {
        remove(key);
      }
    },
    [lines, empezarVentaNueva, remove]
  );

  // Decrementar cantidad; si al quitar el último renglón queda vacío, iniciar venta nueva
  const handleDecLine = useCallback(
    (key) => {
      const target = lines.find((l) => l.key === key);
      if (target && target.cantidad <= 1) {
        const restantes = lines.filter((l) => l.key !== key && l.refaccionDeKey !== key);
        if (restantes.length === 0) {
          empezarVentaNueva();
          return;
        }
      }
      dec(key);
    },
    [lines, empezarVentaNueva, dec]
  );

  return (
    <div
      className={`posFastContainer flex flex-col gap-3 w-full max-w-full overflow-x-clip lg:pb-8 ${
        mobileView === "ticket" || lineasEfectivas.length > 0 ? "pb-20 sm:pb-32" : "pb-8 sm:pb-16"
      }`}
    >
      {/* Aviso breve del lector de código de barras */}
      {avisoEscaner && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150 ${
            avisoEscaner.tipo === "error"
              ? "border-rose-300 bg-rose-50 text-rose-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-800"
          }`}
        >
          {avisoEscaner.tipo === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <Barcode className="h-3.5 w-3.5 shrink-0 opacity-70" />
          <span>{avisoEscaner.texto}</span>
        </div>
      )}

      {/* 1. BARRA SUPERIOR: BRANDING, VENDEDOR Y ACCIONES RÁPIDAS */}
      <EncabezadoPos
        user={user}
        setShowRecibirModal={setShowRecibirModal}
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
          coincidenciasFueraDeCategoria={coincidenciasFueraDeCategoria}
          onBuscarEnter={handleBuscarEnter}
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
          vehiculoState={vehiculoState}
        />

        <TicketPanel
          mobileView={mobileView}
          lines={lineasEfectivas}
          clear={empezarVentaNueva}
          editingPriceKey={editingPriceKey}
          editingPriceVal={editingPriceVal}
          handleInlinePriceChange={handleInlinePriceChange}
          handleSaveInlinePrice={handleSaveInlinePrice}
          setEditingPriceKey={setEditingPriceKey}
          setEditingPriceVal={setEditingPriceVal}
          handleRemoveLine={handleRemoveLine}
          setLineNote={setLineNote}
          handleOpenVincularRefaccion={handleOpenVincularRefaccion}
          dec={handleDecLine}
          inc={inc}
          remove={remove}
          setQty={setQty}
          subtotalCalculado={subtotalCalculado}
          descuento={descuento}
          montoDescuento={montoDescuento}
          aplicarDescuento={aplicarDescuento}
          quitarDescuento={quitarDescuento}
          requiereFactura={requiereFactura}
          montoIva={montoIva}
          totalPagar={totalPagar}
          setRequiereFactura={setRequiereFactura}
          setMetodoPago={setMetodoPago}
          metodoPago={metodoPago}
          cambio={cambio}
          faltante={faltante}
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

      {/* Total y Cobrar fijos en celular y tablet */}
      {mostrarBarraCobro && (
        <BarraCobroMovil
          mobileView={mobileView}
          setMobileView={setMobileView}
          lines={lineasEfectivas}
          totalPagar={totalPagar}
          faltante={faltante}
          handleCobrar={handleCobrar}
          isCharging={isCharging}
        />
      )}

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
          vehiculoState={vehiculoState}
        />
      )}

      {/* MODAL: RECEPCIÓN DE MERCANCÍA */}
      <RecibirMercanciaModal
        isOpen={showRecibirModal}
        onClose={() => setShowRecibirModal(false)}
        articulos={catalogo.articulos || []}
        user={user}
        onEntradaRegistrada={handleEntradaRegistrada}
        onProductoCreado={() => reloadCatalog(false)}
      />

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
