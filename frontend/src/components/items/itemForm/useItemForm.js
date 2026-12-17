import { useState, useEffect, useCallback, useRef } from "react";
import { itemsService } from "../../../services/items.service";
import { useItemFormDerivados } from "./useItemFormDerivados";
import { useDuplicadoNombre } from "./useDuplicadoNombre";
import { useCatalogoVehiculos } from "../../../hooks/useCatalogoVehiculos";
import { ANIO_MINIMO_VEHICULO, obtenerAnioMaximoVehiculo } from "../../../utils/compatibilidad";

export function useItemForm({
  isOpen,
  onClose,
  initialItem = null,
  categorias = [],
  onSaveSuccess,
  itemsList = [],
  onCodigoGenerado,
  onImprimirEtiqueta,
  codigoBarrasInicial = "",
  stockLoRecibe = false,
}) {
  // Pestañas / Modos: AUTOMOTRIZ | RESIDENCIAL | SERVICIO
  const [activeTab, setActiveTab] = useState("AUTOMOTRIZ");

  // Si el producto ya se creó pero falló la imagen, el reintento debe actualizar (no crear de nuevo).
  const createdItemIdRef = useRef(null);
  const [createdItemId, setCreatedItemId] = useState(null);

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

  // Atributos de Servicio y Kit de refacciones
  const [servicioNombre, setServicioNombre] = useState("");
  const [kitComponentes, setKitComponentes] = useState([]);
  const [kitCargadoId, setKitCargadoId] = useState(null);

  // Compatibilidad vehicular estructurada
  const [compatibilidades, setCompatibilidades] = useState([]);
  const [compatCargadoId, setCompatCargadoId] = useState(null);

  // Campos Comunes
  const [idCategoria, setIdCategoria] = useState("");
  const [precioVenta, setPrecioVenta] = useState("");
  const [costoReferencia, setCostoReferencia] = useState("");
  const [codigoUbicacion, setCodigoUbicacion] = useState("");
  const [codigoBarras, setCodigoBarras] = useState("");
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
  const [codigoGeneradoPorId, setCodigoGeneradoPorId] = useState({});
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [barcodeError, setBarcodeError] = useState(null);

  // Detección de duplicado en vivo
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false);

  const {
    marcas: marcasVehiculo,
    cargarModelosDeMarca,
    obtenerModelosSugeridos,
  } = useCatalogoVehiculos({ activo: isOpen });

  const {
    ubicacionesExistentes,
    marcasDisponibles,
    modelosSugeridos,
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
    refaccionSeleccionadaId: "",
  });

  // Inicializar o resetear formulario al abrir modal
  useEffect(() => {
    if (!isOpen) return;
    createdItemIdRef.current = null;
    setCreatedItemId(null);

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
      setCodigoBarras(initialItem.CodigoBarras ?? initialItem.codigo_barras ?? "");
      setDescripcion(initialItem.Descripcion || "");
      setActivo(initialItem.Activo !== false);
      setAlertaStock(Boolean(initialItem.AlertaStock));
      setStockActual(initialItem.StockActual != null ? String(initialItem.StockActual) : "0");
      setStockMinimo(initialItem.StockMinimo != null ? String(initialItem.StockMinimo) : "2");
      setCurrentImageUrl(initialItem.ImagenUrl || null);

      setKitComponentes([]);
      setKitCargadoId(null);
      setCompatibilidades([]);
      setCompatCargadoId(null);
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
      setKitComponentes([]);
      setKitCargadoId("nuevo");
      setCompatibilidades([]);
      setCompatCargadoId("nuevo");
      setPrecioVenta("");
      setCostoReferencia("");
      setCodigoUbicacion("");
      setCodigoBarras(codigoBarrasInicial || "");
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
  }, [isOpen, initialItem, categorias, codigoBarrasInicial]);

  // Al cambiar de pestaña en modo creación, preseleccionar categoría afín
  const handleTabChange = useCallback(
    (nextTab) => {
      setActiveTab(nextTab);
      setDuplicateWarning(null);

      if (!initialItem) {
        setIsManualNameEdit(false);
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

  // Cargar kit de refacciones y compatibilidad vehicular al editar un artículo existente
  const editItemId = isOpen && initialItem ? (initialItem.IdItem ?? initialItem.id_item ?? null) : null;
  const esEdicion = Boolean(editItemId || createdItemId);
  const esEditServicio = Boolean(initialItem?.EsServicio);

  useEffect(() => {
    if (!editItemId) return undefined;
    let cancelado = false;

    if (esEditServicio) {
      itemsService
        .getComponentes(editItemId)
        .then((rows) => {
          if (cancelado) return;
          if (Array.isArray(rows) && rows.length > 0) {
            setKitComponentes(
              rows.map((r) => ({
                IdItem: r.IdItem ?? r.IdItemHijo,
                Nombre: r.Nombre,
                Cantidad: Number(r.Cantidad) || 1,
                StockActual: r.StockActual ?? 0,
                CodigoUbicacion: r.CodigoUbicacion || null,
              }))
            );
          } else if (initialItem?.IdItemRefaccion || initialItem?.id_item_refaccion) {
            const refId = Number(initialItem.IdItemRefaccion ?? initialItem.id_item_refaccion);
            const matched = itemsList.find((it) => Number(it.IdItem ?? it.id_item) === refId);
            setKitComponentes([
              {
                IdItem: refId,
                Nombre: matched?.Nombre || initialItem.NombreRefaccionVinculada || `Refacción #${refId}`,
                Cantidad: Number(initialItem.CantidadRefaccion ?? initialItem.cantidad_refaccion ?? 1) || 1,
                StockActual: matched?.StockActual ?? initialItem.StockRefaccionVinculada ?? 0,
                CodigoUbicacion: matched?.CodigoUbicacion || initialItem.UbicacionRefaccionVinculada || null,
              },
            ]);
          } else {
            setKitComponentes([]);
          }
          setKitCargadoId(editItemId);
        })
        .catch(() => {
          if (!cancelado) setKitCargadoId(editItemId);
        });
    }

    itemsService
      .getCompatibilidad(editItemId)
      .then((rows) => {
        if (cancelado) return;
        const mapeadas = Array.isArray(rows)
          ? rows.map((r, i) => ({
              _uid: `${r.Id || i}-${Date.now()}`,
              marca: r.Marca || "",
              modelo: r.Modelo || "",
              anioDesde: r.AnioDesde != null ? String(r.AnioDesde) : "",
              anioHasta: r.AnioHasta != null ? String(r.AnioHasta) : "",
            }))
          : [];
        setCompatibilidades(mapeadas);
        setCompatCargadoId(editItemId);
        const marcasUnicas = [...new Set(mapeadas.map((m) => m.marca).filter(Boolean))];
        marcasUnicas.forEach((m) => cargarModelosDeMarca(m));
      })
      .catch(() => {
        if (!cancelado) setCompatCargadoId(editItemId);
      });

    return () => {
      cancelado = true;
    };
  }, [editItemId, esEditServicio, initialItem, itemsList, cargarModelosDeMarca]);

  const cargandoKit = Boolean(editItemId && esEditServicio && kitCargadoId !== editItemId);
  const cargandoCompatibilidad = Boolean(editItemId && compatCargadoId !== editItemId);

  const codigoGuardado =
    (editItemId && codigoGeneradoPorId[editItemId]) ||
    String(initialItem?.CodigoBarras ?? initialItem?.codigo_barras ?? "").trim();

  const handleGenerarCodigoInterno = useCallback(async () => {
    const id = Number(editItemId);
    if (!Number.isInteger(id) || id <= 0 || isGeneratingBarcode) return;
    setBarcodeError(null);
    setIsGeneratingBarcode(true);
    try {
      const res = await itemsService.generarCodigosBarras({ idsItems: [id] });
      const generado = Array.isArray(res?.generados) ? res.generados[0] : null;
      if (generado?.CodigoBarras) {
        setCodigoBarras(generado.CodigoBarras);
        setCodigoGeneradoPorId((prev) => ({ ...prev, [id]: generado.CodigoBarras }));
        onCodigoGenerado?.(id, generado.CodigoBarras);
      } else {
        const omitido = Array.isArray(res?.omitidos) ? res.omitidos[0] : null;
        setBarcodeError(
          omitido?.Motivo
            ? `No se generó el código: ${omitido.Motivo}.`
            : "No se pudo asignar el código de barras."
        );
      }
    } catch (err) {
      setBarcodeError(err?.message || "No se pudo generar el código de barras.");
    } finally {
      setIsGeneratingBarcode(false);
    }
  }, [editItemId, isGeneratingBarcode, onCodigoGenerado]);

  const handleAbrirImprimirEtiqueta = useCallback(() => {
    if (!editItemId || !codigoGuardado) return;
    onImprimirEtiqueta?.(Number(editItemId));
  }, [editItemId, codigoGuardado, onImprimirEtiqueta]);

  // Acciones de Kit de refacciones
  const handleAgregarComponenteKit = useCallback((part) => {
    const id = Number(part.IdItem ?? part.id_item);
    if (!id) return;
    setKitComponentes((prev) => {
      const idx = prev.findIndex((c) => Number(c.IdItem) === id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, Cantidad: Number(c.Cantidad || 1) + 1 } : c));
      }
      return [
        ...prev,
        {
          IdItem: id,
          Nombre: part.Nombre || `Refacción #${id}`,
          Cantidad: 1,
          StockActual: part.StockActual ?? 0,
          CodigoUbicacion: part.CodigoUbicacion || null,
        },
      ];
    });
  }, []);

  const handleCambiarCantidadKit = useCallback((idItem, valor) => {
    const num = Math.max(1, parseInt(valor, 10) || 1);
    setKitComponentes((prev) =>
      prev.map((c) => (Number(c.IdItem) === Number(idItem) ? { ...c, Cantidad: num } : c))
    );
  }, []);

  const handleQuitarComponenteKit = useCallback((idItem) => {
    setKitComponentes((prev) => prev.filter((c) => Number(c.IdItem) !== Number(idItem)));
  }, []);

  const handleMoverComponenteKit = useCallback((fromIdx, toIdx) => {
    setKitComponentes((prev) => {
      if (toIdx < 0 || toIdx >= prev.length) return prev;
      const copia = prev.slice();
      const [movido] = copia.splice(fromIdx, 1);
      copia.splice(toIdx, 0, movido);
      return copia;
    });
  }, []);

  // Acciones de Compatibilidad vehicular
  const handleAgregarFilaCompatibilidad = useCallback(() => {
    setCompatibilidades((prev) => [
      ...prev,
      {
        _uid: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        marca: autoMarca.trim() || "",
        modelo: autoModelo.trim() || "",
        anioDesde: "",
        anioHasta: "",
      },
    ]);
  }, [autoMarca, autoModelo]);

  const handleActualizarFilaCompatibilidad = useCallback((idx, campo, valor) => {
    setCompatibilidades((prev) =>
      prev.map((fila, i) => (i === idx ? { ...fila, [campo]: valor } : fila))
    );
  }, []);

  const handleQuitarFilaCompatibilidad = useCallback((idx) => {
    setCompatibilidades((prev) => prev.filter((_, i) => i !== idx));
  }, []);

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

    // Validar compatibilidades vehiculares antes de guardar
    const isService = activeTab === "SERVICIO";
    const anioMax = obtenerAnioMaximoVehiculo();
    const compatPayload = [];
    if (!isService) {
      for (let i = 0; i < compatibilidades.length; i++) {
        const f = compatibilidades[i];
        const marcaLimpia = String(f.marca || "").trim();
        if (!marcaLimpia) {
          setFormError(`La fila #${i + 1} de compatibilidad requiere una marca vehicular.`);
          return;
        }
        const desde = String(f.anioDesde || "").trim() ? Number(f.anioDesde) : null;
        const hasta = String(f.anioHasta || "").trim() ? Number(f.anioHasta) : null;
        if (desde !== null && (!Number.isInteger(desde) || desde < ANIO_MINIMO_VEHICULO || desde > anioMax)) {
          setFormError(`El año desde en la fila #${i + 1} debe estar entre ${ANIO_MINIMO_VEHICULO} y ${anioMax}.`);
          return;
        }
        if (hasta !== null && (!Number.isInteger(hasta) || hasta < ANIO_MINIMO_VEHICULO || hasta > anioMax)) {
          setFormError(`El año hasta en la fila #${i + 1} debe estar entre ${ANIO_MINIMO_VEHICULO} y ${anioMax}.`);
          return;
        }
        if (desde !== null && hasta !== null && desde > hasta) {
          setFormError(`En la fila #${i + 1} de compatibilidad, el año desde (${desde}) no puede ser mayor al año hasta (${hasta}).`);
          return;
        }
        compatPayload.push({
          marca: marcaLimpia,
          modelo: String(f.modelo || "").trim() || null,
          anioDesde: desde,
          anioHasta: hasta,
        });
      }
    }

    setIsSaving(true);
    try {
      // Armar compatibilidad de marca para automotriz (mantiene compatibilidad con columna legada)
      let marcaComp = null;
      if (activeTab === "AUTOMOTRIZ") {
        const marcaTokens = [];
        if (autoMarca.trim()) marcaTokens.push(autoMarca.trim());
        if (autoModelo.trim()) marcaTokens.push(autoModelo.trim());
        marcaComp = marcaTokens.length > 0 ? marcaTokens.join(", ") : null;
      }
      if (!marcaComp && compatPayload.length > 0) {
        marcaComp = [...new Set(compatPayload.map((c) => c.marca))].join(", ").slice(0, 255);
      }

      const primerComponente = isService && kitComponentes.length > 0 ? kitComponentes[0] : null;

      const itemId = initialItem?.IdItem || initialItem?.id_item || createdItemIdRef.current;
      const esEdicionActual = Boolean(itemId);

      const payload = {
        Nombre: nombreFinal,
        Descripcion: descripcion.trim() || null,
        IdCategoria: Number(idCategoria),
        PrecioVenta: precio,
        CostoReferencia: !isService && costoReferencia ? Number(costoReferencia) : 0,
        EsServicio: isService,
        ...(esEdicionActual
          ? {}
          : {
              StockActual:
                isService || stockLoRecibe
                  ? 0
                  : Math.max(0, parseInt(stockActual || 0, 10)),
            }),
        StockMinimo: isService ? 0 : Math.max(0, parseInt(stockMinimo || 2, 10)),
        CompatibilidadMarca: marcaComp,
        TipoChip: activeTab === "AUTOMOTRIZ" ? autoChip.trim() || null : null,
        Frecuencia: activeTab === "AUTOMOTRIZ" ? autoFrecuencia.trim() || null : null,
        Activo: Boolean(activo),
        CodigoUbicacion: !isService && codigoUbicacion.trim() ? codigoUbicacion.trim().toUpperCase() : null,
        CodigoBarras: isService ? null : (codigoBarras.trim() || null),
        AlertaStock: isService ? false : Boolean(alertaStock),
        IdItemRefaccion: primerComponente ? Number(primerComponente.IdItem) : null,
        CantidadRefaccion: primerComponente ? Math.max(1, parseInt(primerComponente.Cantidad, 10) || 1) : 1,
      };

      if (eliminarFoto && !uploadFile && !remoteImageUrl.trim()) {
        payload.ImagenUrl = null;
      }

      let savedItem = null;

      if (itemId) {
        savedItem = await itemsService.actualizarItem(itemId, payload);
      } else {
        savedItem = await itemsService.crearItem(payload);
      }

      const targetId = savedItem?.IdItem ?? savedItem?.insertId ?? savedItem?.id_item ?? itemId;
      if (!itemId && targetId) {
        createdItemIdRef.current = targetId;
        setCreatedItemId(targetId);
      }

      // Guardar kit de refacciones si es servicio
      if (targetId && isService) {
        await itemsService.guardarComponentes(
          targetId,
          kitComponentes.map((c, idx) => ({
            idItemHijo: Number(c.IdItem),
            cantidad: Math.max(1, parseInt(c.Cantidad, 10) || 1),
            orden: idx,
          }))
        );
      }

      // Guardar compatibilidad vehicular si es producto físico (o si ya existía en edición)
      if (targetId && !isService && (compatPayload.length > 0 || Boolean(initialItem))) {
        await itemsService.guardarCompatibilidad(targetId, compatPayload);
      }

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
        if (onSaveSuccess) await onSaveSuccess(targetId);
        setFormError(`El producto se guardó, pero la imagen no: ${imgErr?.message || "error desconocido"}`);
        return;
      }

      if (onSaveSuccess) await onSaveSuccess(targetId);
      setCodigoGeneradoPorId({});
      setBarcodeError(null);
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
    kitComponentes,
    cargandoKit,
    handleAgregarComponenteKit,
    handleCambiarCantidadKit,
    handleQuitarComponenteKit,
    handleMoverComponenteKit,
    compatibilidades,
    cargandoCompatibilidad,
    marcasVehiculo,
    cargarModelosDeMarca,
    obtenerModelosSugeridos,
    handleAgregarFilaCompatibilidad,
    handleActualizarFilaCompatibilidad,
    handleQuitarFilaCompatibilidad,
    idCategoria,
    setIdCategoria,
    precioVenta,
    setPrecioVenta,
    costoReferencia,
    setCostoReferencia,
    codigoUbicacion,
    setCodigoUbicacion,
    codigoBarras,
    setCodigoBarras,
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
    canonicalGeneratedName,
    effectiveName,
    categoriasFiltradas,
    editItemId,
    esEdicion,
    stockLoRecibe: Boolean(stockLoRecibe),
    codigoGuardado,
    isGeneratingBarcode,
    barcodeError,
    setBarcodeError,
    handleGenerarCodigoInterno,
    handleAbrirImprimirEtiqueta,
    itemsList,
    handleTabChange,
    handleSubmit,
  };
}
