import { createPortal } from "react-dom";
import EtiquetaProducto from "./EtiquetaProducto";

/**
 * Portal exclusivo para impresión de etiquetas (#printable-etiquetas).
 * Solo se monta en document.body mientras hay un trabajo de impresión activo.
 */
export default function PortalImpresionEtiquetas({ trabajo }) {
  if (!trabajo || !Array.isArray(trabajo.etiquetas) || trabajo.etiquetas.length === 0) {
    return null;
  }

  return createPortal(
    <div id="printable-etiquetas" className="hidden" aria-hidden="true">
      {trabajo.etiquetas.map((item, idx) => (
        <div key={`${item.IdItem ?? idx}-${idx}`} className="etiqueta-item">
          <EtiquetaProducto
            item={item}
            formato={trabajo.formato}
            mostrarPrecio={trabajo.mostrarPrecio}
            mostrarUbicacion={trabajo.mostrarUbicacion}
          />
        </div>
      ))}
    </div>,
    document.body
  );
}
