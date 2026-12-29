import { createPortal } from "react-dom";
import { formatFechaHoraMedia } from "../../../utils/formato";

const ESTILO_CASILLA = {
  display: "inline-block",
  width: "4mm",
  height: "4mm",
  border: "0.35mm solid #000000",
  verticalAlign: "middle",
};

// Versión en hoja carta de la lista de compras; reutiliza los estilos de #printable-reporte en index.css.
export default function ListaImprimible({ grupos }) {
  const local = grupos?.local || [];
  const clientes = grupos?.clientes || [];

  return createPortal(
    <div id="printable-reporte" aria-hidden="true">
      <header>
        <h1>Cerrajería JMG</h1>
        <p>
          <strong>Lista de compras</strong>
        </p>
        <p>Impreso el {formatFechaHoraMedia(new Date())}</p>
      </header>

      {local.length > 0 && (
        <section>
          <table>
            <thead>
              <tr>
                <th style={{ width: "8mm" }}>
                  <span className="sr-only">Comprado</span>
                </th>
                <th className="num" style={{ width: "18mm" }}>
                  Cantidad
                </th>
                <th>Pieza</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              {local.map((item) => (
                <tr key={item.IdCompra}>
                  <td>
                    <span style={ESTILO_CASILLA} />
                  </td>
                  <td className="num">{item.Cantidad}</td>
                  <td>{item.Nombre}</td>
                  <td>{item.Nota || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {clientes.length > 0 && (
        <section>
          <h2>Pedidos de clientes</h2>
          <table>
            <thead>
              <tr>
                <th style={{ width: "8mm" }}>
                  <span className="sr-only">Comprado</span>
                </th>
                <th className="num" style={{ width: "18mm" }}>
                  Cantidad
                </th>
                <th>Pieza</th>
                <th>Cliente</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((item) => (
                <tr key={item.IdCompra}>
                  <td>
                    <span style={ESTILO_CASILLA} />
                  </td>
                  <td className="num">{item.Cantidad}</td>
                  <td>{item.Nombre}</td>
                  <td>{item.Cliente || ""}</td>
                  <td>{item.Nota || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>,
    document.body
  );
}
