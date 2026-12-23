import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useCajaParaOperar } from "../../hooks/useCajaParaOperar";
import useCajaDatos from "./hooks/useCajaDatos";
import useCajaApertura from "./hooks/useCajaApertura";
import useCajaCierre from "./hooks/useCajaCierre";
import useCajaPrestamo from "./hooks/useCajaPrestamo";
import useCajaAcciones from "./hooks/useCajaAcciones";
import useCajaListados from "./hooks/useCajaListados";
import CajaEncabezado from "./components/CajaEncabezado";
import SelectorFecha from "./components/SelectorFecha";
import MensajesCaja from "./components/MensajesCaja";
import AbrirCajaTarjeta from "./components/AbrirCajaTarjeta";
import TarjetaEfectivoCaja from "./components/TarjetaEfectivoCaja";
import TarjetaFondoInicial from "./components/TarjetaFondoInicial";
import BannerCorteRegistrado from "./components/BannerCorteRegistrado";
import DesgloseMetodosPago from "./components/DesgloseMetodosPago";
import MovimientosCajaSeccion from "./components/MovimientosCajaSeccion";
import PrestamoModal from "./components/PrestamoModal";
import CerrarCajaModal from "./components/CerrarCajaModal";
import AnularVentaModal from "./components/AnularVentaModal";
import EditarGastoModal from "./components/EditarGastoModal";
import AnularGastoModal from "./components/AnularGastoModal";
import CorteFichaModal from "./components/CorteFichaModal";

