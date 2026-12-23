import { useMemo } from "react";
import { MARCAS_AUTOMOTRICES, MODELOS_COMUNES } from "../catalogConstants";

// Valores derivados del formulario (opciones, nombre canónico, categorías sugeridas)
export function useItemFormDerivados({
  itemsList,
  categorias,
  activeTab,
  isManualNameEdit,
  manualName,
  autoSubtipo,
  autoMarca,
  autoModelo,
  autoBotones,
  autoForja,
  resTipo,
  resForja,
  servicioNombre,
  refaccionSeleccionadaId,
  editando,
  idCategoria,
}) {
  // Extraer lista de coordenadas únicas existentes para sugerir
  const ubicacionesExistentes = useMemo(() => {
    const set = new Set();
    itemsList.forEach((it) => {
      const u = it.CodigoUbicacion || it.codigo_ubicacion;
      if (u && typeof u === "string" && u.trim()) {
        set.add(u.trim().toUpperCase());
      }
    });
    return Array.from(set).sort();
  }, [itemsList]);

  // Extraer marcas vehiculares dinámicas combinadas (constantes + base de datos)
  const marcasDisponibles = useMemo(() => {
    const set = new Set(MARCAS_AUTOMOTRICES);
    itemsList.forEach((it) => {
      const m = it.CompatibilidadMarca || it.compatibilidad_marca;
      if (m && typeof m === "string") {
        m.split(",").forEach((token) => {
          const clean = token.trim();
          if (clean && clean.length > 1) set.add(clean);
        });
      }
    });
    return Array.from(set).sort();
  }, [itemsList]);

  // Modelos sugeridos para la marca seleccionada
  const modelosSugeridos = useMemo(() => {
    if (!autoMarca) return [];
    const directos = MODELOS_COMUNES[autoMarca] || [];
    // También buscar modelos existentes en la base de datos para esa marca
    const extra = new Set(directos);
    itemsList.forEach((it) => {
      const m = it.CompatibilidadMarca || it.compatibilidad_marca;
      if (m && m.toLowerCase().includes(autoMarca.toLowerCase())) {
        m.split(",").forEach((token) => {
          const clean = token.trim();
          if (clean && clean.toLowerCase() !== autoMarca.toLowerCase()) {
            extra.add(clean);
          }
        });
      }
    });
    return Array.from(extra);
  }, [autoMarca, itemsList]);

  // Refacciones disponibles para vincular a servicios (productos físicos activos)
  const physicalItems = useMemo(() => {
    return itemsList.filter((item) => {
      const esServ = Boolean(item.EsServicio ?? item.es_servicio);
      const act = item.Activo !== false;
      return !esServ && act;
    });
  }, [itemsList]);

  const refaccionOptions = useMemo(() => {
    return [
      { value: "", label: "Ninguna refacción vinculada" },
      ...physicalItems.map((item) => {
        const id = item.IdItem ?? item.id_item;
        const nombre = item.Nombre ?? item.nombre ?? "";
        const stock = item.StockActual ?? item.stock_actual ?? 0;
        const ubi = item.CodigoUbicacion ? ` [${item.CodigoUbicacion}]` : "";
        return {
          value: String(id),
          label: `${nombre} (Stock: ${stock})${ubi}`,
        };
      }),
    ];
  }, [physicalItems]);

  const refaccionSeleccionadaObj = useMemo(() => {
    if (!refaccionSeleccionadaId) return null;
    return physicalItems.find((it) => String(it.IdItem ?? it.id_item) === String(refaccionSeleccionadaId)) || null;
  }, [physicalItems, refaccionSeleccionadaId]);

  // Generador canónico del nombre según la pestaña activa
  const canonicalGeneratedName = useMemo(() => {
    if (activeTab === "SERVICIO") {
      return servicioNombre.trim();
    }

    if (activeTab === "RESIDENCIAL") {
      const t = (resTipo || "").trim().toUpperCase();
      const f = (resForja || "").trim().toUpperCase();
      if (t && f) return `${t} ${f}`;
      if (f) return f;
      return "";
    }

    // AUTOMOTRIZ: [Subtipo] [Marca] [Modelo] [Botones] [Forja]
    const parts = [];
    if (autoSubtipo && autoSubtipo.trim()) parts.push(autoSubtipo.trim());
    if (autoMarca && autoMarca.trim()) parts.push(autoMarca.trim());
    if (autoModelo && autoModelo.trim()) parts.push(autoModelo.trim());
    if (autoBotones && autoBotones.trim() && autoBotones !== "Sin Botones") {
      parts.push(autoBotones.trim());
    }
    if (autoForja && autoForja.trim()) parts.push(`(${autoForja.trim().toUpperCase()})`);

    return parts.join(" ").replace(/\s+/g, " ").trim();
  }, [
    activeTab,
    servicioNombre,
    resTipo,
    resForja,
    autoSubtipo,
    autoMarca,
    autoModelo,
    autoBotones,
    autoForja,
  ]);

  // Nombre final efectivo que se enviará al backend
  const effectiveName = useMemo(() => {
    if (isManualNameEdit) {
      return manualName.trim();
    }
    return canonicalGeneratedName;
  }, [isManualNameEdit, manualName, canonicalGeneratedName]);

  // Categorías sugeridas según la pestaña
  const categoriasFiltradas = useMemo(() => {
    if (activeTab === "SERVICIO") {
      const servCats = categorias.filter(
        (c) => (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("servicio")
      );
      return servCats.length > 0 ? servCats : categorias;
    }
    if (editando) {
      // Al editar se puede pasar a cualquier categoría de producto, sin perder de vista la actual
      return categorias.filter(
        (c) =>
          !(c.Clasificacion || c.clasificacion || "").toLowerCase().includes("servicio") ||
          Number(c.IdCategoria ?? c.id_categoria) === Number(idCategoria)
      );
    }
    if (activeTab === "AUTOMOTRIZ") {
      const autoCats = categorias.filter(
        (c) => (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("automotriz")
      );
      return autoCats.length > 0 ? autoCats : categorias;
    }
    const resCats = categorias.filter((c) => {
      const clas = (c.Clasificacion || c.clasificacion || "").toLowerCase();
      return clas.includes("residencial") || clas.includes("accesorio");
    });
    return resCats.length > 0 ? resCats : categorias;
  }, [categorias, activeTab, editando, idCategoria]);

  return {
    ubicacionesExistentes,
    marcasDisponibles,
    modelosSugeridos,
    refaccionOptions,
    refaccionSeleccionadaObj,
    canonicalGeneratedName,
    effectiveName,
    categoriasFiltradas,
  };
}
