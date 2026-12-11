import { useState, useEffect, useCallback, useRef } from "react";
import { itemsService } from "../../../services/items.service";
import { useItemFormDerivados } from "./useItemFormDerivados";
import { useDuplicadoNombre } from "./useDuplicadoNombre";

export function useItemForm({
  isOpen,
  onClose,
  initialItem = null,
  categorias = [],
  onSaveSuccess,
  itemsList = [],
}) {
  // Pestañas / Modos: AUTOMOTRIZ | RESIDENCIAL | SERVICIO
  const [activeTab, setActiveTab] = useState("AUTOMOTRIZ");

  // Si el producto ya se creó pero falló la imagen, el reintento debe actualizar (no crear de nuevo).
  const createdItemIdRef = useRef(null);

  // Modo edición manual del nombre canónico
  const [isManualNameEdit, setIsManualNameEdit] = useState(false);
  const [manualName, setManualName] = useState("");

  // Atributos Automotrices para generador canónico
  const [autoSubtipo, setAutoSubtipo] = useState("Carcasa Abatible");
  const [autoMarca, setAutoMarca] = useState("");
  const [autoModelo, setAutoModelo] = useState("");
  const [autoBotones, setAutoBotones] = useState("3 Botones");
  const [autoForja, setAutoForja] = useState("");
  const [autoChip, setAutoChip] = useState("");
  const [autoFrecuencia, setAutoFrecuencia] = useState("");

  // Atributos Residenciales
  const [resTipo, setResTipo] = useState("CASA");
  const [resForja, setResForja] = useState("");

  // Atributos de Servicio
  const [servicioNombre, setServicioNombre] = useState("");
  const [vincularRefaccionServicio, setVincularRefaccionServicio] = useState(false);
  const [refaccionSeleccionadaId, setRefaccionSeleccionadaId] = useState("");
  const [refaccionCantidadServicio, setRefaccionCantidadServicio] = useState("1");

  // Campos Comunes
  const [idCategoria, setIdCategoria] = useState("");
  const [precioVenta, setPrecioVenta] = useState("");
  const [costoReferencia, setCostoReferencia] = useState("");
  const [codigoUbicacion, setCodigoUbicacion] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [activo, setActivo] = useState(true);

  // Control de Stock
  const [alertaStock, setAlertaStock] = useState(true);
  const [stockActual, setStockActual] = useState("0");
  const [stockMinimo, setStockMinimo] = useState("5");

  // Fotografía
  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [remoteImageUrl, setRemoteImageUrl] = useState("");
  const [eliminarFoto, setEliminarFoto] = useState(false);

  // Estados de control
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  // Detección de duplicado en vivo
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

  const {
    ubicacionesExistentes,
    marcasDisponibles,
    modelosSugeridos,
    refaccionOptions,
    refaccionSeleccionadaObj,
    canonicalGeneratedName,
    effectiveName,
    categoriasFiltradas,
  } = useItemFormDerivados({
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
  });

  // Inicializar o resetear formulario al abrir modal
  useEffect(() => {
    if (!isOpen) return;
    createdItemIdRef.current = null;

    if (initialItem) {
      // Modo Edición
      const esServ = Boolean(initialItem.EsServicio);
      const isAuto =
        Boolean(initialItem.CompatibilidadMarca) ||
        Boolean(initialItem.TipoChip) ||
        Boolean(initialItem.Frecuencia) ||
        (initialItem.Nombre || "").toLowerCase().includes("carcasa") ||
        (initialItem.Nombre || "").toLowerCase().includes("chip");

      const tab = esServ ? "SERVICIO" : isAuto ? "AUTOMOTRIZ" : "RESIDENCIAL";
      setActiveTab(tab);

      setIsManualNameEdit(true);
      setManualName(initialItem.Nombre || "");

      // Cargar datos existentes
      setServicioNombre(initialItem.Nombre || "");
      setAutoMarca(initialItem.CompatibilidadMarca || "");
      setAutoChip(initialItem.TipoChip || "");
      setAutoFrecuencia(initialItem.Frecuencia || "");
      setIdCategoria(initialItem.IdCategoria ? String(initialItem.IdCategoria) : "");
      setPrecioVenta(initialItem.PrecioVenta != null ? String(initialItem.PrecioVenta) : "");
      setCostoReferencia(initialItem.CostoReferencia != null ? String(initialItem.CostoReferencia) : "");
      setCodigoUbicacion(initialItem.CodigoUbicacion || "");
      setDescripcion(initialItem.Descripcion || "");
      setActivo(initialItem.Activo !== false);
      setAlertaStock(Boolean(initialItem.AlertaStock));
      setStockActual(initialItem.StockActual != null ? String(initialItem.StockActual) : "0");
      setStockMinimo(initialItem.StockMinimo != null ? String(initialItem.StockMinimo) : "2");
      setCurrentImageUrl(initialItem.ImagenUrl || null);

      const refId = initialItem.IdItemRefaccion ?? initialItem.id_item_refaccion;
      const refCant = initialItem.CantidadRefaccion ?? initialItem.cantidad_refaccion ?? 1;
      setVincularRefaccionServicio(Boolean(refId));
      setRefaccionSeleccionadaId(refId ? String(refId) : "");
      setRefaccionCantidadServicio(String(refCant || 1));
    } else {
      // Modo Creación: Valores limpios por defecto
      setActiveTab("AUTOMOTRIZ");
      setIsManualNameEdit(false);
      setManualName("");
      setAutoSubtipo("Carcasa Abatible");
      setAutoMarca("");
      setAutoModelo("");
      setAutoBotones("3 Botones");
      setAutoForja("");
      setAutoChip("");
      setAutoFrecuencia("");
      setResTipo("CASA");
      setResForja("");
      setServicioNombre("");
      setVincularRefaccionServicio(false);
      setRefaccionSeleccionadaId("");
      setRefaccionCantidadServicio("1");
      setPrecioVenta("");
      setCostoReferencia("");
      setCodigoUbicacion("");
      setDescripcion("");
      setActivo(true);
      setAlertaStock(true);
      setStockActual("0");
      setStockMinimo("2");
      setCurrentImageUrl(null);

      // Auto-seleccionar primera categoría automotriz si existe
      const primeraAuto = categorias.find((c) =>
        (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("automotriz")
      );
      if (primeraAuto) {
        setIdCategoria(String(primeraAuto.IdCategoria ?? primeraAuto.id_categoria));
      } else if (categorias.length > 0) {
        setIdCategoria(String(categorias[0].IdCategoria ?? categorias[0].id_categoria));
      }
    }

    setUploadFile(null);
    setRemoteImageUrl("");
    setEliminarFoto(false);
    setFormError(null);
    setDuplicateWarning(null);
  }, [isOpen, initialItem, categorias]);

  // Al cambiar de pestaña en modo creación, preseleccionar categoría afín
  const handleTabChange = useCallback(
    (nextTab) => {
      setActiveTab(nextTab);
      setIsManualNameEdit(false);
      setDuplicateWarning(null);

      if (!initialItem) {
        if (nextTab === "SERVICIO") {
          const catServ = categorias.find(
            (c) =>
              (c.NombreCategoria || c.nombre || "").toLowerCase().includes("servicio") ||
              (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("servicio")
          );
          if (catServ) setIdCategoria(String(catServ.IdCategoria ?? catServ.id_categoria));
        } else if (nextTab === "AUTOMOTRIZ") {
          const catAuto = categorias.find((c) =>
            (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("automotriz")
          );
          if (catAuto) setIdCategoria(String(catAuto.IdCategoria ?? catAuto.id_categoria));
        } else {
          const catRes = categorias.find((c) =>
            (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("residencial")
          );
          if (catRes) setIdCategoria(String(catRes.IdCategoria ?? catRes.id_categoria));
        }
      }
    },
    [categorias, initialItem]
  );

  // Verificación de duplicado en vivo (con debounce de 400ms)
  useDuplicadoNombre({ effectiveName, initialItem, setDuplicateWarning, setIsCheckingDuplicate });

  // Manejador de Guardado
  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);

    const nombreFinal = effectiveName;
    if (!nombreFinal) {
      setFormError("El nombre del producto o servicio es obligatorio.");
      return;
    }
    if (!idCategoria) {
      setFormError("Por favor selecciona una categoría.");
      return;
    }
    const precio = Number(precioVenta);
    if (!Number.isFinite(precio) || precio < 0) {
      setFormError("El precio de venta debe ser un número mayor o igual a 0.");
      return;
    }

    setIsSaving(true);
    try {
      const isService = activeTab === "SERVICIO";

      // Armar compatibilidad de marca para automotriz
      let marcaComp = null;
      if (activeTab === "AUTOMOTRIZ") {
        const marcaTokens = [];
        if (autoMarca.trim()) marcaTokens.push(autoMarca.trim());
        if (autoModelo.trim()) marcaTokens.push(autoModelo.trim());
        marcaComp = marcaTokens.length > 0 ? marcaTokens.join(", ") : null;
      }

      const payload = {
        Nombre: nombreFinal,
        Descripcion: descripcion.trim() || null,
        IdCategoria: Number(idCategoria),
        PrecioVenta: precio,
        CostoReferencia: !isService && costoReferencia ? Number(costoReferencia) : 0,
        EsServicio: isService,
        StockActual: isService ? 0 : Math.max(0, parseInt(stockActual || 0, 10)),
        StockMinimo: isService ? 0 : Math.max(0, parseInt(stockMinimo || 2, 10)),
        CompatibilidadMarca: marcaComp,
        TipoChip: activeTab === "AUTOMOTRIZ" ? autoChip.trim() || null : null,
        Frecuencia: activeTab === "AUTOMOTRIZ" ? autoFrecuencia.trim() || null : null,
        Activo: Boolean(activo),
        CodigoUbicacion: !isService && codigoUbicacion.trim() ? codigoUbicacion.trim().toUpperCase() : null,
        AlertaStock: isService ? false : Boolean(alertaStock),
        IdItemRefaccion: isService && vincularRefaccionServicio && refaccionSeleccionadaId ? Number(refaccionSeleccionadaId) : null,
        CantidadRefaccion: isService && vincularRefaccionServicio && refaccionSeleccionadaId ? Math.max(1, parseInt(refaccionCantidadServicio, 10) || 1) : 1,
      };

      if (eliminarFoto && !uploadFile && !remoteImageUrl.trim()) {
        payload.ImagenUrl = null;
      }

      let savedItem = null;
      const itemId = initialItem?.IdItem || initialItem?.id_item || createdItemIdRef.current;

      if (itemId) {
        savedItem = await itemsService.actualizarItem(itemId, payload);
      } else {
        savedItem = await itemsService.crearItem(payload);
      }

      const targetId = savedItem?.IdItem ?? savedItem?.insertId ?? savedItem?.id_item ?? itemId;
      if (!itemId && targetId) createdItemIdRef.current = targetId;

      // Gestión de imagen física o remota
      if (targetId && eliminarFoto && !uploadFile && !remoteImageUrl.trim()) {
        try {
          await itemsService.eliminarImagen(targetId);
        } catch (err) {
          console.warn("Aviso al borrar imagen:", err);
        }
      }

      try {
        if (targetId && uploadFile) {
          await itemsService.subirImagen(targetId, uploadFile);
        } else if (targetId && remoteImageUrl.trim()) {
          await itemsService.subirImagenDesdeUrl(targetId, remoteImageUrl.trim());
        }
      } catch (imgErr) {
        // El producto ya quedó guardado: refrescamos la lista y dejamos el modal abierto para reintentar la imagen.
        if (onSaveSuccess) await onSaveSuccess();
        setFormError(`El producto se guardó, pero la imagen no: ${imgErr?.message || "error desconocido"}`);
        return;
      }

      if (onSaveSuccess) await onSaveSuccess();
      onClose();
    } catch (err) {
      setFormError(err?.message || "Ocurrió un error al guardar el elemento.");
    } finally {
      setIsSaving(false);
    }
  }

  return {
    activeTab,
    isManualNameEdit,
    setIsManualNameEdit,
    manualName,
    setManualName,
    autoSubtipo,
    setAutoSubtipo,
    autoMarca,
    setAutoMarca,
    autoModelo,
    setAutoModelo,
    autoBotones,
    setAutoBotones,
    autoForja,
    setAutoForja,
    autoChip,
    setAutoChip,
    autoFrecuencia,
    setAutoFrecuencia,
    resTipo,
    setResTipo,
    resForja,
    setResForja,
    servicioNombre,
    setServicioNombre,
    vincularRefaccionServicio,
    setVincularRefaccionServicio,
    refaccionSeleccionadaId,
    setRefaccionSeleccionadaId,
    refaccionCantidadServicio,
    setRefaccionCantidadServicio,
    idCategoria,
    setIdCategoria,
    precioVenta,
    setPrecioVenta,
    costoReferencia,
    setCostoReferencia,
    codigoUbicacion,
    setCodigoUbicacion,
    descripcion,
    setDescripcion,
    activo,
    setActivo,
    alertaStock,
    setAlertaStock,
    stockActual,
    setStockActual,
    stockMinimo,
    setStockMinimo,
    currentImageUrl,
    uploadFile,
    setUploadFile,
    remoteImageUrl,
    setRemoteImageUrl,
    eliminarFoto,
    setEliminarFoto,
    isSaving,
    formError,
    duplicateWarning,
    isCheckingDuplicate,
    ubicacionesExistentes,
    marcasDisponibles,
    modelosSugeridos,
    refaccionOptions,
    refaccionSeleccionadaObj,
    canonicalGeneratedName,
    effectiveName,
    categoriasFiltradas,
    handleTabChange,
    handleSubmit,
  };
}
