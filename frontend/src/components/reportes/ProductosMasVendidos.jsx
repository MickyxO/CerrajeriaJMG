import React, { useMemo } from "react";
import {
  TrendingUp,
  Crown,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Coins,
  ShoppingBag,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "./InventarioReporte";
import { formatMoney } from "../../utils/formato";

const ORDEN_BADGE_LABELS = {
  ingresos: "Líderes en Dinero",
  unidades: "Líderes en Piezas",
};

function calcPorcentajeAcotado(parte, total) {
  const numParte = Number(parte);
  const numTotal = Number(total);
  if (!Number.isFinite(numParte) || !Number.isFinite(numTotal) || numTotal <= 0) {
    return null;
  }
  return Math.min(100, Math.max(0, (numParte / numTotal) * 100));
}

export default function ProductosMasVendidos({
  items = [],
  loading = false,
  error = null,
  orden = "ingresos",
  onOrdenChange,
  subtotalVentasPeriodo = 0,
  selectedItemId,
  onSelectItem,
}) {
  const ordenActivo = orden === "unidades" ? "unidades" : "ingresos";
  const etiquetaOrden = ORDEN_BADGE_LABELS[ordenActivo];

  // Cálculos financieros globales para el Top (se mantiene el orden devuelto por el servidor)
  const { totalIngresosTop, totalUnidadesTop, maxIngreso, maxUnidades } = useMemo(() => {
    let sumIngresos = 0;
    let sumUnidades = 0;
    let maxI = 0;
    let maxU = 0;

    items.forEach((item) => {
      const ing = Number(item.Ingresos || 0);
      const uni = Number(item.Unidades || 0);
      sumIngresos += ing;
      sumUnidades += uni;
      if (ing > maxI) maxI = ing;
      if (uni > maxU) maxU = uni;
    });

    return {
      totalIngresosTop: sumIngresos,
      totalUnidadesTop: sumUnidades,
      maxIngreso: maxI || 1,
      maxUnidades: maxU || 1,
    };
  }, [items]);

  // Porcentaje que aporta el Top respecto a las ventas sin IVA del periodo (acotado a 0-100 %)
  const cuotaSubtotalNum = calcPorcentajeAcotado(totalIngresosTop, subtotalVentasPeriodo);
  const cuotaSubtotalVentas = cuotaSubtotalNum !== null ? cuotaSubtotalNum.toFixed(1) : null;
  const mostrandoCargaInicial = loading && items.length === 0;
  const actualizando = loading && items.length > 0;

  return (
    <Card className="w-full bg-white shadow-sm border border-slate-200">
      {/* ENCABEZADO ANALÍTICO */}
      <CardHeader className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-slate-900 font-extrabold">
                Top Productos Más Vendidos
              </CardTitle>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                {etiquetaOrden}
              </span>
              {actualizando && (
                <span className="text-xs font-bold text-indigo-600 animate-pulse">
                  Actualizando...
                </span>
              )}
            </div>
            <CardDescription className="text-slate-400 mt-0.5">
              Volumen de rotación, aporte a la venta sin IVA y alerta de reposición de inventario
            </CardDescription>
          </div>
        </div>

        {/* SELECTOR DE ORDEN & KPIS */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Toggle de ordenamiento pedido al servidor: Dinero vs Piezas */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => onOrdenChange?.("ingresos")}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                ordenActivo === "ingresos"
                  ? "bg-white text-slate-900 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Por dinero ($)
            </button>
            <button
              type="button"
              onClick={() => onOrdenChange?.("unidades")}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                ordenActivo === "unidades"
                  ? "bg-white text-slate-900 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Por piezas (#)
            </button>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200">
              <div className="text-right">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Ventas Top (sin IVA)
                </span>
                <span className="text-sm font-black text-emerald-600 flex items-center justify-end gap-1">
                  <Coins className="h-4 w-4 text-emerald-500" />
                  {formatMoney(totalIngresosTop)}
                </span>
              </div>
              <div className="h-7 w-px bg-slate-200" />
              <div className="text-left">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Volumen Total
                </span>
                <span className="text-xs font-black text-slate-800">
                  {totalUnidadesTop} piezas
                </span>
                {cuotaSubtotalVentas !== null && (
                  <span className="block text-[10px] font-bold text-emerald-600">
                    {cuotaSubtotalVentas}% sin IVA
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* 1. ESTADO DE ERROR */}
        {error && (
          <div className="m-5 p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* 2. ESTADO DE CARGA */}
        {mostrandoCargaInicial ? (
          <div className="p-12 text-center text-sm text-slate-400 font-medium">
            <div className="inline-flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              <span>Calculando métricas de ventas y volumen de inventario...</span>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* 3. EMPTY STATE ILUSTRADO */
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-slate-50/50">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3 border border-slate-200 shadow-2xs">
              <ShoppingBag className="h-7 w-7 text-slate-400" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Sin Ventas Registradas</h4>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              No se registraron transacciones comerciales completadas durante el periodo seleccionado.
            </p>
          </div>
        ) : (
          <div className={actualizando ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {/* 4. VISTA MÓVIL: CARDS COMPLETAS (< md) */}
            <div className="md:hidden divide-y divide-slate-100 bg-white">
              {items.map((item, idx) => {
                const unidades = Number(item.Unidades || 0);
                const ingresos = Number(item.Ingresos || 0);
                const stockActual = Number(item.StockActual ?? 0);
                const stockMinimo = Number(item.StockMinimo ?? 1);
                const precioPromedio = unidades > 0 ? ingresos / unidades : 0;
                const isSelected = String(item.IdItem) === String(selectedItemId);
                const pctIngresoRelativo = Math.round(
                  calcPorcentajeAcotado(ingresos, maxIngreso) ?? 0
                );

                const isOutOfStock = stockActual <= 0;
                const isLowStock = !isOutOfStock && stockActual <= stockMinimo;

                return (
                  <div
                    key={item.IdItem}
                    className={`p-4 space-y-3 transition-colors ${
                      isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black border ${
                            idx === 0
                              ? "bg-amber-100 text-amber-900 border-amber-300"
                              : idx === 1
                              ? "bg-slate-200 text-slate-800 border-slate-300"
                              : idx === 2
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {idx === 0 ? <Crown className="h-4 w-4 text-amber-600" /> : `#${idx + 1}`}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-slate-900 truncate">
                            {item.Nombre || `Item #${item.IdItem}`}
                          </h4>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {item.Categoria || "Producto"} • ID #{item.IdItem}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-black text-sm text-emerald-700 block">
                          {formatMoney(ingresos)}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {unidades} {unidades === 1 ? "unidad" : "unidades"}
                        </span>
                      </div>
                    </div>

                    {/* Barra de progreso de volumen relativo */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                        <span>Precio prom: <strong>{formatMoney(precioPromedio)}</strong></span>
                        <span>{pctIngresoRelativo}% del líder</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${pctIngresoRelativo}%` }}
                        />
                      </div>
                    </div>

                    {/* Alerta de Stock & Botón Detalle */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                            <XCircle className="h-3 w-3 text-rose-600" />
                            Agotado ({stockActual})
                          </span>
                        ) : isLowStock ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                            <AlertTriangle className="h-3 w-3 text-amber-600" />
                            Stock bajo ({stockActual} pzas)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Stock óptimo ({stockActual} pzas)
                          </span>
                        )}
                      </div>

                      {onSelectItem && (
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.IdItem)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs active:scale-95"
                        >
                          <span>Ver histórico</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 5. VISTA DESKTOP: TABLA HORIZONTAL AMPLIA (≥ md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider">
                    <th className="py-3.5 px-4 text-center">Rank</th>
                    <th className="py-3.5 px-5">Producto & Categoría</th>
                    <th className="py-3.5 px-5">Volumen Vendido</th>
                    <th className="py-3.5 px-5 text-right">Facturación</th>
                    <th className="py-3.5 px-5 text-right">Precio Prom.</th>
                    <th className="py-3.5 px-5 text-center">Salud de Stock</th>
                    {onSelectItem && <th className="py-3.5 px-4 text-center">Acción</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => {
                    const unidades = Number(item.Unidades || 0);
                    const ingresos = Number(item.Ingresos || 0);
                    const stockActual = Number(item.StockActual ?? 0);
                    const stockMinimo = Number(item.StockMinimo ?? 1);
                    const precioPromedio = unidades > 0 ? ingresos / unidades : 0;
                    const isSelected = String(item.IdItem) === String(selectedItemId);
                    const pctVolumen = Math.round(
                      calcPorcentajeAcotado(unidades, maxUnidades) ?? 0
                    );
                    const pctVentasSinIva = calcPorcentajeAcotado(ingresos, subtotalVentasPeriodo);

                    const isOutOfStock = stockActual <= 0;
                    const isLowStock = !isOutOfStock && stockActual <= stockMinimo;

                    return (
                      <tr
                        key={item.IdItem}
                        className={`group transition-colors ${
                          isSelected ? "bg-emerald-50/70 font-semibold" : "hover:bg-slate-50/90"
                        }`}
                      >
                        {/* RANKING CON DISTINTIVO */}
                        <td className="py-4 px-4 text-center">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-xl text-xs font-black border ${
                              idx === 0
                                ? "bg-amber-100 text-amber-900 border-amber-300 shadow-2xs"
                                : idx === 1
                                ? "bg-slate-200 text-slate-800 border-slate-300"
                                : idx === 2
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {idx === 0 ? <Crown className="h-4 w-4 text-amber-600" /> : `#${idx + 1}`}
                          </span>
                        </td>

                        {/* PRODUCTO */}
                        <td className="py-4 px-5">
                          <div className="min-w-0 max-w-[260px]">
                            <span className="font-bold text-slate-900 block truncate group-hover:text-blue-600 transition-colors">
                              {item.Nombre || `Item #${item.IdItem}`}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500">
                              <span className="font-medium text-slate-600">
                                {item.Categoria || "Sin categoría"}
                              </span>
                              <span>•</span>
                              <span className="text-slate-400">ID #{item.IdItem}</span>
                            </div>
                          </div>
                        </td>

                        {/* VOLUMEN VENDIDO CON BARRA RELATIVA */}
                        <td className="py-4 px-5">
                          <div className="space-y-1.5 min-w-[140px]">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-black text-slate-900">
                                {unidades} <span className="font-semibold text-slate-500">piezas</span>
                              </span>
                              <span className="text-[10px] text-slate-400 font-semibold">
                                {pctVolumen}% cuota
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${pctVolumen}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* FACTURACIÓN */}
                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex flex-col items-end">
                            <span className="font-black text-emerald-700 text-sm">
                              {formatMoney(ingresos)}
                            </span>
                            {pctVentasSinIva !== null && (
                              <span className="text-[10px] font-bold text-slate-400">
                                {pctVentasSinIva.toFixed(1)}% sin IVA
                              </span>
                            )}
                          </div>
                        </td>

                        {/* PRECIO PROMEDIO */}
                        <td className="py-4 px-5 text-right font-bold text-slate-700">
                          {formatMoney(precioPromedio)}
                        </td>

                        {/* SALUD DE STOCK / ALERTA DE REPOSICIÓN */}
                        <td className="py-4 px-5 text-center">
                          {isOutOfStock ? (
                            <span className="inline-flex items-center gap-1 text-xs font-black text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                              <XCircle className="h-3.5 w-3.5 text-rose-600" />
                              Agotado ({stockActual})
                            </span>
                          ) : isLowStock ? (
                            <span className="inline-flex items-center gap-1 text-xs font-black text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                              Bajo stock ({stockActual})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              {stockActual} en stock
                            </span>
                          )}
                        </td>

                        {/* ACCIÓN DRILL DOWN */}
                        {onSelectItem && (
                          <td className="py-4 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item.IdItem)}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs active:scale-95"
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
        {items.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50/75 border-t border-slate-200 text-xs text-slate-500 gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-medium text-slate-600">
                Mostrando los {items.length} productos con mayor rendimiento comercial
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span>Unidades Top: <strong className="text-slate-800">{totalUnidadesTop}</strong></span>
              <span>•</span>
              <span>Ventas Top (sin IVA): <strong className="text-emerald-700">{formatMoney(totalIngresosTop)}</strong></span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

