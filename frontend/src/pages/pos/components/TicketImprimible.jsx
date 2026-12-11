import { createPortal } from "react-dom";
import { formatMoney, round2 } from "../utils/formato";

export default function TicketImprimible({ successModal }) {
  return createPortal(
    <div id="printable-pos-ticket" className="hidden" aria-hidden="true">
      <div style={{ textAlign: "center", marginBottom: "6px" }}>
        <div style={{ fontSize: "14px", fontWeight: "900", letterSpacing: "1px" }}>
          CERRAJERÍA JMG
        </div>
        <div style={{ fontSize: "9px", marginTop: "2px" }}>
          Duplicados de Llaves · Programación de módulos
        </div>
        <div style={{ fontSize: "9px" }}>
          Llaves con Chip · Controles · Carcasas
        </div>
        <div style={{ fontSize: "9px" }}>
          Aperturas Automotrices y Más
        </div>
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />

      <div style={{ fontSize: "10px", lineHeight: "1.4" }}>
        <div>
          <strong>Ticket #:</strong>{" "}
          {typeof successModal.idVenta === "object"
            ? (successModal.idVenta?.idVenta ?? successModal.idVenta?.IdVenta ?? "")
            : successModal.idVenta}
        </div>
        <div><strong>Fecha:</strong> {successModal.fecha}</div>
        <div><strong>Cliente:</strong> {successModal.nombreCliente}</div>
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />

      <table style={{ width: "100%", fontSize: "10px", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #000", textAlign: "left" }}>
            <th style={{ width: "15%", paddingBottom: "2px" }}>Cant</th>
            <th style={{ width: "50%", paddingBottom: "2px" }}>Concepto</th>
            <th style={{ width: "35%", textAlign: "right", paddingBottom: "2px" }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {successModal.items?.map((it, idx) => (
            <tr key={idx} style={{ verticalAlign: "top" }}>
              <td style={{ paddingTop: "2px" }}>{it.cantidad}x</td>
              <td style={{ paddingTop: "2px" }}>
                <div>{it.nombre}</div>
                {it.codigoUbicacion && (
                  <div style={{ fontSize: "8px", color: "#333" }}>
                    [Ubic: {it.codigoUbicacion}]
                  </div>
                )}
                {it.nota && (
                  <div style={{ marginTop: "1px" }}>
                    ({it.nota})
                  </div>
                )}
              </td>
              <td style={{ paddingTop: "2px", textAlign: "right", fontWeight: "bold" }}>
                {formatMoney(it.subtotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />

      <div style={{ fontSize: "10px", textAlign: "right", lineHeight: "1.4" }}>
        {successModal.ajuste ? (
          <>
            <div>Subtotal de líneas: {formatMoney(successModal.sumaLineas)}</div>
            <div>
              Ajuste{successModal.motivoAjuste ? ` (${successModal.motivoAjuste})` : ""}:{" "}
              {successModal.ajuste > 0 ? "+" : "-"}{formatMoney(Math.abs(successModal.ajuste))}
            </div>
          </>
        ) : (
          <div>Subtotal: {formatMoney(successModal.subtotal ?? successModal.total)}</div>
        )}
        {successModal.requiereFactura && (
          <div>IVA (16%): +{formatMoney(successModal.iva || round2(successModal.total - (successModal.subtotal ?? successModal.total)))}</div>
        )}
        <div style={{ fontSize: "13px", fontWeight: "900", marginTop: "2px" }}>
          TOTAL: {formatMoney(successModal.total)}
        </div>
        <div>Método: {successModal.metodoPago}</div>
        {successModal.metodoPago === "Efectivo" && (
          <>
            <div>Recibido: {formatMoney(successModal.montoRecibido)}</div>
            {successModal.cambio > 0 && (
              <div style={{ fontWeight: "bold" }}>
                Cambio: {formatMoney(successModal.cambio)}
              </div>
            )}
          </>
        )}
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

      <div style={{ textAlign: "center", fontSize: "9px", lineHeight: "1.3" }}>
        <div style={{ fontWeight: "bold" }}>¡Gracias por su preferencia!</div>
        <div>Garantía en duplicados presentando este comprobante y llave original.</div>
      </div>
    </div>,
    document.body
  );
}
