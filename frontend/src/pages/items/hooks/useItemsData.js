import { useCallback, useEffect, useRef, useState } from "react";
import { itemsService } from "../../../services/items.service";
import { categoriaService } from "../../../services/categoria.service";
import { inventarioService } from "../../../services/inventario.service";

const MOVS_SIN_CARGAR = Symbol("movs-sin-cargar");

export function useItemsData(activeTab, kardexItemId = null) {
  // Estado general
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Datos principales
  const [items, setItems] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [movsLoading, setMovsLoading] = useState(false);
  const [movsError, setMovsError] = useState(null);
  const [movsTargetKey, setMovsTargetKey] = useState(MOVS_SIN_CARGAR);

  // Control de vigencia para evitar que una respuesta vieja pise una más reciente
  const movsRequestIdRef = useRef(0);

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
    const requestId = ++movsRequestIdRef.current;
    setMovsLoading(true);
    setMovsError(null);
    setMovimientos([]);
    try {
      const params =
        kardexItemId != null
          ? { idItem: kardexItemId, limit: 200 }
          : { limit: 100 };
      const res = await inventarioService.getMovimientos(params);
      if (requestId !== movsRequestIdRef.current) return;
      setMovimientos(Array.isArray(res) ? res : []);
      setMovsTargetKey(kardexItemId);
    } catch {
      if (requestId !== movsRequestIdRef.current) return;
      setMovimientos([]);
      setMovsError("No se pudieron cargar los movimientos.");
      setMovsTargetKey(kardexItemId);
    } finally {
      if (requestId === movsRequestIdRef.current) {
        setMovsLoading(false);
      }
    }
  }, [kardexItemId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab !== "KARDEX") return undefined;
    loadMovimientos();
    return () => {
      movsRequestIdRef.current += 1;
      setMovsLoading(false);
    };
  }, [activeTab, loadMovimientos]);

  const movsDesactualizados = activeTab === "KARDEX" && movsTargetKey !== kardexItemId;

  return {
    isLoading,
    error,
    items,
    setItems,
    categorias,
    movimientos: movsDesactualizados ? [] : movimientos,
    movsLoading: movsLoading || movsDesactualizados,
    movsError: movsDesactualizados ? null : movsError,
    loadAll,
    loadMovimientos,
  };
}
