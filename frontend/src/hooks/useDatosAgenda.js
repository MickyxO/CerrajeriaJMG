import { useContext } from "react";
import { AgendaContext } from "../context/agendaContext";

export function useDatosAgenda() {
  const ctx = useContext(AgendaContext);
  if (!ctx) {
    throw new Error("useDatosAgenda debe usarse dentro de <AgendaProvider>.");
  }
  return ctx;
}
