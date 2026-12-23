import MacroTabs from "./MacroTabs";
import BuscadorOmnibox from "./BuscadorOmnibox";
import ProductosSubcategoria from "./ProductosSubcategoria";
import ResultadosBusquedaGlobal from "./ResultadosBusquedaGlobal";
import ResidencialCuadros from "./ResidencialCuadros";
import AutomotrizCuadros from "./AutomotrizCuadros";
import AccesoriosCuadros from "./AccesoriosCuadros";
import ServiciosCuadros from "./ServiciosCuadros";

export default function CatalogoPanel({
  mobileView,
  handleMacroTabChange,
  macroTab,
  searchInputRef,
  onCodigoCamara,
  searchByCoordinateOnly,
  subCategoriaId,
  subCategoriaActivaNombre,
  searchQuery,
  setSearchQuery,
  setActiveFastKeySubmenu,
  setSearchByCoordinateOnly,
  isLoadingCatalog,
  catalogError,
  setSubCategoriaId,
  resetAutoFilters,
  articulosParaMostrar,
  coincidenciasFueraDeCategoria,
  onBuscarEnter,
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
  handleAddItemWithLinkedPart,
  setPreviewImage,
  categoriasPorMacro,
  articulosEnMacroActiva,
  activeFastKeySubmenu,
  handleFastKeyClick,
  activeKeyConfig,
  modelsForActiveSubmenu,
  addedFeedback,
  handleSelectSubmenuModel,
  catalogo,
  addItem,
  setAddedFeedback,
  handleSelectSubcategoria,
  handleAddQuickService,
  vehiculoState,
}) {
  return (
    <section className={`${mobileView === "catalogo" ? "flex" : "hidden"} lg:flex flex-col min-w-0 max-w-full gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs`}>
      {/* A. MACRO-PESTAÑAS PRINCIPALES (TOUCH TABS) */}
      <MacroTabs
        handleMacroTabChange={handleMacroTabChange}
        macroTab={macroTab}
      />

      {/* B. OMNIBOX DE BÚSQUEDA UNIFICADA (AUTOFOCUS) */}
      <BuscadorOmnibox
        searchInputRef={searchInputRef}
        searchByCoordinateOnly={searchByCoordinateOnly}
        subCategoriaId={subCategoriaId}
        subCategoriaActivaNombre={subCategoriaActivaNombre}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setActiveFastKeySubmenu={setActiveFastKeySubmenu}
        setSearchByCoordinateOnly={setSearchByCoordinateOnly}
        vehiculoState={vehiculoState}
        onEnter={onBuscarEnter}
        onCodigoCamara={onCodigoCamara}
      />

      {/* C. CONTENIDO: ¿BÚSQUEDA, SUBCATEGORÍAS EN CUADROS GRANDES, O PRODUCTOS? */}
      {isLoadingCatalog ? (
        <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-400">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span className="text-xs font-semibold">Cargando catálogo táctil...</span>
        </div>
      ) : catalogError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm font-semibold text-rose-700">
          {catalogError}
        </div>
      ) : subCategoriaId !== null ? (
        /* CASO 2: SELECCIONÓ UNA SUBCATEGORÍA -> MUESTRA PRODUCTOS DE ESA SUBCATEGORÍA (BÚSQUEDA ACOPLADA) */
        <ProductosSubcategoria
          setSubCategoriaId={setSubCategoriaId}
          resetAutoFilters={resetAutoFilters}
          subCategoriaActivaNombre={subCategoriaActivaNombre}
          articulosParaMostrar={articulosParaMostrar}
          coincidenciasFueraDeCategoria={coincidenciasFueraDeCategoria}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          macroTab={macroTab}
          autoBrandFilter={autoBrandFilter}
          setAutoBrandFilter={setAutoBrandFilter}
          articulosSubcategoriaAutomotriz={articulosSubcategoriaAutomotriz}
          autoFilterOptions={autoFilterOptions}
          setAutoButtonsFilter={setAutoButtonsFilter}
          autoButtonsFilter={autoButtonsFilter}
          setAutoMechanismFilter={setAutoMechanismFilter}
          autoMechanismFilter={autoMechanismFilter}
          setAutoOnlyInStock={setAutoOnlyInStock}
          autoOnlyInStock={autoOnlyInStock}
          autoModelSearch={autoModelSearch}
          setAutoModelSearch={setAutoModelSearch}
          handleAddItemWithLinkedPart={handleAddItemWithLinkedPart}
          setPreviewImage={setPreviewImage}
        />
      ) : searchQuery || vehiculoState?.hayVehiculo ? (
        /* CASO 1: BÚSQUEDA GLOBAL O FILTRO DE VEHÍCULO DESDE LA VISTA PRINCIPAL (subCategoriaId === null) */
        <ResultadosBusquedaGlobal
          articulosParaMostrar={articulosParaMostrar}
          setSearchQuery={setSearchQuery}
          searchQuery={searchQuery}
          vehiculoState={vehiculoState}
          handleAddItemWithLinkedPart={handleAddItemWithLinkedPart}
          setPreviewImage={setPreviewImage}
        />
      ) : (
        /* CASO 3: CUADROS GRANDES DE SUBCATEGORÍAS (EL ESTÁNDAR PEDIDO POR EL USUARIO) */
        <div className="flex flex-col gap-3">
          {/* RESIDENCIAL: CUADROS GRANDES (DUPLICADOS RÁPIDOS + CHAPAS Y CANDADOS) */}
        {macroTab === "RESIDENCIAL" && (
          <ResidencialCuadros
            categoriasPorMacro={categoriasPorMacro}
            articulosEnMacroActiva={articulosEnMacroActiva}
            activeFastKeySubmenu={activeFastKeySubmenu}
            handleFastKeyClick={handleFastKeyClick}
            setActiveFastKeySubmenu={setActiveFastKeySubmenu}
            setSubCategoriaId={setSubCategoriaId}
            activeKeyConfig={activeKeyConfig}
            modelsForActiveSubmenu={modelsForActiveSubmenu}
            addedFeedback={addedFeedback}
            handleSelectSubmenuModel={handleSelectSubmenuModel}
            catalogo={catalogo}
            addItem={addItem}
            setAddedFeedback={setAddedFeedback}
          />
        )}

        {/* AUTOMOTRIZ: CUADROS GRANDES DE SUBCATEGORÍAS */}
        {macroTab === "AUTOMOTRIZ" && (
          <AutomotrizCuadros
            categoriasPorMacro={categoriasPorMacro}
            articulosEnMacroActiva={articulosEnMacroActiva}
            handleSelectSubcategoria={handleSelectSubcategoria}
          />
        )}

        {/* ACCESORIOS: CUADROS GRANDES DE SUBCATEGORÍAS */}
        {macroTab === "ACCESORIOS" && (
          <AccesoriosCuadros
            categoriasPorMacro={categoriasPorMacro}
            articulosEnMacroActiva={articulosEnMacroActiva}
            setSubCategoriaId={setSubCategoriaId}
          />
        )}

        {/* SERVICIOS: BANNER ANCHO RECTANGULAR DE SERVICIO GENERAL + CUADRÍCULA DE SERVICIOS REGISTRADOS */}
        {macroTab === "SERVICIOS" && (
          <ServiciosCuadros
            handleAddQuickService={handleAddQuickService}
            articulosEnMacroActiva={articulosEnMacroActiva}
            handleAddItemWithLinkedPart={handleAddItemWithLinkedPart}
            setPreviewImage={setPreviewImage}
          />
        )}
      </div>
    )}
  </section>
  );
}
