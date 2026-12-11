import { useCallback, useEffect, useState } from "react";
import { itemsService } from "../../../services/items.service";
import { categoriaService } from "../../../services/categoria.service";
import { inventarioService } from "../../../services/inventario.service";

export function useItemsData(activeTab) {
  // Estado general
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Datos principales
  const [items, setItems] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [movsLoading, setMovsLoading] = useState(false);

  // Carga de datos
  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [itemsRes, catsRes] = await Promise.all([
        itemsService.getItems({ incluyeInactivos: true }),
        categoriaService.getCategorias(),
      ]);
      setItems(Array.isArray(itemsRes) ? itemsRes : []);
      setCategorias(Array.isArray(catsRes) ? catsRes : []);
    } catch (e) {
      setError(e?.message || "Error al cargar catálogo");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadMovimientos = useCallback(async () => {
    setMovsLoading(true);
    try {
      const res = await inventarioService.getMovimientos({ limit: 100 });
      setMovimientos(Array.isArray(res) ? res : []);
    } catch {
      setMovimientos([]);
    } finally {
      setMovsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === "KARDEX") {
      loadMovimientos();
    }
  }, [activeTab, loadMovimientos]);

  return {
    isLoading,
    error,
    items,
    setItems,
    categorias,
    movimientos,
    movsLoading,
    loadAll,
    loadMovimientos,
  };
}
