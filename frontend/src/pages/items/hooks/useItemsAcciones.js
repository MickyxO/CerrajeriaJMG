import { useState } from "react";
import { itemsService } from "../../../services/items.service";

export function useItemsAcciones({ confirm, setItems }) {
  // Modal: Edición / Creación de Item (Gestionado por ItemFormModal)
  const [showItemModal, setShowItemModal] = useState(false);
  const [selectedItemForEdit, setSelectedItemForEdit] = useState(null);
  const [plantillaItem, setPlantillaItem] = useState(null);

  // -------------------------------------------------------------
  // ACCIONES DE ITEM (CREAR / EDITAR / DUPLICAR)
  // -------------------------------------------------------------
  function openNewItemModal() {
    setSelectedItemForEdit(null);
    setPlantillaItem(null);
    setShowItemModal(true);
  }

  function openEditItemModal(item) {
    setSelectedItemForEdit(item);
    setPlantillaItem(null);
    setShowItemModal(true);
  }

  function openDuplicarItemModal(item) {
    setSelectedItemForEdit(null);
    setPlantillaItem(item);
    setShowItemModal(true);
  }

  async function handleDeleteItem(item) {
    const ok = await confirm({
      title: "Desactivar Producto / Servicio",
      message: `¿Estás seguro de que deseas desactivar "${item.Nombre}"? Podrás consultarlo y reactivarlo en cualquier momento desde el filtro de Inactivos.`,
      confirmText: "Desactivar",
      cancelText: "Cancelar",
      tone: "danger",
    });
    if (!ok) return;

    try {
      await itemsService.eliminarItem(item.IdItem);
      setItems((prev) =>
        prev.map((it) => (it.IdItem === item.IdItem ? { ...it, Activo: false } : it))
      );
    } catch (err) {
      alert(err?.message || "No se pudo desactivar el item.");
    }
  }

  async function handleReactivarItem(item) {
    try {
      await itemsService.actualizarItem(item.IdItem, { Activo: true });
      setItems((prev) =>
        prev.map((it) => (it.IdItem === item.IdItem ? { ...it, Activo: true } : it))
      );
    } catch (err) {
      alert(err?.message || "No se pudo reactivar el item.");
    }
  }

  async function handleToggleAlertaStock(item) {
    const nuevoValor = !item.AlertaStock;
    try {
      await itemsService.actualizarItem(item.IdItem, { AlertaStock: nuevoValor });
      setItems((prev) =>
        prev.map((it) => (it.IdItem === item.IdItem ? { ...it, AlertaStock: nuevoValor } : it))
      );
    } catch (err) {
      alert(err?.message || "No se pudo actualizar el control de stock.");
    }
  }

  return {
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
  };
}
