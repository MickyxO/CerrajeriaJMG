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

function resolverEstadoExistencias(stockActual, stockMinimo) {
  if (stockActual <= 0) {
    return {
      texto: `Agotado (${stockActual})`,
      claseBadge: "text-rose-700 bg-rose-50 border-rose-200 font-black",
      Icono: XCircle,
      claseIcono: "text-rose-600",
    };
  }
  if (stockActual <= stockMinimo) {
    return {
      texto: `Bajo stock (${stockActual})`,
      claseBadge: "text-amber-700 bg-amber-50 border-amber-200 font-black",
      Icono: AlertTriangle,
      claseIcono: "text-amber-600",
    };
  }
  return {
    texto: `${stockActual} en stock`,
    claseBadge: "text-emerald-700 bg-emerald-50 border-emerald-200 font-bold",
    Icono: CheckCircle2,
    claseIcono: "text-emerald-600",
  };
}

function BadgeExistencias({ stockActual, stockMinimo }) {
  const estado = resolverEstadoExistencias(stockActual, stockMinimo);
  const Icono = estado.Icono;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border whitespace-nowrap ${estado.claseBadge}`}
    >
      <Icono className={`h-3.5 w-3.5 shrink-0 ${estado.claseIcono}`} />
      {estado.texto}
    </span>
  );
}

function BadgeLugar({ indice }) {
  const claseEstilo =
    indice === 0
      ? "bg-amber-100 text-amber-900 border-amber-300 shadow-2xs"
      : indice === 1
      ? "bg-slate-200 text-slate-800 border-slate-300"
      : indice === 2
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <span
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black border ${claseEstilo}`}
    >
      {indice === 0 ? <Crown className="h-4 w-4 text-amber-600" /> : `#${indice + 1}`}
    </span>
  );
}

function BarraPiezas({ unidades, pctVolumen }) {
  return (
    <div className="space-y-1.5 min-w-[110px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-black text-slate-900 whitespace-nowrap">
          {unidades}{" "}
          <span className="text-xs font-semibold text-slate-500">
            {unidades === 1 ? "pieza" : "piezas"}
          </span>
        </span>
        <span className="text-xs text-slate-500 font-semibold whitespace-nowrap">
          {pctVolumen}%
        </span>
      </div>
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-600 rounded-full transition-all"
          style={{ width: `${pctVolumen}%` }}
        />
      </div>
    </div>
  );
}

