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
import ImageZoom from "./components/ImageZoom";

export default function ItemsPage() {
  const { user } = useAuth();
  const userId = user?.IdUsuario ?? user?.id_usuario ?? 1;
  const { confirm, modal: confirmModal } = useConfirmModal();

  // Tabs: ITEMS | CATEGORIAS | KARDEX
  const [activeTab, setActiveTab] = useState("ITEMS");

  // Datos principales (items, categorías, kardex)
  const { isLoading, error, items, setItems, categorias, movimientos, movsLoading, loadAll, loadMovimientos } =
    useItemsData(activeTab);

  // Filtros de Items + Picker de categorías
  const filtros = useItemsFiltros(items, categorias);
  const {
    filtroStock,
    setFiltroStock,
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
    itemsFiltrados,
    metricas,
  } = filtros;

  // Modal: Edición / Creación de Item (Gestionado por ItemFormModal) y acciones de item
  const {
    showItemModal,
    setShowItemModal,
    selectedItemForEdit,
    openNewItemModal,
    openEditItemModal,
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

  return (
    <div className="flex flex-col gap-5 pb-12">
      {confirmModal}
      {/* 1. CABECERA & HERO DE CATÁLOGO & STOCK + BANNER DE ERROR */}
      <ItemsHeader
        error={error}
        loadAll={loadAll}
        openNewItemModal={openNewItemModal}
        openNewCatModal={openNewCatModal}
      />

      {/* 2. KPIS RÁPIDOS */}
      <ItemsKpis
        metricas={metricas}
        filtroStock={filtroStock}
        setActiveTab={setActiveTab}
        setFiltroStock={setFiltroStock}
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
          openVincularRefaccionModal={openVincularRefaccionModal}
          openEditItemModal={openEditItemModal}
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
        <KardexTab movimientos={movimientos} movsLoading={movsLoading} loadMovimientos={loadMovimientos} />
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
        categorias={categorias}
        onSaveSuccess={loadAll}
        itemsList={items}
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
