import { useCallback, useMemo, useState } from "react";
import { ventasService } from "../../../services/ventas.service";
import { normalizeLinea } from "../utils/normalizar";
import { esUsuarioAdmin, esVentaDiaAnterior, formatoFechaAnulacion } from "../../../utils/anulacion";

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

  const handlePrintTicket = useCallback(() => {
    document.body.classList.add("printing-pos-ticket");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("printing-pos-ticket");
    }, 500);
  }, []);

  function cerrarTicket() {
    setSelectedTicketId(null);
    setTicketDetalle(null);
    setShowAnularModal(false);
  }

  // Anular ticket: regresa inventario; si es de un día anterior (solo admin) registra devolución en la caja de hoy
  async function handleAnularTicket() {
    if (!ticketDetalle?.id_venta && !ticketDetalle?.IdVenta) return;
    const id = ticketDetalle?.IdVenta ?? ticketDetalle?.id_venta;

    setIsAnulando(true);
    setAnularError(null);
    try {
      await ventasService.anularVenta(id, {
        idUsuario: user?.IdUsuario ?? user?.id_usuario,
        motivo: motivoAnular.trim(),
      });

      // Recargar ticket actual y lista general
      const updated = await ventasService.getVenta(id);
      setTicketDetalle(updated);
      setShowAnularModal(false);
      setMotivoAnular("");
      await loadVentas();
    } catch (e) {
      setAnularError(e?.message || "No se pudo anular el ticket.");
    } finally {
      setIsAnulando(false);
    }
  }

  const detalleLineas = useMemo(() => {
    const items = ticketDetalle?.Items ?? ticketDetalle?.items ?? [];
    return Array.isArray(items) ? items.map(normalizeLinea) : [];
  }, [ticketDetalle]);

  const ticketDiaAnterior = useMemo(
    () => esVentaDiaAnterior(ticketDetalle?.FechaVenta ?? ticketDetalle?.fecha_venta),
    [ticketDetalle]
  );
  const ticketEsEfectivo =
    String(ticketDetalle?.MetodoPago ?? ticketDetalle?.metodo_pago ?? "").toLowerCase() === "efectivo";
  // Si el rol viene en la sesión y no es admin, se avisa de antemano; si no viene, decide el backend (403).
  const anulacionBloqueada = ticketDiaAnterior && Boolean(user?.rol) && !esUsuarioAdmin(user);
  const ticketAnulacionFecha = formatoFechaAnulacion(ticketDetalle?.FechaAnulacion ?? ticketDetalle?.fecha_anulacion);
  const ticketAnulacionMotivo = ticketDetalle?.MotivoAnulacion ?? ticketDetalle?.motivo_anulacion ?? null;

  const ticketEsAnulado = useMemo(() => {
    if (!ticketDetalle) return false;
    const notas = ticketDetalle.Notas ?? ticketDetalle.notas ?? "";
    const estado = ticketDetalle.Estado ?? ticketDetalle.estado ?? "";
    return String(notas).includes("[ANULADA]") || String(estado).toUpperCase() === "ANULADA";
  }, [ticketDetalle]);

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
    ticketDiaAnterior,
    ticketEsEfectivo,
    anulacionBloqueada,
    ticketAnulacionFecha,
    ticketAnulacionMotivo,
    ticketEsAnulado,
  };
}
