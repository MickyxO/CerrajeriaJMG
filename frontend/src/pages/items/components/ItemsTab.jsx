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
        />
      </div>

      {/* CONTENEDOR PRINCIPAL DE PRODUCTOS */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        {/* MOBILE: Cards de Producto (< xl) */}
        <ItemsMobileList
          itemsFiltrados={itemsFiltrados}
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
        />

        {/* DESKTOP: Tabla completa (≥ xl) */}
        <ItemsTable
          itemsFiltrados={itemsFiltrados}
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
        />
      </div>
    </section>
  );
}
