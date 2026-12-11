import { useState } from "react";
import { categoriaService } from "../../../services/categoria.service";
import { emptyCategoriaForm } from "../utils/categoria";

export function useCategoriasCrud({ confirm, loadAll }) {
  // Modal: Categoría
  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState(emptyCategoriaForm());
  const [catFormError, setCatFormError] = useState(null);
  const [isSavingCat, setIsSavingCat] = useState(false);

  // -------------------------------------------------------------
  // ACCIONES DE CATEGORÍAS
  // -------------------------------------------------------------
  function openNewCatModal() {
    setCatForm(emptyCategoriaForm());
    setCatFormError(null);
    setShowCatModal(true);
  }

  function openEditCatModal(cat) {
    setCatForm({
      IdCategoria: cat.IdCategoria ?? cat.id_categoria,
      NombreCategoria: cat.NombreCategoria ?? cat.nombre ?? "",
      Clasificacion: cat.Clasificacion ?? cat.clasificacion ?? "Automotriz",
      ImagenUrl: cat.ImagenUrl ?? cat.imagen_url ?? null,
    });
    setCatFormError(null);
    setShowCatModal(true);
  }

  async function handleSaveCategoria(e) {
    e.preventDefault();
    setCatFormError(null);
    if (!catForm.NombreCategoria.trim()) {
      setCatFormError("El nombre de la categoría es requerido.");
      return;
    }

    setIsSavingCat(true);
    try {
      const payload = {
        NombreCategoria: catForm.NombreCategoria.trim(),
        Nombre: catForm.NombreCategoria.trim(),
        Clasificacion: catForm.Clasificacion.trim() || "Automotriz",
      };

      if (catForm.IdCategoria) {
        await categoriaService.actualizarCategoria(catForm.IdCategoria, payload);
      } else {
        await categoriaService.crearCategoria(payload);
      }

      await loadAll();
      setShowCatModal(false);
    } catch (err) {
      setCatFormError(err?.message || "Error al guardar categoría.");
    } finally {
      setIsSavingCat(false);
    }
  }

  async function handleDeleteCategoria(cat) {
    const id = cat.IdCategoria ?? cat.id_categoria;
    const name = cat.NombreCategoria ?? cat.nombre;
    const ok = await confirm({
      title: "Eliminar Categoría",
      message: `¿Estás seguro de que deseas eliminar la categoría "${name}"?`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      tone: "danger",
    });
    if (!ok) return;

    try {
      await categoriaService.eliminarCategoria(id);
      await loadAll();
    } catch (err) {
      alert(err?.message || "No se pudo eliminar la categoría.");
    }
  }

  return {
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
  };
}