export default function CajaPage() {
  const { user } = useAuth();
  const userId = user?.IdUsuario;

  const { conCajaAbierta, abrirCajaModal } = useCajaParaOperar({ userId });

  const {
    todayStr,
    selectedDate,
    setSelectedDate,
    isToday,
    fechasDisponibles,
    isLoading,
    error,
    estado,
    cajaData,
    resumen,
    movimientos,
    cortesHistorial,
    refresh,
    efectivoEnCaja,
    ventasMenosGastos,
    desgloseUnificado,
  } = useCajaDatos();

  const {
    isEditingMontoInicial,
    setIsEditingMontoInicial,
    montoInicialEdit,
    setMontoInicialEdit,
    isUpdatingMontoInicial,
    montoInicialEditError,
    montoInicialEditInfo,
    handleActualizarMontoInicial,
    showCerrarModal,
    setShowCerrarModal,
    montoFinalFisico,
    setMontoFinalFisico,
    cerrarError,
    isClosing,
    openCerrarModal,
    handleCerrarCajaDefinitivo,
  } = useCajaCierre({ userId, estado, efectivoEnCaja, refresh });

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
    abrirModalPrestamo,
    handleGuardarPrestamo,
  } = useCajaPrestamo({ user, userId, refresh, conCajaAbierta });

  const {
    ventaAccion,
    setVentaAccion,
    gastoAccion,
    setGastoAccion,
    motivoAccion,
    setMotivoAccion,
    editGasto,
    setEditGasto,
    accionError,
    isAccionando,
    abrirAnularVenta,
    abrirEditarGasto,
    abrirAnularGasto,
    doAnularVenta,
    doGuardarGasto,
    doAnularGasto,
  } = useCajaAcciones({ userId, refresh });

  const {
    activeTab,
    setActiveTab,
    corteModal,
    setCorteModal,
    filtroCortes,
    setFiltroCortes,
    filtro,
    setFiltro,
    movimientosFiltrados,
    cortesFiltrados,
  } = useCajaListados({ movimientos, cortesHistorial });

  const {
    montoInicial: aperturaMontoInicial,
    setMontoInicial: setAperturaMontoInicial,
    normalizarMontoAlSalir: normalizarAperturaMontoAlSalir,
    isOpening,
    aperturaError,
    aperturaInfo,
    aperturaAviso,
    handleAbrirCaja,
  } = useCajaApertura({ userId, selectedDate, refresh });

  const canMutate = isToday && estado === "ABIERTA";
  const mostrarAbrirCaja = isToday && !isLoading && !error && (estado === "CERRADA" || estado === "SIN_CAJA");

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* 1. BARRA SUPERIOR: TÍTULO, ESTADO Y NAVEGACIÓN RÁPIDA */}
      <CajaEncabezado
        estado={estado}
        cajaData={cajaData}
        isToday={isToday}
        abrirModalPrestamo={abrirModalPrestamo}
        refresh={refresh}
        selectedDate={selectedDate}
      />

      {/* 2. SELECTOR DE FECHA TÁCTIL */}
      <SelectorFecha
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        todayStr={todayStr}
        isToday={isToday}
        fechasDisponibles={fechasDisponibles}
      />

      {/* MENSAJES DE ERROR */}
      <MensajesCaja error={error} montoInicialEditInfo={montoInicialEditInfo} />

      {aperturaInfo && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 shadow-xs"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{aperturaInfo}</span>
        </div>
      )}

      {aperturaAviso && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900 shadow-xs"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{aperturaAviso}</span>
        </div>
      )}

      {/* APERTURA MANUAL DE CAJA (SOLO HOY Y CERRADA / SIN CAJA) */}
      {mostrarAbrirCaja && (
        <AbrirCajaTarjeta
          montoInicial={aperturaMontoInicial}
          setMontoInicial={setAperturaMontoInicial}
          normalizarMontoAlSalir={normalizarAperturaMontoAlSalir}
          isOpening={isOpening}
          aperturaError={aperturaError}
          handleAbrirCaja={handleAbrirCaja}
        />
      )}

      {/* 3. HERO ARQUEO DE CAJA (KPIs GRANDES) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <TarjetaEfectivoCaja
          efectivoEnCaja={efectivoEnCaja}
          cajaData={cajaData}
          estado={estado}
          isToday={isToday}
          openCerrarModal={openCerrarModal}
        />
        <TarjetaFondoInicial
          isEditingMontoInicial={isEditingMontoInicial}
          setIsEditingMontoInicial={setIsEditingMontoInicial}
          montoInicialEdit={montoInicialEdit}
          setMontoInicialEdit={setMontoInicialEdit}
          handleActualizarMontoInicial={handleActualizarMontoInicial}
          isUpdatingMontoInicial={isUpdatingMontoInicial}
          montoInicialEditError={montoInicialEditError}
          cajaData={cajaData}
          resumen={resumen}
          isToday={isToday}
          estado={estado}
        />
      </div>

      {/* BANNER DE CORTE REGISTRADO SI LA CAJA ESTÁ CERRADA */}
      {estado === "CERRADA" && cajaData && (
        <BannerCorteRegistrado cajaData={cajaData} selectedDate={selectedDate} />
      )}

      {/* 4. DESGLOSE UNIFICADO POR MÉTODO DE PAGO */}
      <DesgloseMetodosPago ventasMenosGastos={ventasMenosGastos} desgloseUnificado={desgloseUnificado} />

      {/* 5. SECCIÓN DE MOVIMIENTOS Y CORTES DE CAJA */}
      <MovimientosCajaSeccion
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        movimientosFiltrados={movimientosFiltrados}
        cortesHistorial={cortesHistorial}
        filtro={filtro}
        setFiltro={setFiltro}
        filtroCortes={filtroCortes}
        setFiltroCortes={setFiltroCortes}
        cortesFiltrados={cortesFiltrados}
        canMutate={canMutate}
        isAccionando={isAccionando}
        abrirAnularVenta={abrirAnularVenta}
        abrirEditarGasto={abrirEditarGasto}
        abrirAnularGasto={abrirAnularGasto}
        setCorteModal={setCorteModal}
        setSelectedDate={setSelectedDate}
      />

      {/* ======================================================== */}
      {/* MODALES DE CIERRE, ANULACIÓN, EDICIÓN Y PRÉSTAMO           */}
      {/* ======================================================== */}

      {/* MODAL DE PRÉSTAMO / DEVOLUCIÓN DE CAMBIO */}
      {showPrestamoModal && (
        <PrestamoModal
          prestamoTipo={prestamoTipo}
          setPrestamoTipo={setPrestamoTipo}
          prestamoMonto={prestamoMonto}
          setPrestamoMonto={setPrestamoMonto}
          prestamoTrabajador={prestamoTrabajador}
          setPrestamoTrabajador={setPrestamoTrabajador}
          prestamoNota={prestamoNota}
          setPrestamoNota={setPrestamoNota}
          prestamoError={prestamoError}
          isSavingPrestamo={isSavingPrestamo}
          setShowPrestamoModal={setShowPrestamoModal}
          handleGuardarPrestamo={handleGuardarPrestamo}
        />
      )}

      {/* MODAL: CORTE DE CAJA DEFINITIVO */}
      {abrirCajaModal}

      {showCerrarModal && (
        <CerrarCajaModal
          montoFinalFisico={montoFinalFisico}
          setMontoFinalFisico={setMontoFinalFisico}
          efectivoEnCaja={efectivoEnCaja}
          cerrarError={cerrarError}
          isClosing={isClosing}
          setShowCerrarModal={setShowCerrarModal}
          handleCerrarCajaDefinitivo={handleCerrarCajaDefinitivo}
        />
      )}

      {/* MODAL: ANULAR VENTA */}
      {ventaAccion && (
        <AnularVentaModal
          ventaAccion={ventaAccion}
          motivoAccion={motivoAccion}
          setMotivoAccion={setMotivoAccion}
          accionError={accionError}
          isAccionando={isAccionando}
          setVentaAccion={setVentaAccion}
          doAnularVenta={doAnularVenta}
        />
      )}

      {/* MODAL: EDITAR GASTO */}
      {editGasto && (
        <EditarGastoModal
          editGasto={editGasto}
          setEditGasto={setEditGasto}
          accionError={accionError}
          isAccionando={isAccionando}
          doGuardarGasto={doGuardarGasto}
        />
      )}

      {/* MODAL: ANULAR GASTO */}
      {gastoAccion && (
        <AnularGastoModal
          gastoAccion={gastoAccion}
          motivoAccion={motivoAccion}
          setMotivoAccion={setMotivoAccion}
          accionError={accionError}
          isAccionando={isAccionando}
          setGastoAccion={setGastoAccion}
          doAnularGasto={doAnularGasto}
        />
      )}

      {/* MODAL: FICHA DETALLADA DE CORTE DE CAJA */}
      {corteModal && (
        <CorteFichaModal
          corteModal={corteModal}
          setCorteModal={setCorteModal}
          setSelectedDate={setSelectedDate}
          setActiveTab={setActiveTab}
        />
      )}
    </div>
  );
}
