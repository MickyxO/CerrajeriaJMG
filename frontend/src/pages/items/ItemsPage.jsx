import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import ItemFormModal from "../../components/items/ItemFormModal";
import { useItemsData } from "./hooks/useItemsData";
import { useItemsFiltros } from "./hooks/useItemsFiltros";
import { useConteoFisico } from "./hooks/useConteoFisico";
import { useItemsAcciones } from "./hooks/useItemsAcciones";
import { useCategoriasCrud } from "./hooks/useCategoriasCrud";
import { useVincularRefaccion } from "./hooks/useVincularRefaccion";
import ItemsHeader from "./components/ItemsHeader";
import ItemsKpis from "./components/ItemsKpis";
import ItemsTabs from "./components/ItemsTabs";
import ItemsTab from "./components/ItemsTab";
import CategoriasTab from "./components/CategoriasTab";
import KardexTab from "./components/KardexTab";
import ConteoModal from "./components/ConteoModal";
import VincularRefaccionModal from "./components/VincularRefaccionModal";
import CategoriaModal from "./components/CategoriaModal";
import CategoriaPickerModal from "./components/CategoriaPickerModal";
import CodigosEtiquetasModal from "./components/CodigosEtiquetasModal";
import RecibirMercanciaModal from "../../components/inventario/RecibirMercanciaModal";
import ImageZoom from "./components/ImageZoom";

