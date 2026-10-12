import React, { useState, useEffect } from "react";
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
      className={`flex flex-col space-y-1.5 p-6 border-b border-slate-100 ${className}`}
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

// Formateador de moneda MXN
const formatMoney = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "$0.00";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(num);
};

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
  const [items, setItems] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStockEstancado = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await reportesService.getStockEstancado({
        minDias,
        limit,
        idCategoria,
        soloConStock,
      });

      if (response && response.success) {
        setItems(Array.isArray(response.data) ? response.data : []);
        setResumen(response.resumenFinanciero || null);
      } else {
        throw new Error(response?.error || "Error al obtener reporte de stock estancado");
      }
    } catch (err) {
      console.error("Error en InventarioReporte:", err);
      setError(err?.message || "No se pudo cargar el reporte de stock estancado.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const response = await reportesService.getStockEstancado({
          minDias,
          limit,
          idCategoria,
          soloConStock,
        });

        if (cancelled) return;

        if (response && response.success) {
          setItems(Array.isArray(response.data) ? response.data : []);
          setResumen(response.resumenFinanciero || null);
        } else {
          throw new Error(response?.error || "Error al obtener reporte de stock estancado");
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Error en InventarioReporte:", err);
        setError(err?.message || "No se pudo cargar el reporte de stock estancado.");
        setItems([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [minDias, limit, idCategoria, soloConStock]);

  const totalCapitalEstancado =
    resumen?.totalCapitalEstancado ??
    items.reduce((acc, item) => acc + (Number(item.capital_estancado) || 0), 0);

  const totalUnidades =
    resumen?.totalUnidadesEstancadas ??
    items.reduce((acc, item) => acc + (Number(item.stock_actual) || 0), 0);

  const itemsCriticos = items.filter(
    (item) => Number(item.capital_estancado) >= umbralAlerta
  ).length;

  return (
    <Card className="w-full bg-white shadow-sm border border-slate-200">
      {/* ENCABEZADO DE LA TARJETA */}
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-sm">
            <PackageX className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-slate-900 font-extrabold flex items-center gap-2">
              Productos con Menos Movimiento
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-200">
                Stock Estancado
              </span>
            </CardTitle>
            <CardDescription className="text-slate-400 mt-0.5">
              Capital retenido en almacén y días acumulados sin rotación de venta
            </CardDescription>
          </div>
        </div>

        {/* RESUMEN FINANCIERO / RECARGAR */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchStockEstancado}
            disabled={loading}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-transparent hover:border-slate-200 active:scale-95 disabled:opacity-50"
            title="Actualizar datos"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
          </button>

          {!loading && items.length > 0 && (
            <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200">
              <div className="text-right">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Capital Retenido
                </span>
                <span className="text-sm font-black text-rose-600 flex items-center justify-end gap-1">
                  <Coins className="h-4 w-4 text-rose-500" />
                  {formatMoney(totalCapitalEstancado)}
                </span>
              </div>
              <div className="h-7 w-px bg-slate-200" />
              <div className="text-left">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Críticos
                </span>
                <span className="text-xs font-bold text-slate-700">
                  {itemsCriticos} de {items.length} (&gt; {formatMoney(umbralAlerta)})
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
          <div className="m-5 p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-xs font-semibold flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={fetchStockEstancado}
              className="text-xs font-bold underline hover:text-rose-900 cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* 2. ESTADO DE CARGA: SPINNER & SKELETON */}
        {loading ? (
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
              Sin Stock Estancado
            </h4>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              Todos los productos registrados tienen rotación activa o no hay existencias inmovilizadas.
            </p>
          </div>
        ) : (
          <div>
            {/* VISTA MÓVIL: TARJETAS RESPONSIVAS (< md) - NUNCA SE RECORTA */}
            <div className="md:hidden divide-y divide-slate-100 bg-white">
              {items.map((item, idx) => {
                const capital = Number(item.capital_estancado || 0);
                const esCritico = capital >= umbralAlerta;
                const esNunca = String(item.dias_sin_rotacion).toLowerCase() === "nunca";
                const diasNumero = !esNunca ? Number(item.dias_sin_rotacion) : null;

                return (
                  <div
                    key={item.id_item}
                    className="p-4 space-y-3 transition-colors hover:bg-slate-50/80"
                  >
                    {/* Fila superior: Nombre, Categoría y Badge Días sin Venta */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                            esCritico
                              ? "bg-rose-50 text-rose-600 border-rose-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          <KeyRound className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 truncate">
                            {item.producto}
                          </h4>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {item.categoria || "Sin categoría"} • #{item.id_item}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {esNunca ? (
                          <Badge variant="purple">Nunca vendido</Badge>
                        ) : diasNumero >= 180 ? (
                          <Badge variant="danger">{item.dias_sin_rotacion} días</Badge>
                        ) : diasNumero >= 90 ? (
                          <Badge variant="warning">{item.dias_sin_rotacion} días</Badge>
                        ) : (
                          <Badge variant="info">{item.dias_sin_rotacion} días</Badge>
                        )}
                      </div>
                    </div>

                    {/* Fila media: Métricas financieras en pill boxes */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100 text-xs">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Stock Físico
                        </span>
                        <span className="font-black text-slate-800 text-xs">
                          {item.stock_actual} pzas{" "}
                          <span className="text-[10px] text-slate-400 font-medium">
                            (@{formatMoney(item.costo_referencia)})
                          </span>
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase">
                          Capital Retenido
                        </span>
                        <span
                          className={`font-black text-xs ${
                            esCritico ? "text-rose-600" : "text-slate-800"
                          }`}
                        >
                          {formatMoney(capital)}
                        </span>
                      </div>
                    </div>

                    {/* Fila inferior: Última venta y botón Ver Detalle */}
                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <span className="text-[11px] text-slate-400 font-medium">
                        {item.ultima_fecha_venta
                          ? `Última venta: ${new Date(item.ultima_fecha_venta).toLocaleDateString("es-MX")}`
                          : "Sin registro de venta previa"}
                      </span>
                      {onSelectItem && (
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.id_item)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs active:scale-95"
                        >
                          <span>Ver detalle</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* VISTA DESKTOP: TABLA HORIZONTAL AMPLIA (≥ md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider">
                    <th className="py-3.5 px-4 text-center">#</th>
                    <th className="py-3.5 px-5">Producto & Categoría</th>
                    <th className="py-3.5 px-4 text-center">Stock Actual</th>
                    <th className="py-3.5 px-4 text-right">Costo Unitario</th>
                    <th className="py-3.5 px-5 text-right">Capital Inmovilizado</th>
                    <th className="py-3.5 px-5 text-center">Días sin Rotación</th>
                    <th className="py-3.5 px-4 text-center">Última Venta</th>
                    {onSelectItem && <th className="py-3.5 px-4 text-center">Acción</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => {
                    const capital = Number(item.capital_estancado || 0);
                    const esCritico = capital >= umbralAlerta;
                    const esNunca = String(item.dias_sin_rotacion).toLowerCase() === "nunca";
                    const diasNumero = !esNunca ? Number(item.dias_sin_rotacion) : null;

                    return (
                      <tr
                        key={item.id_item}
                        className="group transition-colors hover:bg-slate-50/90"
                      >
                        {/* 1. INDEX */}
                        <td className="py-4 px-4 text-center font-bold text-slate-400 text-xs">
                          #{idx + 1}
                        </td>

                        {/* 2. PRODUCTO */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                                esCritico
                                  ? "bg-rose-50 text-rose-600 border-rose-200 group-hover:bg-rose-100/80"
                                  : "bg-slate-100 text-slate-600 border-slate-200 group-hover:bg-slate-200/70"
                              }`}
                            >
                              <KeyRound className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 max-w-[280px]">
                              <span className="font-bold text-slate-900 block truncate group-hover:text-blue-600 transition-colors">
                                {item.producto}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500">
                                <span className="font-semibold text-slate-600">
                                  {item.categoria || "Sin categoría"}
                                </span>
                                <span>•</span>
                                <span className="text-slate-400">ID #{item.id_item}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 3. STOCK ACTUAL */}
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-100 text-slate-800 font-extrabold text-sm border border-slate-200 group-hover:border-slate-300">
                            {item.stock_actual}
                            <span className="text-[11px] font-semibold text-slate-500">
                              pzas
                            </span>
                          </span>
                        </td>

                        {/* 4. COSTO UNITARIO */}
                        <td className="py-4 px-4 text-right font-semibold text-slate-600 text-xs">
                          {formatMoney(item.costo_referencia)}
                        </td>

                        {/* 5. CAPITAL INMOVILIZADO */}
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex flex-col items-end">
                            {esCritico ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-black text-sm border border-rose-200 shadow-2xs">
                                <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                                {formatMoney(capital)}
                              </span>
                            ) : (
                              <span className="font-extrabold text-slate-800 text-sm">
                                {formatMoney(capital)}
                              </span>
                            )}
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {esCritico ? `Alerta > ${formatMoney(umbralAlerta)}` : "Normal"}
                            </span>
                          </div>
                        </td>

                        {/* 6. DÍAS SIN ROTACIÓN */}
                        <td className="py-4 px-5 text-center">
                          {esNunca ? (
                            <Badge variant="purple">
                              <AlertTriangle className="h-3.5 w-3.5 text-purple-600" />
                              Nunca vendido
                            </Badge>
                          ) : diasNumero >= 180 ? (
                            <Badge variant="danger">
                              <Clock className="h-3.5 w-3.5 text-rose-600" />
                              {item.dias_sin_rotacion} días
                            </Badge>
                          ) : diasNumero >= 90 ? (
                            <Badge variant="warning">
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                              {item.dias_sin_rotacion} días
                            </Badge>
                          ) : (
                            <Badge variant="info">
                              <Clock className="h-3.5 w-3.5 text-blue-600" />
                              {item.dias_sin_rotacion} días
                            </Badge>
                          )}
                        </td>

                        {/* 7. ÚLTIMA VENTA */}
                        <td className="py-4 px-4 text-center text-xs text-slate-500 font-medium">
                          {item.ultima_fecha_venta
                            ? new Date(item.ultima_fecha_venta).toLocaleDateString("es-MX", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })
                            : "-"}
                        </td>

                        {/* 8. ACCIÓN */}
                        {onSelectItem && (
                          <td className="py-4 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item.id_item)}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs active:scale-95"
                            >
                              <span>Ver</span>
                              <ChevronRight className="h-3 w-3" />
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
        {!loading && items.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50/75 border-t border-slate-200 text-xs text-slate-500 gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-rose-500" />
              <span className="font-medium text-slate-600">
                Mostrando {items.length} productos con capital inmovilizado
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Total Piezas: <strong className="text-slate-800">{totalUnidades}</strong></span>
              <span>•</span>
              <span>Retención Total: <strong className="text-rose-600">{formatMoney(totalCapitalEstancado)}</strong></span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
