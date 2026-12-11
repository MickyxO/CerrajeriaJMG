import { useCallback, useEffect } from "react";

export function useImpresionTicket({ successModal }) {
  // Impresión directa de Ticket Térmico POS
  const handlePrintTicket = useCallback(() => {
    document.body.classList.add("printing-pos-ticket");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("printing-pos-ticket");
    }, 500);
  }, []);

  // Atajo de teclado: Tecla 'P' para imprimir ticket cuando el modal de venta exitosa está abierto
  useEffect(() => {
    if (!successModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        handlePrintTicket();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [successModal, handlePrintTicket]);

  return { handlePrintTicket };
}
