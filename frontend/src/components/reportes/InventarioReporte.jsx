import React, { useState, useEffect, useRef } from "react";
import {
  PackageX,
  AlertTriangle,
  Clock,
  KeyRound,
  Coins,
  PackageOpen,
  ShieldAlert,
  Loader2,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { reportesService } from "../../services/reportes.service";
import { formatMoney } from "../../utils/formato";
import Select from "../common/Select";

const FILTRO_MIN_DIAS_OPTIONS = [
  { value: 90, label: "90 días o más" },
  { value: 180, label: "180 días o más" },
  { value: 30, label: "30 días o más" },
  { value: 0, label: "Todos" },
];

function tieneCostoProducto(item) {
  const costo = item?.costo_referencia;
  return costo !== null && costo !== undefined && Number.isFinite(Number(costo)) && Number(costo) > 0;
}

function resolverBadgeRotacion(diasSinRotacion) {
  const esNunca = String(diasSinRotacion).toLowerCase() === "nunca";
  if (esNunca) {
    return {
      variant: "purple",
      texto: "Nunca vendido",
      esNunca: true,
      claseIcono: "text-purple-600",
    };
  }
  const diasNumero = Number(diasSinRotacion);
  if (diasNumero >= 180) {
    return {
      variant: "danger",
      texto: `${diasSinRotacion} días`,
      esNunca: false,
      claseIcono: "text-rose-600",
    };
  }
  if (diasNumero >= 90) {
    return {
      variant: "warning",
      texto: `${diasSinRotacion} días`,
      esNunca: false,
      claseIcono: "text-amber-600",
    };
  }
  return {
    variant: "info",
    texto: `${diasSinRotacion} días`,
    esNunca: false,
    claseIcono: "text-blue-600",
  };
}

function formatFechaUltimaVenta(fecha) {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function BadgeExistenciasStock({ stockActual }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 font-extrabold text-sm border border-slate-200 whitespace-nowrap">
      {stockActual}
      <span className="text-xs font-semibold text-slate-500">pzas</span>
    </span>
  );
}

function BloqueDineroDetenido({ item, umbralAlerta, align = "right" }) {
  const tieneCosto = tieneCostoProducto(item);
  const capital = tieneCosto ? Number(item.capital_estancado || 0) : null;
  const esCritico = tieneCosto && capital >= umbralAlerta;
  const alineacion = align === "right" ? "items-end text-right" : "items-start text-left";

  if (!tieneCosto) {
    return (
      <span className="font-semibold text-slate-400 text-xs whitespace-nowrap">
        Sin costo
      </span>
    );
  }

  return (
    <div className={`inline-flex flex-col ${alineacion}`}>
      {esCritico ? (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-600 font-black text-sm border border-rose-200 shadow-2xs whitespace-nowrap">
          <ShieldAlert className="h-3.5 w-3.5 text-rose-500 shrink-0" />
          {formatMoney(capital)}
        </span>
      ) : (
        <span className="font-extrabold text-slate-800 text-sm whitespace-nowrap">
          {formatMoney(capital)}
        </span>
      )}
      <span className="text-xs font-medium text-slate-500 mt-0.5 whitespace-nowrap">
        Costo: {formatMoney(item.costo_referencia)} c/u
      </span>
      {esCritico && (
        <span className="text-xs font-semibold text-rose-600 whitespace-nowrap">
          Alerta &gt; {formatMoney(umbralAlerta)}
        </span>
      )}
    </div>
  );
}

function EstadoRotacion({ diasSinRotacion, ultimaFechaVenta, align = "center" }) {
  const badgeRotacion = resolverBadgeRotacion(diasSinRotacion);
  const fechaFormateada = badgeRotacion.esNunca ? null : formatFechaUltimaVenta(ultimaFechaVenta);
  const alineacion =
    align === "left"
      ? "items-start text-left"
      : align === "right"
      ? "items-end text-right"
      : "items-center text-center";

  return (
    <div className={`inline-flex flex-col gap-1 ${alineacion}`}>
      <Badge variant={badgeRotacion.variant} className="whitespace-nowrap">
        {badgeRotacion.esNunca ? (
          <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${badgeRotacion.claseIcono}`} />
        ) : (
          <Clock className={`h-3.5 w-3.5 shrink-0 ${badgeRotacion.claseIcono}`} />
        )}
        {badgeRotacion.texto}
      </Badge>
      {fechaFormateada && (
        <span className="text-xs text-slate-500 font-medium whitespace-nowrap">
          {fechaFormateada}
        </span>
      )}
    </div>
  );
}

// ============================================================================
// COMPONENTES ESTILO SHADCN/UI (Card Primitives & Badge)
// ============================================================================

export function Card({ className = "", children, ...props }) {
  return (
    <div
      className={`rounded-3xl border border-slate-200 bg-white shadow-sm transition-all text-slate-900 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = "", children, ...props }) {
  return (
    <div
      className={`flex flex-col p-4 sm:p-6 border-b border-slate-100 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className = "", children, ...props }) {
  return (
    <h3
      className={`text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className = "", children, ...props }) {
  return (
    <p className={`text-xs text-slate-400 font-medium ${className}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className = "", children, ...props }) {
  return (
    <div className={`p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function Badge({ variant = "default", className = "", children, ...props }) {
  const variantStyles = {
    default: "bg-slate-100 text-slate-800 border-slate-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200 font-bold",
    warning: "bg-amber-50 text-amber-700 border-amber-200 font-bold",
    info: "bg-blue-50 text-blue-700 border-blue-200 font-bold",
    purple: "bg-purple-50 text-purple-700 border-purple-200 font-bold",
  };

  const style = variantStyles[variant] || variantStyles.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}


// ============================================================================
// COMPONENTE PRINCIPAL: InventarioReporte (Dinámico con useEffect & apiRequest)
// ============================================================================

export default function InventarioReporte({
  minDias,
  limit = 20,
  idCategoria,
  soloConStock = true,
  umbralAlerta = 2500,
  onSelectItem,
}) {
  const [selectedMinDias, setSelectedMinDias] = useState(
    minDias !== undefined && minDias !== null ? Number(minDias) : 90
  );
  const [items, setItems] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  const fetchStockEstancado = async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const response = await reportesService.getStockEstancado({
        minDias: selectedMinDias,
        limit,
        idCategoria,
        soloConStock,
      });

      if (requestId !== requestIdRef.current) return;

      if (response && response.success) {
        setItems(Array.isArray(response.data) ? response.data : []);
        setResumen(response.resumenFinanciero || null);
      } else {
        throw new Error(response?.error || "Error al obtener reporte de stock estancado");
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      console.error("Error en InventarioReporte:", err);
      setError(err?.message || "No se pudo cargar el reporte de stock estancado.");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestIdRef.current;

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const response = await reportesService.getStockEstancado({
          minDias: selectedMinDias,
          limit,
          idCategoria,
          soloConStock,
        });

        if (cancelled || requestId !== requestIdRef.current) return;

        if (response && response.success) {
          setItems(Array.isArray(response.data) ? response.data : []);
          setResumen(response.resumenFinanciero || null);
        } else {
          throw new Error(response?.error || "Error al obtener reporte de stock estancado");
        }
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        console.error("Error en InventarioReporte:", err);
        setError(err?.message || "No se pudo cargar el reporte de stock estancado.");
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [selectedMinDias, limit, idCategoria, soloConStock]);

  const totalProductos =
    resumen?.totalProductos !== undefined ? Number(resumen.totalProductos) : items.length;
  const productosSinCosto =
    resumen?.productosSinCosto !== undefined
      ? Number(resumen.productosSinCosto)
      : items.filter((item) => !tieneCostoProducto(item)).length;
  const productosConCosto = Math.max(0, totalProductos - productosSinCosto);

  const totalCapitalEstancado =
    resumen?.totalCapitalEstancado !== undefined
      ? Number(resumen.totalCapitalEstancado)
      : items.reduce((acc, item) => acc + (tieneCostoProducto(item) ? Number(item.capital_estancado || 0) : 0), 0);

  const totalUnidades =
    resumen?.totalUnidadesEstancadas !== undefined
      ? Number(resumen.totalUnidadesEstancadas)
      : items.reduce((acc, item) => acc + (Number(item.stock_actual) || 0), 0);

  const textoCoberturaCosto =
    productosSinCosto > 0
      ? `solo ${productosConCosto} de ${totalProductos} productos tienen costo`
      : `${totalProductos} de ${totalProductos} productos tienen costo`;

  const textoDineroDetenido =
    totalProductos > 0 && productosConCosto === 0 ? "Sin costos" : formatMoney(totalCapitalEstancado);
  const claseDineroDetenido =
    totalProductos > 0 && productosConCosto === 0 ? "text-slate-400" : "text-rose-600";

  const mostrandoCargaInicial = loading && items.length === 0;
  const actualizando = loading && items.length > 0;

  return (
    <Card className="w-full bg-white shadow-sm border border-slate-200">
      {/* ENCABEZADO DE LA TARJETA */}
      <CardHeader className="sm:flex-row sm:flex-wrap sm:items-start xl:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1 basis-[280px]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-sm">
            <PackageX className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-slate-900 font-extrabold flex items-center gap-2 flex-wrap">
              Productos con Menos Movimiento
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
                Stock Estancado
              </span>
            </CardTitle>
            <CardDescription className="text-slate-400 mt-0.5">
              No depende del periodo elegido arriba. Cuenta todo el inventario activo con existencias.
            </CardDescription>
          </div>
        </div>

        {/* FILTRO, RESUMEN GLOBAL Y RECARGAR */}
        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <div className="w-44 max-w-full">
            <Select
              value={selectedMinDias}
              onValueChange={(val) => setSelectedMinDias(Number(val))}
              options={FILTRO_MIN_DIAS_OPTIONS}
              size="md"
              placeholder="Antigüedad"
            />
          </div>

          <button
            type="button"
            onClick={fetchStockEstancado}
            disabled={loading}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-transparent hover:border-slate-200 active:scale-95 disabled:opacity-50"
            title="Actualizar datos"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
          </button>

          {totalProductos > 0 && (
            <div className="flex flex-wrap items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 max-w-full">
              <div className="text-right">
                <span className="block text-[11px] font-black text-slate-400 uppercase tracking-wider">
                  Dinero detenido
                </span>
                <span className={`text-sm font-black flex items-center justify-end gap-1 whitespace-nowrap ${claseDineroDetenido}`}>
                  <Coins className={`h-4 w-4 shrink-0 ${totalProductos > 0 && productosConCosto === 0 ? "text-slate-400" : "text-rose-500"}`} />
                  {textoDineroDetenido}
                </span>
                <span className="block text-[11px] font-semibold text-slate-500">
                  {textoCoberturaCosto}
                </span>
              </div>
              <div className="h-9 w-px bg-slate-200" />
              <div className="text-left">
                <span className="block text-[11px] font-black text-slate-400 uppercase tracking-wider">
                  Piezas
                </span>
                <span className="text-sm font-black text-slate-800 whitespace-nowrap">
                  {totalUnidades}
                </span>
              </div>
            </div>
          )}
        </div>
      </CardHeader>

      {/* CONTENIDO DE LA TARJETA */}
      <CardContent className="p-0">
        {/* 1. ESTADO DE ERROR */}
        {error && (
          <div className="m-5 p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-xs font-semibold flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={fetchStockEstancado}
              className="text-xs font-bold underline hover:text-rose-900 cursor-pointer whitespace-nowrap"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* 2. ESTADO DE CARGA: SPINNER & SKELETON */}
        {mostrandoCargaInicial ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Loader2 className="h-8 w-8 text-blue-600 animate-spin mb-3" />
            <h4 className="text-sm font-bold text-slate-700">Analizando rotación de inventario...</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Consultando ventas históricas y evaluando capital retenido en base de datos.
            </p>
          </div>
        ) : items.length === 0 ? (
          /* 3. EMPTY STATE ILUSTRADO (Regla AI_RULES) */
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-slate-50/50">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3 border border-slate-200 shadow-2xs">
              <PackageOpen className="h-7 w-7 text-slate-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              {selectedMinDias === 0
                ? "Sin productos activos con existencias"
                : `Sin productos con ${selectedMinDias} días o más sin venta`}
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              {selectedMinDias === 0
                ? "No hay productos físicos activos con stock disponible para mostrar."
                : "Prueba con un periodo menor o elige «Todos» para revisar todo el inventario activo."}
            </p>
          </div>
        ) : (
          <div className={actualizando ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {/* VISTA TARJETAS (< xl, 2 columnas desde md) */}
            <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-slate-50/40">
              {items.map((item, idx) => {
                const tieneCosto = tieneCostoProducto(item);
                const capital = tieneCosto ? Number(item.capital_estancado || 0) : null;
                const esCritico = tieneCosto && capital >= umbralAlerta;
                const categoria = item.categoria || "Sin categoría";

                return (
                  <div
                    key={item.id_item}
                    className={`rounded-2xl border bg-white p-4 flex flex-col justify-between gap-3 transition-colors hover:bg-slate-50/80 ${
                      esCritico ? "border-rose-200/80" : "border-slate-200"
                    }`}
                  >
                    {/* Fila superior: Número, Nombre y Categoría */}
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                          esCritico
                            ? "bg-rose-50 text-rose-600 border-rose-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4
                          className="font-bold text-sm text-slate-900 line-clamp-2 break-words"
                          title={item.producto}
                        >
                          <span className="text-slate-400 font-bold mr-1.5">#{idx + 1}</span>
                          {item.producto}
                        </h4>
                        <p
                          className="text-xs font-medium text-slate-500 line-clamp-2 break-words mt-0.5"
                          title={`${categoria} • ID #${item.id_item}`}
                        >
                          <span className="text-slate-600">{categoria}</span>
                          <span className="mx-1 text-slate-400">•</span>
                          <span className="text-slate-400 whitespace-nowrap">
                            ID #{item.id_item}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Fila media: Existencias y Dinero detenido */}
                    <div className="flex flex-wrap items-start justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <div>
                        <span className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Existencias
                        </span>
                        <BadgeExistenciasStock stockActual={item.stock_actual} />
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Dinero detenido
                        </span>
                        <BloqueDineroDetenido
                          item={item}
                          umbralAlerta={umbralAlerta}
                          align="right"
                        />
                      </div>
                    </div>

                    {/* Fila inferior: Sin venderse y botón Ver */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <EstadoRotacion
                        diasSinRotacion={item.dias_sin_rotacion}
                        ultimaFechaVenta={item.ultima_fecha_venta}
                        align="left"
                      />
                      {onSelectItem && (
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.id_item)}
                          className="inline-flex min-h-[44px] items-center gap-1 px-3.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs whitespace-nowrap active:scale-95"
                        >
                          <span>Ver</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* VISTA DESKTOP: TABLA (≥ xl) */}
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-xs font-black uppercase tracking-wide">
                    <th className="py-3.5 px-3">Producto y categoría</th>
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Existencias</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Dinero detenido</th>
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Sin venderse</th>
                    {onSelectItem && (
                      <th className="py-3.5 px-3 text-center whitespace-nowrap">Acción</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => {
                    const tieneCosto = tieneCostoProducto(item);
                    const capital = tieneCosto ? Number(item.capital_estancado || 0) : null;
                    const esCritico = tieneCosto && capital >= umbralAlerta;
                    const categoria = item.categoria || "Sin categoría";

                    return (
                      <tr
                        key={item.id_item}
                        className="group transition-colors hover:bg-slate-50/90"
                      >
                        {/* 1. PRODUCTO Y CATEGORÍA (con número de fila en gris) */}
                        <td className="py-3.5 px-3 min-w-0">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors mt-0.5 ${
                                esCritico
                                  ? "bg-rose-50 text-rose-600 border-rose-200 group-hover:bg-rose-100/80"
                                  : "bg-slate-100 text-slate-600 border-slate-200 group-hover:bg-slate-200/70"
                              }`}
                            >
                              <KeyRound className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 max-w-[300px] 2xl:max-w-[380px]">
                              <div
                                className="font-bold text-sm text-slate-900 line-clamp-2 break-words group-hover:text-blue-600 transition-colors"
                                title={item.producto}
                              >
                                <span className="text-slate-400 font-bold mr-1.5">#{idx + 1}</span>
                                {item.producto}
                              </div>
                              <div
                                className="mt-0.5 text-xs text-slate-500 line-clamp-2 break-words"
                                title={`${categoria} • ID #${item.id_item}`}
                              >
                                <span className="font-semibold text-slate-600">{categoria}</span>
                                <span className="mx-1 text-slate-400">•</span>
                                <span className="text-slate-400 whitespace-nowrap">
                                  ID #{item.id_item}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. EXISTENCIAS */}
                        <td className="py-3.5 px-3 text-center">
                          <BadgeExistenciasStock stockActual={item.stock_actual} />
                        </td>

                        {/* 3. DINERO DETENIDO + COSTO UNITARIO O SIN COSTO */}
                        <td className="py-3.5 px-3 text-right">
                          <BloqueDineroDetenido
                            item={item}
                            umbralAlerta={umbralAlerta}
                            align="right"
                          />
                        </td>

                        {/* 4. SIN VENDERSE + FECHA DE ÚLTIMA VENTA */}
                        <td className="py-3.5 px-3 text-center">
                          <EstadoRotacion
                            diasSinRotacion={item.dias_sin_rotacion}
                            ultimaFechaVenta={item.ultima_fecha_venta}
                            align="center"
                          />
                        </td>

                        {/* 5. ACCIÓN */}
                        {onSelectItem && (
                          <td className="py-3.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item.id_item)}
                              className="inline-flex min-h-[32px] items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs whitespace-nowrap active:scale-95"
                            >
                              <span>Ver</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PIE DE TABLA INFORMATIVO */}
        {items.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-slate-50/75 border-t border-slate-200 text-xs text-slate-500 gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 shrink-0 rounded-full bg-rose-500" />
              <span className="font-medium text-slate-600">
                Mostrando {items.length} de {totalProductos} productos
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-500">
              <span className="whitespace-nowrap">
                Piezas: <strong className="text-slate-800">{totalUnidades}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="whitespace-nowrap">
                Dinero detenido:{" "}
                <strong className={claseDineroDetenido}>{textoDineroDetenido}</strong>
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
