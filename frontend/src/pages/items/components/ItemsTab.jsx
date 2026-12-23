import { useMediaQuery } from "../../../hooks/useMediaQuery";
import { useListaPorPartes } from "../../../hooks/useListaPorPartes";
import FiltroMacroEstado from "./FiltroMacroEstado";
import FiltroBusqueda from "./FiltroBusqueda";
import ItemsMobileList from "./ItemsMobileList";
import ItemsTable from "./ItemsTable";

export default function ItemsTab({
  filtros,
  itemsFiltrados,
  isLoading,
  setZoomSrc,
  openCountModal,
  openMovimientosItem,
  openVincularRefaccionModal,
  openEditItemModal,
  openDuplicarItemModal,
  handleReactivarItem,
  handleDeleteItem,
  handleToggleAlertaStock,
}) {
  const {
    q,
    setQ,
    soloPorCoordenada,
    setSoloPorCoordenada,
    selectedCategoria,
    setSelectedCategoria,
    filtroStock,
    setFiltroStock,
    filtroMacro,
    filtroEstado,
    setFiltroEstado,
    setShowCatPickerModal,
    setCatPickerSearch,
    setCatPickerMacro,
    catMap,
    countPorMacro,
    countPorEstado,
    handleSelectMacro,
  } = filtros;

  // Solo se dibuja la vista que cabe en la pantalla y por partes: el catálogo completo pesa demasiado en un celular
  const esEscritorio = useMediaQuery("(min-width: 1280px)");
  const claveFiltros = JSON.stringify([q, soloPorCoordenada, selectedCategoria, filtroStock, filtroMacro, filtroEstado]);
  const { visibles, hayMas, mostrarMas, finRef } = useListaPorPartes(itemsFiltrados, claveFiltros);

  return (
    <section className="flex flex-col gap-4">
      {/* BARRA DE BÚSQUEDA Y FILTROS */}
      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs">
        {/* FILA 1: MACRO-CLASIFICACIÓN Y ESTADO (ACTIVOS / INACTIVOS) */}
        <FiltroMacroEstado
          filtroMacro={filtroMacro}
          handleSelectMacro={handleSelectMacro}
          countPorMacro={countPorMacro}
          filtroEstado={filtroEstado}
          setFiltroEstado={setFiltroEstado}
          countPorEstado={countPorEstado}
        />

        {/* FILA 2: BÚSQUEDA, SELECTOR MODAL DE CATEGORÍA, Y FILTRO DE STOCK */}
        <FiltroBusqueda
          q={q}
          setQ={setQ}
          soloPorCoordenada={soloPorCoordenada}
          setSoloPorCoordenada={setSoloPorCoordenada}
          filtroMacro={filtroMacro}
          setCatPickerMacro={setCatPickerMacro}
          setCatPickerSearch={setCatPickerSearch}
          setShowCatPickerModal={setShowCatPickerModal}
          selectedCategoria={selectedCategoria}
          setSelectedCategoria={setSelectedCategoria}
          catMap={catMap}
          filtroStock={filtroStock}
          setFiltroStock={setFiltroStock}
          onCodigoCamara={(codigo) => {
            // Un código identifica un solo producto: los demás filtros solo podrían ocultarlo
            handleSelectMacro("TODAS");
            setSelectedCategoria("TODAS");
            setFiltroStock("TODOS");
            setFiltroEstado("TODOS");
            setSoloPorCoordenada(false);
            setQ(codigo);
          }}
        />
      </div>

      {/* CONTENEDOR PRINCIPAL DE PRODUCTOS */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        {/* MOBILE: Cards de Producto (< xl) */}
        {!esEscritorio && <ItemsMobileList
          itemsFiltrados={visibles}
          isLoading={isLoading}
          catMap={catMap}
          setZoomSrc={setZoomSrc}
          openCountModal={openCountModal}
          openMovimientosItem={openMovimientosItem}
          openVincularRefaccionModal={openVincularRefaccionModal}
          openEditItemModal={openEditItemModal}
          openDuplicarItemModal={openDuplicarItemModal}
          handleReactivarItem={handleReactivarItem}
          handleDeleteItem={handleDeleteItem}
        />}

        {/* DESKTOP: Tabla completa (≥ xl) */}
        {esEscritorio && <ItemsTable
          itemsFiltrados={visibles}
          isLoading={isLoading}
          catMap={catMap}
          setZoomSrc={setZoomSrc}
          openCountModal={openCountModal}
          openMovimientosItem={openMovimientosItem}
          openVincularRefaccionModal={openVincularRefaccionModal}
          openEditItemModal={openEditItemModal}
          openDuplicarItemModal={openDuplicarItemModal}
          handleReactivarItem={handleReactivarItem}
          handleDeleteItem={handleDeleteItem}
          handleToggleAlertaStock={handleToggleAlertaStock}
        />}

        {itemsFiltrados.length > 0 && (
          <div
            ref={finRef}
            className="flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 px-4 py-3 text-sm font-medium text-slate-500"
          >
            <span>
              {hayMas ? `Mostrando ${visibles.length} de ${itemsFiltrados.length}` : `${itemsFiltrados.length} en total`}
            </span>
            {hayMas && (
              <button
                type="button"
                onClick={mostrarMas}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Mostrar más
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
