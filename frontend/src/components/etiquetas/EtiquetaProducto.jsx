import { useMemo } from "react";
import { formatMoney } from "../../utils/formato";
import { FORMATOS_ETIQUETA, MODULO_MM, codificarCodigoBarras } from "../../utils/codigoBarras";

/**
 * Etiqueta imprimible de producto con código de barras SVG a tamaño físico exacto en mm.
 * Módulo de 0.25 mm (2 puntos exactos a 203 dpi), negro puro (#000000) y shape-rendering="crispEdges".
 */
export default function EtiquetaProducto({
  item,
  formato = "etiqueta_50x25",
  mostrarPrecio = true,
  mostrarUbicacion = true,
  esPreview = false,
}) {
  const cfg = FORMATOS_ETIQUETA[formato] || FORMATOS_ETIQUETA.etiqueta_50x25;
  const esRollo = cfg.id === "rollo_58mm";

  const nombre = String(item?.Nombre ?? "").trim() || "Producto sin nombre";
  const codigo = String(item?.CodigoBarras ?? item?.codigo_barras ?? "").trim();
  const ubicacion = String(item?.CodigoUbicacion ?? "").trim();
  const precioNum = Number(item?.PrecioVenta);
  const tienePrecioValido = Number.isFinite(precioNum);
  const tieneUbicacionVisible = Boolean(mostrarUbicacion && ubicacion !== "");

  const codificado = useMemo(
    () => codificarCodigoBarras(codigo, cfg.anchoImprimibleMm, MODULO_MM),
    [codigo, cfg.anchoImprimibleMm]
  );

  const alturaBarrasMm = esRollo ? 10 : tieneUbicacionVisible ? 7.2 : 8.2;
  const alturaVistaUnidades = 32;
  const alturaBarraNormal = 29;

  return (
    <div
      style={{
        width: `${cfg.anchoMm}mm`,
        height: cfg.altoMm ? `${cfg.altoMm}mm` : "auto",
        padding: esRollo ? "2mm 2mm" : "1mm 2mm",
        backgroundColor: "#ffffff",
        color: "#000000",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        overflow: "hidden",
        fontFamily: "Arial, Helvetica, sans-serif",
        border: esPreview ? "1px dashed #cbd5e1" : "none",
      }}
    >
      {/* Cabecera: solo marca y precio (nunca se corta ni invade márgenes) */}
      <div
        style={{
          width: "100%",
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "1.5mm",
          lineHeight: 1.1,
          color: "#000000",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontWeight: 700,
            fontSize: "2.0mm",
            letterSpacing: "0.02em",
            whiteSpace: "nowrap",
          }}
        >
          Cerrajería JMG
        </span>
        {mostrarPrecio && tienePrecioValido && (
          <span
            style={{
              fontWeight: 800,
              fontSize: "2.3mm",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {formatMoney(precioNum)}
          </span>
        )}
      </div>

      {/* Nombre del producto (máximo 2 líneas) */}
      <div
        style={{
          width: "100%",
          textAlign: "center",
          fontWeight: 700,
          fontSize: "2.05mm",
          lineHeight: 1.12,
          color: "#000000",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          wordBreak: "break-word",
          marginTop: "0.3mm",
          marginBottom: "0.3mm",
        }}
      >
        {nombre}
      </div>

      {/* Código de barras SVG sin deformación + número legible + ubicación en línea separada */}
      {codificado.ok ? (
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flexShrink: 0,
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 ${codificado.totalModulos} ${alturaVistaUnidades}`}
            shapeRendering="crispEdges"
            preserveAspectRatio="none"
            style={{
              width: `${codificado.anchoMm}mm`,
              height: `${alturaBarrasMm}mm`,
              maxWidth: "none",
              display: "block",
              flexShrink: 0,
              backgroundColor: "#ffffff",
            }}
          >
            <rect
              x="0"
              y="0"
              width={codificado.totalModulos}
              height={alturaVistaUnidades}
              fill="#ffffff"
            />
            {codificado.barras.map((barra, idx) => (
              <rect
                key={idx}
                x={barra.x}
                y={0}
                width={barra.width}
                height={barra.esGuarda ? alturaVistaUnidades : alturaBarraNormal}
                fill="#000000"
              />
            ))}
          </svg>
          <div
            style={{
              fontFamily: "'Courier New', Courier, monospace",
              fontWeight: 700,
              fontSize: "2.05mm",
              lineHeight: 1.05,
              letterSpacing: "0.05em",
              color: "#000000",
              marginTop: "0.25mm",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {codificado.codigo}
          </div>
          {tieneUbicacionVisible && (
            <div
              style={{
                width: "100%",
                textAlign: "center",
                fontWeight: 700,
                fontSize: "1.9mm",
                lineHeight: 1.1,
                color: "#000000",
                marginTop: "0.2mm",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Ubic: {ubicacion}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            width: "100%",
            padding: "1mm",
            textAlign: "center",
            fontSize: "2.0mm",
            fontWeight: 700,
            color: "#be123c",
            backgroundColor: "#fff1f2",
            border: "0.2mm solid #fda4af",
            borderRadius: "1mm",
          }}
        >
          {codificado.mensaje}
        </div>
      )}
    </div>
  );
}
