import { useState, useCallback, useEffect } from "react";
import { itemsService } from "../../../services/items.service";

export function usePosCatalogo() {
  // Catálogo completo
  const [catalogo, setCatalogo] = useState({ categorias: [], articulos: [] });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  // Cargar / Refrescar catálogo completo
  const reloadCatalog = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoadingCatalog(true);
    setCatalogError("");
    try {
      const res = await itemsService.getPosCatalogo({
        incluyeItems: true,
        incluyeServicios: true,
        soloConStock: false,
      });
      setCatalogo({
        categorias: Array.isArray(res?.categorias) ? res.categorias : [],
        articulos: Array.isArray(res?.articulos) ? res.articulos : [],
      });
    } catch (err) {
      setCatalogError(err?.message || "Error al cargar catálogo POS.");
    } finally {
      if (showLoading) setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    reloadCatalog(true);
  }, [reloadCatalog]);

  return { catalogo, setCatalogo, isLoadingCatalog, setIsLoadingCatalog, catalogError, setCatalogError, reloadCatalog };
}
