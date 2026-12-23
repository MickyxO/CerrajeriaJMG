import { createPortal } from "react-dom";
import { formatMoney } from "../../utils/formato";

const SUBTITULO_DEFAULT = "Duplicados de Llaves · Programación de módulos";

// Ticket térmico imprimible (58 mm), renderizado en document.body (#printable-pos-ticket).
// Recibe datos ya normalizados; cada página arma sus props con su propio adaptador.
//  - lineas: [{ cantidad, nombre, codigoUbicacion?, nota?, subtotal }]
//  - ajuste: número distinto de 0 muestra "Subtotal de líneas" (sumaLineas) + ajuste (motivoAjuste)
//  - iva: número (se muestra "IVA (16%)") o null/undefined para ocultarlo
//  - mostrarRecibido: muestra "Recibido" y, si cambio > 0, "Cambio"
export default function TicketTermico({
  subtitulo = SUBTITULO_DEFAULT,
  folio,
  fecha,
  cliente,
  lineas = [],
  ajuste = 0,
  sumaLineas,
  motivoAjuste,
  subtotal,
  iva,
  total,
  metodoPago,
  mostrarRecibido = false,
  montoRecibido,
  cambio,
  anulado = false,
  fechaAnulacion = null,
  motivoAnulacion = null,
}) {
  return createPortal(
    <div id="printable-pos-ticket" className="hidden" aria-hidden="true">
      <div style={{ textAlign: "center", marginBottom: "6px" }}>
        <div style={{ fontSize: "14px", fontWeight: "900", letterSpacing: "1px" }}>
          CERRAJERÍA JMG
        </div>
        <div style={{ fontSize: "9px", marginTop: "2px" }}>
          {subtitulo}
        </div>
        <div style={{ fontSize: "9px" }}>
          Llaves con Chip · Controles · Carcasas
        </div>
        <div style={{ fontSize: "9px" }}>
          Aperturas Automotrices y Más
        </div>
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "4px 0" }} />

      {anulado && (
        <div style={{ margin: "4px 0", color: "#000" }}>
          <div
            style={{
              border: "2px solid #000",
              padding: "4px 2px",
              textAlign: "center",
              fontSize: "22px",
              fontWeight: "900",
              letterSpacing: "1px",
              lineHeight: "1.1",
            }}
          >
            ANULADO
          </div>
          {(fechaAnulacion || motivoAnulacion) && (
            <div
              style={{
                fontSize: "9px",
                lineHeight: "1.25",
                marginTop: "3px",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {fechaAnulacion && <div>Fecha anulación: {fechaAnulacion}</div>}
              {motivoAnulacion && <div>Motivo: {motivoAnulacion}</div>}
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: "10px", lineHeight: "1.4" }}>
        <div>
          <strong>Ticket #:</strong>{" "}
          {folio}
        </div>
        <div><strong>Fecha:</strong> {fecha}</div>
        <div><strong>Cliente:</strong> {cliente}</div>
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
          {lineas.map((it, idx) => (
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
        {ajuste ? (
          <>
            <div>Subtotal de líneas: {formatMoney(sumaLineas)}</div>
            <div>
              Ajuste{motivoAjuste ? ` (${motivoAjuste})` : ""}:{" "}
              {ajuste > 0 ? "+" : "-"}{formatMoney(Math.abs(ajuste))}
            </div>
          </>
        ) : (
          <div>Subtotal: {formatMoney(subtotal)}</div>
        )}
        {iva != null && (
          <div>IVA (16%): +{formatMoney(iva)}</div>
        )}
        <div style={{ fontSize: "13px", fontWeight: "900", marginTop: "2px" }}>
          TOTAL: {formatMoney(total)}
          {anulado && (
            <div style={{ fontSize: "11px", fontWeight: "900" }}>(ANULADO)</div>
          )}
        </div>
        <div>Método: {metodoPago}</div>
        {mostrarRecibido && (
          <>
            <div>Recibido: {formatMoney(montoRecibido)}</div>
            {Number(cambio) > 0 && (
              <div style={{ fontWeight: "bold" }}>
                Cambio: {formatMoney(cambio)}
              </div>
            )}
          </>
        )}
      </div>

      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

      <div style={{ textAlign: "center", fontSize: "9px", lineHeight: "1.3" }}>
        {anulado ? (
          <div style={{ fontWeight: "bold" }}>
            Este ticket no es válido como comprobante de compra.
          </div>
        ) : (
          <>
            <div style={{ fontWeight: "bold" }}>¡Gracias por su preferencia!</div>
            <div>Garantía en duplicados presentando este comprobante y llave original.</div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
