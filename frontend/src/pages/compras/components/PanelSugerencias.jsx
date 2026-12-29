import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";
import Select from "../../../components/common/Select";
import { useListaPorPartes } from "../../../hooks/useListaPorPartes";
import { describirExistencias } from "../utils/compras";

const CATEGORIA_TODAS = "TODAS";
const TAMANO_PARTE_SUGERENCIAS = 20;

export default function PanelSugerencias({
  sugerencias,
  totalServidor = 0,
  haCargado = false,
  cargandoInicial = false,
  errorCarga = "",
  onReintentar,
  onAgregar,
}) {
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(CATEGORIA_TODAS);
  const [agregandoIds, setAgregandoIds] = useState(() => new Set());

  const categorias = useMemo(() => {
    const conteo = new Map();
    for (const item of sugerencias || []) {
      const nombre = String(item?.NombreCategoria || "").trim() || "Sin categoría";
      conteo.set(nombre, (conteo.get(nombre) || 0) + 1);
    }
    return [...conteo.entries()]
      .map(([nombre, cantidad]) => ({ nombre, cantidad }))
      .sort((a, b) => {
        if (b.cantidad !== a.cantidad) return b.cantidad - a.cantidad;
        return a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
      });
  }, [sugerencias]);

  const categoriaActiva =
    categoriaSeleccionada !== CATEGORIA_TODAS &&
    categorias.some((c) => c.nombre === categoriaSeleccionada)
      ? categoriaSeleccionada
      : CATEGORIA_TODAS;

  const opcionesCategoria = useMemo(() => {
    if (categorias.length <= 1) return [];
    return [
      {
        value: CATEGORIA_TODAS,
        label: `Todas las categorías (${sugerencias.length})`,
      },
      ...categorias.map((cat) => ({
        value: cat.nombre,
        label: `${cat.nombre} (${cat.cantidad})`,
      })),
    ];
  }, [categorias, sugerencias.length]);

  const sugerenciasFiltradas = useMemo(() => {
    if (categoriaActiva === CATEGORIA_TODAS) return sugerencias;
    return sugerencias.filter((item) => {
      const nombre = String(item?.NombreCategoria || "").trim() || "Sin categoría";
      return nombre === categoriaActiva;
    });
  }, [sugerencias, categoriaActiva]);

  const { visibles, hayMas, mostrarMas, finRef } = useListaPorPartes(
    sugerenciasFiltradas,
    categoriaActiva,
    TAMANO_PARTE_SUGERENCIAS
  );

  const manejarAgregar = async (item) => {
    const idItem = item?.IdItem;
    if (idItem == null || agregandoIds.has(idItem)) return;

    setAgregandoIds((prev) => {
      const next = new Set(prev);
      next.add(idItem);
      return next;
    });

    try {
      await onAgregar?.(item);
    } finally {
      setAgregandoIds((prev) => {
        if (!prev.has(idItem)) return prev;
        const next = new Set(prev);
        next.delete(idItem);
        return next;
      });
    }
  };

  return (
    <section
      aria-label="Se están acabando"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="space-y-3 border-b border-slate-200 px-4 py-3.5">
        <div>
          <h2 className="text-base font-extrabold text-slate-800">
            Se están acabando{haCargado ? ` (${sugerencias.length})` : ""}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Según las existencias del catálogo. Primero lo que más se vende.
          </p>
        </div>

        {haCargado && opcionesCategoria.length > 0 && (
          <Select
            value={categoriaActiva}
            onValueChange={setCategoriaSeleccionada}
            options={opcionesCategoria}
            placeholder="Filtrar por categoría"
            size="md"
          />
        )}
      </div>

      {cargandoInicial && !haCargado ? (
        <div className="px-6 py-12 text-center text-sm font-semibold text-slate-500">
          Cargando sugerencias…
        </div>
      ) : errorCarga && !haCargado ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"
        >
          <AlertCircle className="h-8 w-8 text-rose-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-rose-700">{errorCarga}</p>
          <button
            type="button"
            onClick={onReintentar}
            className="min-h-[38px] rounded-xl border border-rose-300 bg-white px-4 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : sugerencias.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
          <CheckCircle2 className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-500">
            {totalServidor > 0
              ? "Todo lo bajo ya está en la lista"
              : "Nada se está acabando"}
          </p>
        </div>
      ) : (
        <>
          <div>
            {visibles.map((item) => {
              const infoExistencias = describirExistencias(item.Existencias);
              const agregando = agregandoIds.has(item.IdItem);
              const textoVendidas =
                item.Vendidas90 === 1
                  ? "Se vendió 1 en 3 meses"
                  : item.Vendidas90 > 1
                  ? `Se vendieron ${item.Vendidas90} en 3 meses`
                  : "";

              return (
                <article
                  key={item.IdItem}
                  className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-slate-800">
                      {item.Nombre}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${infoExistencias.claseEtiqueta}`}
                      >
                        {infoExistencias.texto}
                      </span>
                      {textoVendidas && (
                        <span className="text-xs text-slate-500">{textoVendidas}</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={agregando}
                    onClick={() => manejarAgregar(item)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Agregar</span>
                  </button>
                </article>
              );
            })}
          </div>

          {hayMas && (
            <div ref={finRef} className="border-t border-slate-200 p-3 text-center">
              <button
                type="button"
                onClick={mostrarMas}
                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Ver más
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
