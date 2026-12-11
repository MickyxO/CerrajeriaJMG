

export default function FiltrosAutomotrices({
  autoBrandFilter,
  setAutoBrandFilter,
  articulosSubcategoriaAutomotriz,
  autoFilterOptions,
  setAutoButtonsFilter,
  autoButtonsFilter,
  setAutoMechanismFilter,
  autoMechanismFilter,
  setAutoOnlyInStock,
  autoOnlyInStock,
  autoModelSearch,
  setAutoModelSearch,
  resetAutoFilters,
}) {
  return (
    <div className="flex flex-col min-w-0 max-w-full gap-2.5 rounded-2xl border border-blue-200/80 bg-gradient-to-b from-blue-50/70 via-white to-slate-50/60 p-3 shadow-2xs">
      {/* 1. Selector de Marca: Carrusel Táctil Horizontal */}
      <div className="flex flex-col min-w-0 max-w-full gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            Filtrar por Marca:
          </span>
          {autoBrandFilter !== "TODAS" && (
            <span className="text-[11px] font-bold text-blue-700">
              Filtrando: <strong className="underline">{autoBrandFilter}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 max-w-full pb-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => setAutoBrandFilter("TODAS")}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs transition-all cursor-pointer ${
              autoBrandFilter === "TODAS"
                ? "bg-blue-600 text-white shadow-xs font-black"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
            }`}
          >
            Todas ({articulosSubcategoriaAutomotriz.length})
          </button>
          {autoFilterOptions.brands.map((b) => {
            const isSelected = autoBrandFilter === b.name;
            return (
              <button
                key={b.name}
                type="button"
                onClick={() => setAutoBrandFilter(isSelected ? "TODAS" : b.name)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs transition-all cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-xs font-black"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                }`}
              >
                {b.name}{" "}
                <span
                  className={`ml-0.5 text-[10px] ${
                    isSelected ? "text-blue-100 font-normal" : "text-slate-400 font-normal"
                  }`}
                >
                  ({b.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Sub-filtros Complementarios: Botones, Mecanismo, Stock y Buscador */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 min-w-0 max-w-full">
        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro por Botones */}
          {autoFilterOptions.hasButtons && (
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-500">Botones:</span>
              <div className="flex items-center rounded-xl bg-slate-200/70 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAutoButtonsFilter("TODOS")}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                    autoButtonsFilter === "TODOS"
                      ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Todos
                </button>
                {autoFilterOptions.buttonsList.map((btn) => (
                  <button
                    key={btn}
                    type="button"
                    onClick={() =>
                      setAutoButtonsFilter(autoButtonsFilter === btn ? "TODOS" : btn)
                    }
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                      autoButtonsFilter === btn
                        ? "bg-blue-600 text-white shadow-2xs font-extrabold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {btn} BTN
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filtro por Mecanismo */}
          {autoFilterOptions.mechanismsList.length > 1 && (
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-500">Tipo:</span>
              <div className="flex items-center rounded-xl bg-slate-200/70 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAutoMechanismFilter("TODOS")}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                    autoMechanismFilter === "TODOS"
                      ? "bg-white text-slate-900 shadow-2xs font-extrabold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Todos
                </button>
                {autoFilterOptions.mechanismsList.map((mech) => (
                  <button
                    key={mech}
                    type="button"
                    onClick={() =>
                      setAutoMechanismFilter(autoMechanismFilter === mech ? "TODOS" : mech)
                    }
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer transition-all ${
                      autoMechanismFilter === mech
                        ? "bg-blue-600 text-white shadow-2xs font-extrabold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {mech}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Toggle Solo en Stock */}
          <button
            type="button"
            onClick={() => setAutoOnlyInStock(!autoOnlyInStock)}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
              autoOnlyInStock
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 font-extrabold shadow-2xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoOnlyInStock ? "bg-emerald-500" : "bg-slate-300"
              }`}
            />
            <span>Solo con Stock</span>
          </button>
        </div>

        {/* Mini-Buscador contextual por modelo */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={autoModelSearch}
              onChange={(e) => setAutoModelSearch(e.target.value)}
              placeholder="Buscar modelo..."
              className="w-36 sm:w-44 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none shadow-2xs"
            />
            {autoModelSearch && (
              <button
                type="button"
                onClick={() => setAutoModelSearch("")}
                className="absolute inset-y-0 right-0 flex items-center pr-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Botón Limpiar filtros activos */}
          {(autoBrandFilter !== "TODAS" ||
            autoButtonsFilter !== "TODOS" ||
            autoMechanismFilter !== "TODOS" ||
            autoOnlyInStock ||
            autoModelSearch) && (
            <button
              type="button"
              onClick={resetAutoFilters}
              className="rounded-xl bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-300 active:scale-95 cursor-pointer"
              title="Restablecer todos los filtros"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
