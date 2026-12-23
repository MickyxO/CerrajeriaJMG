import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { sumByKey } from "../utils/formatos";

function normalizarFechaIso(valor) {
  if (typeof valor !== "string") return valor;
  const match = valor.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : valor;
}

export default function useCajaDatos() {
  const todayStr = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const [selectedDate, setSelectedDateRaw] = useState(todayStr);
  const setSelectedDate = useCallback((valor) => {
    setSelectedDateRaw((prev) => {
      const siguiente = typeof valor === "function" ? valor(prev) : valor;
      return normalizarFechaIso(siguiente);
    });
  }, []);
  const isToday = selectedDate === todayStr;

  const [fechasDisponibles, setFechasDisponibles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [estado, setEstado] = useState(null);
  const [cajaData, setCajaData] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [movimientos, setMovimientos] = useState([]);

  // Historial de Cortes de Caja
  const [cortesHistorial, setCortesHistorial] = useState([]);

  const didMountRef = useRef(false);

  async function refresh(nextDate = selectedDate) {
    const [estadoRes, resumenRes, movsRes, cortesRes] = await Promise.all([
      cajaService.getEstado({ fecha: nextDate }),
      cajaService.getResumen({ fecha: nextDate }),
      cajaService.getMovimientos({ fecha: nextDate }),
      cajaService.getCortes({ limit: 60 }),
    ]);
    setEstado(estadoRes?.estado || null);
    setCajaData(estadoRes?.data || null);
    setResumen(resumenRes?.data || null);
    setMovimientos(Array.isArray(movsRes?.data) ? movsRes.data : []);
    setCortesHistorial(Array.isArray(cortesRes?.data) ? cortesRes.data : []);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const fechasRes = await cajaService.getFechas({ limit: 60 });
        if (!cancelled) {
          setFechasDisponibles(Array.isArray(fechasRes?.data) ? fechasRes.data : []);
        }
        await refresh(selectedDate);
      } catch (e) {
        if (cancelled) return;
        setError(e?.message || "Error cargando caja");
      } finally {
        if (cancelled) return;
        setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    let cancelled = false;
    async function loadByDate() {
      setIsLoading(true);
      setError(null);
      try {
        await refresh(selectedDate);
      } catch (e) {
        if (cancelled) return;
        setError(e?.message || "Error cargando caja");
      } finally {
        if (cancelled) return;
        setIsLoading(false);
      }
    }
    loadByDate();
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const ventasTotal = useMemo(() => sumByKey(resumen?.ventas_desglose, "total_ventas"), [resumen]);
  const gastosTotal = useMemo(() => sumByKey(resumen?.gastos_desglose, "total_gastos"), [resumen]);
  const devolucionesTotal = useMemo(() => {
    if (resumen?.total_devoluciones !== undefined && resumen?.total_devoluciones !== null) {
      return Number(resumen.total_devoluciones);
    }
    return sumByKey(resumen?.devoluciones_desglose, "total_devoluciones");
  }, [resumen]);

  const ventasEfectivo = useMemo(() => {
    if (Number.isFinite(Number(resumen?.ventas_efectivo))) return Number(resumen.ventas_efectivo);
    const row = (resumen?.ventas_desglose || []).find((v) => v.metodo_pago === "Efectivo");
    return Number(row?.total_ventas ?? 0);
  }, [resumen]);

  const gastosEfectivo = useMemo(() => {
    if (Number.isFinite(Number(resumen?.gastos_efectivo))) return Number(resumen.gastos_efectivo);
    const row = (resumen?.gastos_desglose || []).find((g) => g.metodo_pago === "Efectivo");
    return Number(row?.total_gastos ?? 0);
  }, [resumen]);

  const efectivoEnCaja = useMemo(() => {
    if (cajaData?.MontoActual !== undefined && cajaData?.MontoActual !== null) {
      return Number(cajaData.MontoActual);
    }
    if (resumen?.efectivo_en_caja !== undefined && resumen?.efectivo_en_caja !== null) {
      return Number(resumen.efectivo_en_caja);
    }
    const mi = Number(cajaData?.MontoInicial ?? resumen?.monto_inicial ?? 0);
    return mi + ventasEfectivo - gastosEfectivo;
  }, [cajaData, resumen, ventasEfectivo, gastosEfectivo]);

  const ventasMenosGastos = useMemo(() => {
    if (resumen?.ganancia_neta !== undefined && resumen?.ganancia_neta !== null) {
      return Number(resumen.ganancia_neta);
    }
    return ventasTotal - devolucionesTotal - gastosTotal;
  }, [resumen, ventasTotal, devolucionesTotal, gastosTotal]);

  const desgloseUnificado = useMemo(() => {
    const mapa = {};
    const ventasList = Array.isArray(resumen?.ventas_desglose) ? resumen.ventas_desglose : [];
    const gastosList = Array.isArray(resumen?.gastos_desglose) ? resumen.gastos_desglose : [];
    const devolucionesList = Array.isArray(resumen?.devoluciones_desglose) ? resumen.devoluciones_desglose : [];

    const asegurar = (metodo) => {
      const key = metodo || "Otro";
      if (!mapa[key]) {
        mapa[key] = { metodo_pago: key, ventas: 0, gastos: 0, devoluciones: 0 };
      }
      return mapa[key];
    };

    for (const v of ventasList) {
      asegurar(v.metodo_pago).ventas += Number(v.total_ventas || 0);
    }

    for (const g of gastosList) {
      asegurar(g.metodo_pago).gastos += Number(g.total_gastos || 0);
    }

    for (const d of devolucionesList) {
      asegurar(d.metodo_pago).devoluciones += Number(d.total_devoluciones || 0);
    }

    return Object.values(mapa)
      .map((item) => ({
        ...item,
        queda: item.ventas - item.gastos - item.devoluciones,
      }))
      .sort((a, b) => b.queda - a.queda);
  }, [resumen]);

  return {
    todayStr,
    selectedDate,
    setSelectedDate,
    isToday,
    fechasDisponibles,
    isLoading,
    error,
    estado,
    cajaData,
    resumen,
    movimientos,
    cortesHistorial,
    refresh,
    efectivoEnCaja,
    ventasMenosGastos,
    desgloseUnificado,
  };
}