function BloqueVentas({ ingresos, pctVentasSinIva, precioPromedio }) {
  return (
    <div className="inline-flex flex-col items-end">
      <span className="font-black text-emerald-700 text-sm whitespace-nowrap">
        {formatMoney(ingresos)}
      </span>
      {pctVentasSinIva !== null && (
        <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
          {pctVentasSinIva.toFixed(1)}% sin IVA
        </span>
      )}
      <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
        Prom. {formatMoney(precioPromedio)}
      </span>
    </div>
  );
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
  const { totalIngresosTop, totalUnidadesTop, maxUnidades } = useMemo(() => {
    let sumIngresos = 0;
    let sumUnidades = 0;
    let maxU = 0;

    items.forEach((item) => {
      const ing = Number(item.Ingresos || 0);
      const uni = Number(item.Unidades || 0);
      sumIngresos += ing;
      sumUnidades += uni;
      if (uni > maxU) maxU = uni;
    });

    return {
      totalIngresosTop: sumIngresos,
      totalUnidadesTop: sumUnidades,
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
      <CardHeader className="sm:flex-row sm:flex-wrap sm:items-start xl:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1 basis-[280px]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-slate-900 font-extrabold">
                Top Productos Más Vendidos
              </CardTitle>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                {etiquetaOrden}
              </span>
              {actualizando && (
                <span className="text-xs font-bold text-indigo-600 animate-pulse whitespace-nowrap">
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
        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          {/* Toggle de ordenamiento pedido al servidor: Dinero vs Piezas */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => onOrdenChange?.("ingresos")}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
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
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                ordenActivo === "unidades"
                  ? "bg-white text-slate-900 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Por piezas (#)
            </button>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 max-w-full">
              <div className="text-right">
                <span className="block text-[12px] font-black text-slate-400 uppercase tracking-wider">
                  Ventas Top (sin IVA)
                </span>
                <span className="text-sm font-black text-emerald-600 flex items-center justify-end gap-1 whitespace-nowrap">
                  <Coins className="h-4 w-4 text-emerald-500 shrink-0" />
                  {formatMoney(totalIngresosTop)}
                </span>
              </div>
              <div className="h-7 w-px bg-slate-200" />
              <div className="text-left">
                <span className="block text-[12px] font-black text-slate-400 uppercase tracking-wider">
                  Volumen Total
                </span>
                <span className="text-xs font-black text-slate-800 whitespace-nowrap">
                  {totalUnidadesTop} piezas
                </span>
                {cuotaSubtotalVentas !== null && (
                  <span className="block text-[12px] font-bold text-emerald-600 whitespace-nowrap">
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
            {/* 4. VISTA TARJETAS (< xl, 2 columnas desde md) */}
            <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-slate-50/40">
              {items.map((item, idx) => {
                const nombre = item.Nombre || `Item #${item.IdItem}`;
                const categoria = item.Categoria || "Sin categoría";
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

                return (
                  <div
                    key={item.IdItem}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isSelected
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-white border-slate-200 hover:bg-slate-50/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <BadgeLugar indice={idx} />
                        <div className="min-w-0">
                          <h4
                            className="font-bold text-sm text-slate-900 line-clamp-2 break-words"
                            title={nombre}
                          >
                            {nombre}
                          </h4>
                          <p
                            className="text-xs font-medium text-slate-500 line-clamp-2 break-words mt-0.5"
                            title={`${categoria} • ID #${item.IdItem}`}
                          >
                            <span className="text-slate-600">{categoria}</span>
                            <span className="mx-1 text-slate-400">•</span>
                            <span className="text-slate-400 whitespace-nowrap">
                              ID #{item.IdItem}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <BloqueVentas
                          ingresos={ingresos}
                          pctVentasSinIva={pctVentasSinIva}
                          precioPromedio={precioPromedio}
                        />
                      </div>
                    </div>

                    {/* Piezas y barra de volumen relativo */}
                    <BarraPiezas unidades={unidades} pctVolumen={pctVolumen} />

                    {/* Existencias y botón Ver */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <BadgeExistencias stockActual={stockActual} stockMinimo={stockMinimo} />

                      {onSelectItem && (
                        <button
                          type="button"
                          onClick={() => onSelectItem(item.IdItem)}
                          className="inline-flex min-h-[44px] items-center gap-1 px-3.5 py-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs whitespace-nowrap active:scale-95"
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

            {/* 5. VISTA DESKTOP: TABLA (≥ xl) */}
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 text-xs font-black uppercase tracking-wide">
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Lugar</th>
                    <th className="py-3.5 px-3">Producto y categoría</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Piezas</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Ventas</th>
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Existencias</th>
                    {onSelectItem && (
                      <th className="py-3.5 px-3 text-center whitespace-nowrap">Acción</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => {
                    const nombre = item.Nombre || `Item #${item.IdItem}`;
                    const categoria = item.Categoria || "Sin categoría";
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

                    return (
                      <tr
                        key={item.IdItem}
                        className={`group transition-colors ${
                          isSelected ? "bg-emerald-50/70 font-semibold" : "hover:bg-slate-50/90"
                        }`}
                      >
                        {/* 1. LUGAR */}
                        <td className="py-3.5 px-3 text-center">
                          <BadgeLugar indice={idx} />
                        </td>

                        {/* 2. PRODUCTO Y CATEGORÍA */}
                        <td className="py-3.5 px-3 min-w-0">
                          <div className="min-w-0 max-w-[260px] 2xl:max-w-[340px]">
                            <span
                              className="font-bold text-sm text-slate-900 line-clamp-2 break-words group-hover:text-blue-600 transition-colors"
                              title={nombre}
                            >
                              {nombre}
                            </span>
                            <div
                              className="mt-0.5 text-xs text-slate-500 line-clamp-2 break-words"
                              title={`${categoria} • ID #${item.IdItem}`}
                            >
                              <span className="font-medium text-slate-600">{categoria}</span>
                              <span className="mx-1 text-slate-400">•</span>
                              <span className="text-slate-400 whitespace-nowrap">
                                ID #{item.IdItem}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 3. PIEZAS CON BARRA */}
                        <td className="py-3.5 px-3">
                          <BarraPiezas unidades={unidades} pctVolumen={pctVolumen} />
                        </td>

                        {/* 4. VENTAS + % SIN IVA + PROMEDIO */}
                        <td className="py-3.5 px-3 text-right">
                          <BloqueVentas
                            ingresos={ingresos}
                            pctVentasSinIva={pctVentasSinIva}
                            precioPromedio={precioPromedio}
                          />
                        </td>

                        {/* 5. EXISTENCIAS */}
                        <td className="py-3.5 px-3 text-center">
                          <BadgeExistencias stockActual={stockActual} stockMinimo={stockMinimo} />
                        </td>

                        {/* 6. ACCIÓN DRILL DOWN */}
                        {onSelectItem && (
                          <td className="py-3.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item.IdItem)}
                              className="inline-flex min-h-[32px] items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold rounded-xl transition-all cursor-pointer border border-slate-200 text-xs whitespace-nowrap active:scale-95"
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
              <span className="flex h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="font-medium text-slate-600">
                Mostrando los {items.length} productos con mayor rendimiento comercial
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-500">
              <span className="whitespace-nowrap">
                Unidades Top: <strong className="text-slate-800">{totalUnidadesTop}</strong>
              </span>
              <span className="text-slate-300">•</span>
              <span className="whitespace-nowrap">
                Ventas Top (sin IVA):{" "}
                <strong className="text-emerald-700">{formatMoney(totalIngresosTop)}</strong>
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

