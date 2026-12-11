import { useMemo, useState } from "react";

export default function useCajaListados({ movimientos, cortesHistorial }) {
  const [activeTab, setActiveTab] = useState("MOVIMIENTOS"); // 'MOVIMIENTOS' | 'CORTES'
  const [corteModal, setCorteModal] = useState(null); // Detalle / Ficha de corte
  const [filtroCortes, setFiltroCortes] = useState(""); // Buscador en cortes

  // Filtro de Movimientos: TODOS | ENTRADA | SALIDA
  const [filtro, setFiltro] = useState("TODOS");

  const movimientosFiltrados = useMemo(() => {
    const list = Array.isArray(movimientos) ? movimientos : [];
    if (filtro === "ENTRADA") return list.filter((m) => m?.tipo === "ENTRADA");
    if (filtro === "SALIDA") return list.filter((m) => m?.tipo === "SALIDA");
    return list;
  }, [movimientos, filtro]);

  const cortesFiltrados = useMemo(() => {
    if (!filtroCortes.trim()) return cortesHistorial;
    const q = filtroCortes.toLowerCase().trim();
    return cortesHistorial.filter((c) => {
      const idMatch = String(c?.id_caja || "").includes(q);
      const fechaMatch = String(c?.fecha_apertura || "").includes(q);
      const userApertura = String(c?.usuario_apertura_nombre || "").toLowerCase();
      const userCierre = String(c?.usuario_cierre_nombre || "").toLowerCase();
      return idMatch || fechaMatch || userApertura.includes(q) || userCierre.includes(q);
    });
  }, [cortesHistorial, filtroCortes]);

  return {
    activeTab,
    setActiveTab,
    corteModal,
    setCorteModal,
    filtroCortes,
    setFiltroCortes,
    filtro,
    setFiltro,
    movimientosFiltrados,
    cortesFiltrados,
  };
}
