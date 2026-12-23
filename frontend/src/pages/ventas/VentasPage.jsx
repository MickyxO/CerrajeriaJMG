import { useAuth } from "../../hooks/useAuth";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import useVentasLista from "./hooks/useVentasLista";
import useTicketDetalle from "./hooks/useTicketDetalle";
import VentasEncabezado from "./components/VentasEncabezado";
import ResumenTickets from "./components/ResumenTickets";
import FiltrosVentas from "./components/FiltrosVentas";
import ListadoTickets from "./components/ListadoTickets";
import TicketDetalleModal from "./components/TicketDetalleModal";
import TicketTermico from "../../components/ticket/TicketTermico";
import { ventaATicketProps } from "../../utils/ventas";

export default function VentasPage() {
  const { user } = useAuth();
  const { modal: confirmDialog } = useConfirmModal();

  const {
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    filtroEstado,
    setFiltroEstado,
    filtroMetodo,
    setFiltroMetodo,
    ventas,
    metricas,
    contextoBusqueda,
    loadVentas,
    buscarAhora,
    buscarEnTodasLasFechas,
    setRangeHoy,
    setRange7Dias,
    setRangeMes,
  } = useVentasLista();

  const {
    selectedTicketId,
    ticketDetalle,
    loadingDetalle,
    detalleError,
    showAnularModal,
    setShowAnularModal,
    motivoAnular,
    setMotivoAnular,
    isAnulando,
    anularError,
    abrirTicket,
    handlePrintTicket,
    cerrarTicket,
    handleAnularTicket,
    detalleLineas,
    ticketAnulacionFecha,
    ticketAnulacionMotivo,
    ticketEsAnulado,
  } = useTicketDetalle({ user, loadVentas });

  return (
    <div className="space-y-5 text-slate-800">
      {confirmDialog}

      {/* Cabecera Principal */}
      <VentasEncabezado
        isLoading={isLoading}
        loadVentas={loadVentas}
        setRangeHoy={setRangeHoy}
        setRange7Dias={setRange7Dias}
        setRangeMes={setRangeMes}
      />

      {/* Tarjetas de Resumen Transaccional */}
      <ResumenTickets
        metricas={metricas}
        enTodasLasFechas={contextoBusqueda.modo === "folio" || contextoBusqueda.modo === "texto_todas"}
      />

      {/* Barra de Filtros y Búsqueda */}
      <FiltrosVentas
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onBuscarEnter={buscarAhora}
        etiquetaAlcance={contextoBusqueda.etiquetaAlcance}
        mostrarBuscarTodas={contextoBusqueda.mostrarBotonTodas}
        onBuscarTodas={buscarEnTodasLasFechas}
        fechaInicio={fechaInicio}
        setFechaInicio={setFechaInicio}
        fechaFin={fechaFin}
        setFechaFin={setFechaFin}
        filtroEstado={filtroEstado}
        setFiltroEstado={setFiltroEstado}
        filtroMetodo={filtroMetodo}
        setFiltroMetodo={setFiltroMetodo}
      />

      {/* Tabla Principal de Tickets */}
      <ListadoTickets
        ventas={ventas}
        isLoading={isLoading}
        error={error}
        abrirTicket={abrirTicket}
        mensajeVacio={contextoBusqueda.mensajeVacio}
        mostrarBuscarTodas={contextoBusqueda.mostrarBotonTodasEnVacio}
        onBuscarTodas={buscarEnTodasLasFechas}
      />

      {/* MODAL DE COMPROBANTE / DETALLE DE TICKET */}
      {selectedTicketId && (
        <TicketDetalleModal
          selectedTicketId={selectedTicketId}
          cerrarTicket={cerrarTicket}
          loadingDetalle={loadingDetalle}
          detalleError={detalleError}
          ticketDetalle={ticketDetalle}
          detalleLineas={detalleLineas}
          ticketEsAnulado={ticketEsAnulado}
          ticketAnulacionFecha={ticketAnulacionFecha}
          ticketAnulacionMotivo={ticketAnulacionMotivo}
          showAnularModal={showAnularModal}
          setShowAnularModal={setShowAnularModal}
          motivoAnular={motivoAnular}
          setMotivoAnular={setMotivoAnular}
          isAnulando={isAnulando}
          anularError={anularError}
          handleAnularTicket={handleAnularTicket}
          handlePrintTicket={handlePrintTicket}
        />
      )}

      {/* ===================== TICKET TÉRMICO IMPRIMIBLE ===================== */}
      {ticketDetalle && (
        <TicketTermico {...ventaATicketProps(ticketDetalle, detalleLineas)} />
      )}
    </div>
  );
}