export default function ItemsPage() {
  const { user } = useAuth();
  const userId = user?.IdUsuario ?? user?.id_usuario ?? 1;
  const { confirm, modal: confirmModal } = useConfirmModal();

  // Tabs: ITEMS | CATEGORIAS | KARDEX
  const [activeTab, setActiveTab] = useState("ITEMS");
  const [kardexItemId, setKardexItemId] = useState(null);

  // Datos principales (items, categorías, kardex)
  const {
    isLoading,
    error,
    items,
    setItems,
    categorias,
    movimientos,
    movsLoading,
    movsError,
    loadAll,
    loadMovimientos,
  } = useItemsData(activeTab, kardexItemId);

  const kardexSelectedItem =
    kardexItemId == null
      ? null
      : items.find((it) => Number(it.IdItem ?? it.id_item) === Number(kardexItemId)) || null;

  const openMovimientosItem = (item) => {
    const id = Number(item?.IdItem ?? item?.id_item);
    if (!Number.isInteger(id) || id <= 0) return;
    setKardexItemId(id);
    setActiveTab("KARDEX");
  };

  // Filtros de Items + Picker de categorías
  const filtros = useItemsFiltros(items, categorias);
  const {
    filtroStock,
    selectedCategoria,
    setSelectedCategoria,
    filtroMacro,
    setFiltroMacro,
    showCatPickerModal,
    setShowCatPickerModal,
    catPickerSearch,
    setCatPickerSearch,
    catPickerMacro,
    setCatPickerMacro,
    countPorCategoria,
    categoriasParaPicker,
    toggleFiltroStockDesdeKpi,
    itemsFiltrados,
    metricas,
  } = filtros;

  // Modal: Edición / Creación de Item (Gestionado por ItemFormModal) y acciones de item
  const {
    showItemModal,
    setShowItemModal,
    selectedItemForEdit,
    plantillaItem,
    openNewItemModal,
    openEditItemModal,
    openDuplicarItemModal,
    handleDeleteItem,
    handleReactivarItem,
    handleToggleAlertaStock,
  } = useItemsAcciones({ confirm, setItems });

  // Modal: Conteo Físico Rápido y Específico
  const conteo = useConteoFisico({ userId, setItems });
  const { countModalItem, openCountModal } = conteo;

  // Modal: Categoría
  const {
    showCatModal,
    setShowCatModal,
    catForm,
    setCatForm,
    catFormError,
    isSavingCat,
    openNewCatModal,
    openEditCatModal,
    handleSaveCategoria,
    handleDeleteCategoria,
  } = useCategoriasCrud({ confirm, loadAll });

  // Modal: Vincular Refacción a Servicio (Salida de Stock)
  const vincular = useVincularRefaccion({ items, setItems, activeTab, loadMovimientos, userId });
  const { vincularServicio, openVincularRefaccionModal } = vincular;

  // Zoom de Imagen
  const [zoomSrc, setZoomSrc] = useState(null);

  // Modal: Códigos de barras y etiquetas
  const [codigosModal, setCodigosModal] = useState({ open: false, preselectedItemId: null });

  // Modal: Recepción de mercancía
  const [showRecibirModal, setShowRecibirModal] = useState(false);
  const [itemInicialRecibir, setItemInicialRecibir] = useState(null);

  const handleRecibirExistenteDesdeForm = (item) => {
    setShowItemModal(false);
    setItemInicialRecibir(item);
    setShowRecibirModal(true);
  };

  const handleCerrarRecibirModal = () => {
    setShowRecibirModal(false);
    setItemInicialRecibir(null);
  };

  const handleEntradaRegistrada = (result) => {
    const lineas = Array.isArray(result?.lineas) ? result.lineas : [];
    if (lineas.length === 0) return;
    const porId = new Map();
    for (const l of lineas) {
      porId.set(Number(l.IdItem), l);
    }
    setItems((prev) =>
      (prev || []).map((it) => {
        const cambio = porId.get(Number(it.IdItem ?? it.id_item));
        if (!cambio) return it;
        const costoActualizado =
          cambio.CostoNuevo !== undefined && cambio.CostoNuevo !== cambio.CostoAnterior
            ? cambio.CostoNuevo
            : it.CostoReferencia;
        return {
          ...it,
          StockActual: cambio.StockActual ?? it.StockActual,
          CostoReferencia: costoActualizado,
        };
      })
    );
  };

  const openCodigosModal = (preselectedItemId = null) => {
    setCodigosModal({ open: true, preselectedItemId });
  };

  const closeCodigosModal = () => {
    setCodigosModal({ open: false, preselectedItemId: null });
  };

  const handleCodigoGeneradoEnForm = (idItem, nuevoCodigo) => {
    setItems((prev) =>
      (prev || []).map((it) =>
        Number(it.IdItem ?? it.id_item) === Number(idItem)
          ? { ...it, CodigoBarras: nuevoCodigo }
          : it
      )
    );
  };

  const handleImprimirEtiquetaDesdeForm = (idItem) => {
    openCodigosModal(idItem);
  };

  return (
    <div className="flex flex-col gap-5 pb-12">
      {confirmModal}
      {/* 1. CABECERA & HERO DE CATÁLOGO & STOCK + BANNER DE ERROR */}
      <ItemsHeader
        error={error}
        loadAll={loadAll}
        openNewItemModal={openNewItemModal}
        openNewCatModal={openNewCatModal}
        openCodigosModal={() => openCodigosModal(null)}
        openRecibirModal={() => {
          setItemInicialRecibir(null);
          setShowRecibirModal(true);
        }}
      />

      {/* 2. KPIS RÁPIDOS */}
      <ItemsKpis
        metricas={metricas}
        filtroStock={filtroStock}
        setActiveTab={setActiveTab}
        toggleFiltroStockDesdeKpi={toggleFiltroStockDesdeKpi}
      />

      {/* 3. TABS PRINCIPALES */}
      <ItemsTabs activeTab={activeTab} setActiveTab={setActiveTab} categorias={categorias} />

      {/* TAB 1: PRODUCTOS & STOCK */}
      {activeTab === "ITEMS" && (
        <ItemsTab
          filtros={filtros}
          itemsFiltrados={itemsFiltrados}
          isLoading={isLoading}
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
      )}

      {/* TAB 2: CATEGORÍAS */}
      {activeTab === "CATEGORIAS" && (
        <CategoriasTab
          categorias={categorias}
          items={items}
          openNewCatModal={openNewCatModal}
          openEditCatModal={openEditCatModal}
          handleDeleteCategoria={handleDeleteCategoria}
        />
      )}

      {/* TAB 3: HISTORIAL DE MOVIMIENTOS (KARDEX) */}
      {activeTab === "KARDEX" && (
        <KardexTab
          items={items}
          selectedItem={kardexSelectedItem}
          onSelectItem={(it) => setKardexItemId(Number(it.IdItem ?? it.id_item))}
          onClearItem={() => setKardexItemId(null)}
          movimientos={movimientos}
          movsLoading={movsLoading}
          movsError={movsError}
          loadMovimientos={loadMovimientos}
        />
      )}

      {/* MODAL: CONTEO FÍSICO RÁPIDO & ESPECÍFICO */}
      {countModalItem && <ConteoModal {...conteo} />}

      {/* MODAL: VINCULAR REFACCIÓN A SERVICIO (SALIDA DE STOCK) */}
      {vincularServicio && <VincularRefaccionModal {...vincular} />}

      {/* MODAL: CREAR O EDITAR ITEM COMPLETO (MODULARIZADO) */}
      <ItemFormModal
        isOpen={showItemModal}
        onClose={() => setShowItemModal(false)}
        initialItem={selectedItemForEdit}
        plantillaItem={plantillaItem}
        categorias={categorias}
        onSaveSuccess={loadAll}
        itemsList={items}
        onCodigoGenerado={handleCodigoGeneradoEnForm}
        onImprimirEtiqueta={handleImprimirEtiquetaDesdeForm}
        onAbrirExistente={openEditItemModal}
        onRecibirExistente={handleRecibirExistenteDesdeForm}
      />

      {/* MODAL: CÓDIGOS DE BARRAS Y ETIQUETAS */}
      {codigosModal.open && (
        <CodigosEtiquetasModal
          items={items}
          setItems={setItems}
          user={user}
          confirm={confirm}
          preselectedItemId={codigosModal.preselectedItemId}
          onClose={closeCodigosModal}
        />
      )}

      {/* MODAL: RECEPCIÓN DE MERCANCÍA */}
      <RecibirMercanciaModal
        isOpen={showRecibirModal}
        onClose={handleCerrarRecibirModal}
        articulos={items}
        user={user}
        itemInicial={itemInicialRecibir}
        onEntradaRegistrada={handleEntradaRegistrada}
        onProductoCreado={loadAll}
      />

      {/* MODAL: CREAR O EDITAR CATEGORÍA */}
      {showCatModal && (
        <CategoriaModal
          catForm={catForm}
          setCatForm={setCatForm}
          catFormError={catFormError}
          isSavingCat={isSavingCat}
          setShowCatModal={setShowCatModal}
          handleSaveCategoria={handleSaveCategoria}
        />
      )}

      {/* MODAL: SELECCIONAR CATEGORÍA (CUADRÍCULA CON BUSCADOR) */}
      {showCatPickerModal && (
        <CategoriaPickerModal
          items={items}
          categorias={categorias}
          categoriasParaPicker={categoriasParaPicker}
          countPorCategoria={countPorCategoria}
          catPickerSearch={catPickerSearch}
          setCatPickerSearch={setCatPickerSearch}
          catPickerMacro={catPickerMacro}
          setCatPickerMacro={setCatPickerMacro}
          selectedCategoria={selectedCategoria}
          setSelectedCategoria={setSelectedCategoria}
          filtroMacro={filtroMacro}
          setFiltroMacro={setFiltroMacro}
          setShowCatPickerModal={setShowCatPickerModal}
        />
      )}

      {/* ZOOM DE IMAGEN */}
      {zoomSrc && <ImageZoom zoomSrc={zoomSrc} setZoomSrc={setZoomSrc} />}
    </div>
  );
}
