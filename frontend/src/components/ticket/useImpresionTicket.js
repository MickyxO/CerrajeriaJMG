import { useCallback, useEffect } from "react";

// Impresión directa del ticket térmico (#printable-pos-ticket). Las reglas @media print viven en index.css.
// atajoP: si es true, la tecla "P" imprime el ticket (p. ej. con el modal de venta exitosa abierto).
export function useImpresionTicket({ atajoP = false } = {}) {
  const handlePrintTicket = useCallback(() => {
    document.body.classList.add("printing-pos-ticket");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("printing-pos-ticket");
    }, 500);
  }, []);

  useEffect(() => {
    if (!atajoP) return;
    const handleKeyDown = (e) => {
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        handlePrintTicket();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [atajoP, handlePrintTicket]);

  return { handlePrintTicket };
}
