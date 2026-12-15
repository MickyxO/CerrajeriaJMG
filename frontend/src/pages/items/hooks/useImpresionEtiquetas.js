import { useCallback, useEffect, useState } from "react";

const STYLE_ELEMENT_ID = "jmg-etiquetas-page-style";

function limpiarDomImpresionEtiquetas() {
  document.body.classList.remove(
    "printing-etiquetas",
    "printing-etiquetas-50x25",
    "printing-etiquetas-58mm"
  );
  const styleEl = document.getElementById(STYLE_ELEMENT_ID);
  if (styleEl) {
    styleEl.remove();
  }
}

export function useImpresionEtiquetas() {
  const [trabajoImpresion, setTrabajoImpresion] = useState(null);

  const imprimirEtiquetas = useCallback(({ itemsConCantidad, formato, mostrarPrecio, mostrarUbicacion }) => {
    const etiquetas = [];
    for (const entry of itemsConCantidad || []) {
      const cantidad = Math.max(0, Math.min(100, parseInt(entry.cantidad, 10) || 0));
      for (let i = 0; i < cantidad; i++) {
        etiquetas.push(entry.item);
      }
    }

    if (etiquetas.length === 0) return false;

    setTrabajoImpresion({
      id: Date.now(),
      etiquetas,
      formato,
      mostrarPrecio: Boolean(mostrarPrecio),
      mostrarUbicacion: Boolean(mostrarUbicacion),
    });
    return true;
  }, []);

  useEffect(() => {
    if (!trabajoImpresion) return undefined;

    const esRollo = trabajoImpresion.formato === "rollo_58mm";
    const pageRule = esRollo
      ? "@media print { @page { size: auto; margin: 0; } }"
      : "@media print { @page { size: 50mm 25mm; margin: 0; } }";

    let styleEl = document.getElementById(STYLE_ELEMENT_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = STYLE_ELEMENT_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = pageRule;

    document.body.classList.add(
      "printing-etiquetas",
      esRollo ? "printing-etiquetas-58mm" : "printing-etiquetas-50x25"
    );

    const handleAfterPrint = () => {
      limpiarDomImpresionEtiquetas();
      setTrabajoImpresion(null);
    };

    window.addEventListener("afterprint", handleAfterPrint, { once: true });

    const rafId = window.requestAnimationFrame(() => {
      window.print();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("afterprint", handleAfterPrint);
      limpiarDomImpresionEtiquetas();
    };
  }, [trabajoImpresion]);

  return {
    trabajoImpresion,
    imprimirEtiquetas,
  };
}
