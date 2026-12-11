import { useEffect, useMemo, useState } from "react";
import { ventasService } from "../../../services/ventas.service";
import { toDateInputValue } from "../utils/formatos";
import { normalizeVenta } from "../utils/normalizar";

export default function useVentasLista() {
  const today = useMemo(() => new Date(), []);
  const [fechaInicio, setFechaInicio] = useState(() => toDateInputValue(today));
  const [fechaFin, setFechaFin] = useState(() => toDateInputValue(today));

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS"); // 'TODOS', 'COMPLETADA', 'ANULADA'
  const [filtroMetodo, setFiltroMetodo] = useState("TODOS");

  const [ventasRaw, setVentasRaw] = useState([]);

  async function loadVentas() {
    setIsLoading(true);
    setError(null);
    try {
      const rawQuery = searchQuery.trim();

      // Si el usuario busca por folio específico (#123 o 123)
      if (/^#?\d+$/.test(rawQuery)) {
        const id = Number(rawQuery.replace(/^#/, ""));
        if (Number.isInteger(id) && id > 0) {
          const venta = await ventasService.getVenta(id);
          setVentasRaw(venta ? [venta] : []);
          return;
        }
      }

      const res = await ventasService.getVentas({
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
      });
      setVentasRaw(Array.isArray(res) ? res : []);
    } catch (e) {
      setError(e?.message || "Error al cargar tickets de venta");
      setVentasRaw([]);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadVentas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fechaInicio, fechaFin]);

  // Filtrado reactivo en memoria
  const ventas = useMemo(() => {
    const list = (Array.isArray(ventasRaw) ? ventasRaw : []).map(normalizeVenta);
    const q = searchQuery.trim().toLowerCase();

    return list.filter((v) => {
      // Filtro de texto (folio, concepto, vendedor o cliente)
      if (q && !/^#?\d+$/.test(q)) {
        const concepto = (v.Concepto || "").toLowerCase();
        const vendedor = (v.Vendedor || "").toLowerCase();
        const cliente = (v.NombreCliente || "").toLowerCase();
        if (!concepto.includes(q) && !vendedor.includes(q) && !cliente.includes(q)) return false;
      }

      // Filtro de estado
      const isAnulada =
        (v.Notas && String(v.Notas).includes("[ANULADA]")) ||
        String(v.Estado).toUpperCase() === "ANULADA" ||
        Number(v.Total) === 0;

      if (filtroEstado === "COMPLETADA" && isAnulada) return false;
      if (filtroEstado === "ANULADA" && !isAnulada) return false;

      // Filtro de método de pago
      if (filtroMetodo !== "TODOS") {
        const metodo = (v.MetodoPago || "").toLowerCase();
        if (metodo !== filtroMetodo.toLowerCase()) return false;
      }

      return true;
    });
  }, [ventasRaw, searchQuery, filtroEstado, filtroMetodo]);

  // Métricas rápidas de los tickets filtrados
  const metricas = useMemo(() => {
    let totalFacturado = 0;
    let totalAnulado = 0;
    let countCompletadas = 0;
    let countAnuladas = 0;

    ventas.forEach((v) => {
      const isAnulada =
        (v.Notas && String(v.Notas).includes("[ANULADA]")) ||
        String(v.Estado).toUpperCase() === "ANULADA" ||
        Number(v.Total) === 0;

      if (isAnulada) {
        countAnuladas++;
        totalAnulado += Number(v.Total || 0);
      } else {
        countCompletadas++;
        totalFacturado += Number(v.Total || 0);
      }
    });

    return {
      totalTickets: ventas.length,
      countCompletadas,
      countAnuladas,
      totalFacturado,
      totalAnulado,
    };
  }, [ventas]);


  function setRangeHoy() {
    const v = toDateInputValue(new Date());
    setFechaInicio(v);
    setFechaFin(v);
  }

  function setRange7Dias() {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 6);
    setFechaInicio(toDateInputValue(start));
    setFechaFin(toDateInputValue(end));
  }

  function setRangeMes() {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    setFechaInicio(toDateInputValue(start));
    setFechaFin(toDateInputValue(end));
  }

  return {
    fechaInicio,
    setFechaInicio,
    fechaFin,
    setFechaFin,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    filtroEstado,
    setFiltroEstado,
    filtroMetodo,
    setFiltroMetodo,
    ventas,
    metricas,
    loadVentas,
    setRangeHoy,
    setRange7Dias,
    setRangeMes,
  };
}
