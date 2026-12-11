import { useEffect, useMemo, useRef, useState } from "react";
import { cajaService } from "../../../services/caja.service";
import { sumByKey } from "../utils/formatos";

export default function useCajaDatos() {
  const todayStr = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const [selectedDate, setSelectedDate] = useState(todayStr);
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

  const gananciaNeta = useMemo(() => {
    if (resumen?.ganancia_neta !== undefined && resumen?.ganancia_neta !== null) {
      return Number(resumen.ganancia_neta);
    }
    return ventasTotal - gastosTotal;
  }, [resumen, ventasTotal, gastosTotal]);

  const desgloseUnificado = useMemo(() => {
    const mapa = {};
    const ventasList = resumen?.ventas_desglose || [];
    const gastosList = resumen?.gastos_desglose || [];

    for (const v of ventasList) {
      const metodo = v.metodo_pago;
      if (!mapa[metodo]) mapa[metodo] = { metodo_pago: metodo, ingresos: 0, egresos: 0 };
      mapa[metodo].ingresos += Number(v.total_ventas || 0);
    }

    for (const g of gastosList) {
      const metodo = g.metodo_pago;
      if (!mapa[metodo]) mapa[metodo] = { metodo_pago: metodo, ingresos: 0, egresos: 0 };
      mapa[metodo].egresos += Number(g.total_gastos || 0);
    }

    return Object.values(mapa).map(item => ({
      ...item,
      gananciaNeta: item.ingresos - item.egresos
    })).sort((a, b) => b.gananciaNeta - a.gananciaNeta);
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
    gananciaNeta,
    desgloseUnificado,
  };
}
