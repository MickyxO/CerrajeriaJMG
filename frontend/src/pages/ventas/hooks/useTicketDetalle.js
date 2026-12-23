import { useMemo, useState } from "react";
import { ventasService } from "../../../services/ventas.service";
import { normalizeLinea, esVentaAnulada } from "../../../utils/ventas";
import { useImpresionTicket } from "../../../components/ticket/useImpresionTicket";
import { formatoFechaAnulacion } from "../../../utils/anulacion";

export default function useTicketDetalle({ user, loadVentas }) {
  // Estado del modal de detalle de ticket
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [ticketDetalle, setTicketDetalle] = useState(null);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [detalleError, setDetalleError] = useState(null);

  // Estado de anulación dentro del modal
  const [showAnularModal, setShowAnularModal] = useState(false);
  const [motivoAnular, setMotivoAnular] = useState("");
  const [isAnulando, setIsAnulando] = useState(false);
  const [anularError, setAnularError] = useState(null);

  async function abrirTicket(idVenta) {
    setSelectedTicketId(idVenta);
    setLoadingDetalle(true);
    setDetalleError(null);
    setShowAnularModal(false);
    setMotivoAnular("");
    setAnularError(null);

    try {
      const data = await ventasService.getVenta(idVenta);
      setTicketDetalle(data);
    } catch (e) {
      setDetalleError(e?.message || "Error al cargar detalle del ticket");
      setTicketDetalle(null);
    } finally {
      setLoadingDetalle(false);
    }
  }

  const { handlePrintTicket } = useImpresionTicket();

  function cerrarTicket() {
    setSelectedTicketId(null);
    setTicketDetalle(null);
    setShowAnularModal(false);
  }

  // Anular ticket: regresa inventario; si es de un día anterior o corte cerrado registra devolución en la caja de hoy
  async function handleAnularTicket({ conDevolucionEsperada } = {}) {
    if (!ticketDetalle?.id_venta && !ticketDetalle?.IdVenta) return { ok: false, conflicto: false };
    const id = ticketDetalle?.IdVenta ?? ticketDetalle?.id_venta;

    setIsAnulando(true);
    setAnularError(null);
    try {
      const payload = {
        idUsuario: user?.IdUsuario ?? user?.id_usuario,
        motivo: motivoAnular.trim(),
      };
      if (typeof conDevolucionEsperada === "boolean") {
        payload.conDevolucionEsperada = conDevolucionEsperada;
      }
      await ventasService.anularVenta(id, payload);

      // Recargar ticket actual y lista general
      const updated = await ventasService.getVenta(id);
      setTicketDetalle(updated);
      setShowAnularModal(false);
      setMotivoAnular("");
      await loadVentas();
      return { ok: true, conflicto: false };
    } catch (e) {
      setAnularError(e?.message || "No se pudo anular el ticket.");
      return { ok: false, conflicto: e?.status === 409 };
    } finally {
      setIsAnulando(false);
    }
  }

  const detalleLineas = useMemo(() => {
    const items = ticketDetalle?.Items ?? ticketDetalle?.items ?? [];
    return Array.isArray(items) ? items.map(normalizeLinea) : [];
  }, [ticketDetalle]);

  const ticketAnulacionFecha = formatoFechaAnulacion(ticketDetalle?.FechaAnulacion ?? ticketDetalle?.fecha_anulacion);
  const ticketAnulacionMotivo = ticketDetalle?.MotivoAnulacion ?? ticketDetalle?.motivo_anulacion ?? null;

  const ticketEsAnulado = useMemo(() => esVentaAnulada(ticketDetalle), [ticketDetalle]);

  return {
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
  };
}
