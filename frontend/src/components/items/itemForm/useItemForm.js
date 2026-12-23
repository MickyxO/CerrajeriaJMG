import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { itemsService } from "../../../services/items.service";
import { useItemFormDerivados } from "./useItemFormDerivados";
import { useDuplicadoNombre } from "./useDuplicadoNombre";
import { useCatalogoVehiculos } from "../../../hooks/useCatalogoVehiculos";
import { ANIO_MINIMO_VEHICULO, obtenerAnioMaximoVehiculo } from "../../../utils/compatibilidad";

const LS_IMPRIMIR_ETIQUETA_KEY = "jmg.imprimirEtiquetaAlGuardar";

function formatearCostoInicial(valor) {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string" && valor.trim() === "") return "";
  const num = Number(valor);
  if (!Number.isFinite(num) || num <= 0) return "";
  return String(valor);
}

export function useItemForm({
  isOpen,
  onClose,
  initialItem = null,
  plantillaItem = null,
  categorias = [],
  onSaveSuccess,
  itemsList = [],
  onCodigoGenerado,
  onImprimirEtiqueta,
  onAbrirExistente,
  onRecibirExistente,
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
  const [autoSubtipo, setAutoSubtipo] = useState("");
  const [autoMarca, setAutoMarca] = useState("");
  const [autoModelo, setAutoModelo] = useState("");
  const [autoBotones, setAutoBotones] = useState("");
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
  const [compatCargaError, setCompatCargaError] = useState(false);
  const compatModificadaRef = useRef(false);
  const marcaDesdeCampoEditadaRef = useRef(false);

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
  const [savingMode, setSavingMode] = useState(null);
  const [formError, setFormError] = useState(null);
  const [codigoGeneradoPorId, setCodigoGeneradoPorId] = useState({});
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);
  const [barcodeError, setBarcodeError] = useState(null);

  // Bloque plegable "Más detalles (opcional)"
  const [masDetallesAbierto, setMasDetallesAbierto] = useState(false);
  const masDetallesEditadoPorUsuarioRef = useRef(false);

  // Flujo "Guardar y registrar otro"
  const bodyRef = useRef(null);
  const [registradosEnSesion, setRegistradosEnSesion] = useState(0);
  const [avisoGuardadoOtro, setAvisoGuardadoOtro] = useState(null);
  const avisoTimerRef = useRef(null);
  const avisoSnapshotRef = useRef(null);

  // Preferencia "Imprimir etiqueta al guardar"
  const [imprimirEtiquetaAlGuardar, setImprimirEtiquetaAlGuardar] = useState(() => {
    try {
      return localStorage.getItem(LS_IMPRIMIR_ETIQUETA_KEY) === "true";
    } catch {
      return false;
    }
  });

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

  // Referencia a categorías actuales para inicializar sin reiniciar al recargar catálogo
  const categoriasRef = useRef(categorias);
  useEffect(() => {
    categoriasRef.current = categorias;
  }, [categorias]);

  // Inicializar o resetear formulario al abrir modal o cambiar de ítem/código inicial
  useEffect(() => {
    if (!isOpen) {
      if (avisoTimerRef.current) {
        clearTimeout(avisoTimerRef.current);
        avisoTimerRef.current = null;
      }
      return;
    }
    createdItemIdRef.current = null;
    setCreatedItemId(null);
    masDetallesEditadoPorUsuarioRef.current = false;
    compatModificadaRef.current = false;
    marcaDesdeCampoEditadaRef.current = false;
    setCompatCargaError(false);
    setRegistradosEnSesion(0);
    setAvisoGuardadoOtro(null);
    avisoSnapshotRef.current = null;
    setSavingMode(null);
    if (avisoTimerRef.current) {
      clearTimeout(avisoTimerRef.current);
      avisoTimerRef.current = null;
    }

    if (initialItem) {
      // Modo Edición
      const esServ = Boolean(initialItem.EsServicio);
      const isAuto =
        Boolean(initialItem.CompatibilidadMarca) ||
        Boolean(initialItem.TipoChip) ||
        Boolean(initialItem.Frecuencia) ||
        (initialItem.Nombre || "").toLowerCase().includes("carcasa") ||
        (initialItem.Nombre || "").toLowerCase().includes("chip");

      // Manda la categoría del producto; los datos de vehículo solo deciden si la categoría no lo dice
      const categoria = categoriasRef.current.find(
        (cat) => Number(cat.IdCategoria ?? cat.id_categoria) === Number(initialItem.IdCategoria)
      );
      const clasificacion = String(categoria?.Clasificacion ?? categoria?.clasificacion ?? "").toLowerCase();
      const esAutomotriz = clasificacion.includes("automotriz")
        ? true
        : clasificacion.includes("residencial")
          ? false
          : isAuto;

      const tab = esServ ? "SERVICIO" : esAutomotriz ? "AUTOMOTRIZ" : "RESIDENCIAL";
      setActiveTab(tab);

      setIsManualNameEdit(true);
      setManualName(initialItem.Nombre || "");

      setAutoSubtipo("");
      setAutoModelo("");
      setAutoBotones("");
      setAutoForja("");
      setResTipo("CASA");
      setResForja("");

      // Cargar datos existentes
      setServicioNombre(initialItem.Nombre || "");
      setAutoMarca(initialItem.CompatibilidadMarca || "");
      setAutoChip(initialItem.TipoChip || "");
      setAutoFrecuencia(initialItem.Frecuencia || "");
      setIdCategoria(initialItem.IdCategoria ? String(initialItem.IdCategoria) : "");
      setPrecioVenta(initialItem.PrecioVenta != null ? String(initialItem.PrecioVenta) : "");
      setCostoReferencia(formatearCostoInicial(initialItem.CostoReferencia));
      setCodigoUbicacion(initialItem.CodigoUbicacion || "");
      setCodigoBarras(initialItem.CodigoBarras ?? initialItem.codigo_barras ?? "");
      setDescripcion(initialItem.Descripcion || "");
      setActivo(initialItem.Activo !== false);
      setAlertaStock(Boolean(initialItem.AlertaStock));
      setStockActual(initialItem.StockActual != null ? String(initialItem.StockActual) : "0");
      setStockMinimo(initialItem.StockMinimo != null ? String(initialItem.StockMinimo) : "2");
      setCurrentImageUrl(initialItem.ImagenUrl || null);

      const tieneFotoODesc =
        Boolean(initialItem.ImagenUrl) || Boolean((initialItem.Descripcion || "").trim());
      setMasDetallesAbierto(tieneFotoODesc);

      setKitComponentes([]);
      setKitCargadoId(null);
      setCompatibilidades([]);
      setCompatCargadoId(null);
    } else if (plantillaItem) {
      // Modo Duplicación (creación precargada desde una plantilla)
      const esServ = Boolean(plantillaItem.EsServicio);
      const isAuto =
        Boolean(plantillaItem.CompatibilidadMarca) ||
        Boolean(plantillaItem.TipoChip) ||
        Boolean(plantillaItem.Frecuencia) ||
        (plantillaItem.Nombre || "").toLowerCase().includes("carcasa") ||
        (plantillaItem.Nombre || "").toLowerCase().includes("chip");

      const tab = esServ ? "SERVICIO" : isAuto ? "AUTOMOTRIZ" : "RESIDENCIAL";
      setActiveTab(tab);

      setIsManualNameEdit(true);
      setManualName(plantillaItem.Nombre || "");

      setAutoSubtipo("");
      setAutoModelo("");
      setAutoBotones("");
      setAutoForja("");
      setResTipo("CASA");
      setResForja("");

      setServicioNombre(plantillaItem.Nombre || "");
      setAutoMarca(plantillaItem.CompatibilidadMarca || "");
      setAutoChip(plantillaItem.TipoChip || "");
      setAutoFrecuencia(plantillaItem.Frecuencia || "");
      setIdCategoria(plantillaItem.IdCategoria ? String(plantillaItem.IdCategoria) : "");
      setPrecioVenta(plantillaItem.PrecioVenta != null ? String(plantillaItem.PrecioVenta) : "");
      setCostoReferencia(formatearCostoInicial(plantillaItem.CostoReferencia));
      setDescripcion(plantillaItem.Descripcion || "");
      setActivo(plantillaItem.Activo !== false);
      setAlertaStock(Boolean(plantillaItem.AlertaStock));
      setStockMinimo(plantillaItem.StockMinimo != null ? String(plantillaItem.StockMinimo) : "2");

      // No se copian: código de barras, coordenada, stock ni foto
      setCodigoUbicacion("");
      setCodigoBarras("");
      setStockActual("0");
      setCurrentImageUrl(null);

      setMasDetallesAbierto(Boolean((plantillaItem.Descripcion || "").trim()));

      setKitComponentes([]);
      setKitCargadoId(null);
      setCompatibilidades([]);
      setCompatCargadoId(null);
    } else {
      // Modo Creación: Valores limpios por defecto
      setActiveTab("AUTOMOTRIZ");
      setIsManualNameEdit(false);
      setManualName("");
      setAutoSubtipo("");
      setAutoMarca("");
      setAutoModelo("");
      setAutoBotones("");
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
      setMasDetallesAbierto(false);

      // Auto-seleccionar primera categoría automotriz si ya está disponible
      const cats = categoriasRef.current;
      const primeraAuto = cats.find((c) =>
        (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("automotriz")
      );
      if (primeraAuto) {
        setIdCategoria(String(primeraAuto.IdCategoria ?? primeraAuto.id_categoria));
      } else if (cats.length > 0) {
        setIdCategoria(String(cats[0].IdCategoria ?? cats[0].id_categoria));
      } else {
        setIdCategoria("");
      }
    }

    setUploadFile(null);
    setRemoteImageUrl("");
    setEliminarFoto(false);
    setFormError(null);
    setDuplicateWarning(null);
  }, [isOpen, initialItem, plantillaItem, codigoBarrasInicial]);

  // Si al abrir en creación aún no habían llegado las categorías, preseleccionar al llegar solo si sigue vacío
  useEffect(() => {
    if (!isOpen || initialItem || plantillaItem || idCategoria || categorias.length === 0) return;
    const primeraAuto = categorias.find((c) =>
      (c.Clasificacion || c.clasificacion || "").toLowerCase().includes("automotriz")
    );
    if (primeraAuto) {
      setIdCategoria(String(primeraAuto.IdCategoria ?? primeraAuto.id_categoria));
    } else {
      setIdCategoria(String(categorias[0].IdCategoria ?? categorias[0].id_categoria));
    }
  }, [isOpen, initialItem, plantillaItem, categorias, idCategoria]);

  useEffect(() => {
    return () => {
      if (avisoTimerRef.current) {
        clearTimeout(avisoTimerRef.current);
        avisoTimerRef.current = null;
      }
    };
  }, []);

  // Cargar kit de refacciones y compatibilidad vehicular al editar o duplicar un artículo
  const editItemId = isOpen && initialItem ? (initialItem.IdItem ?? initialItem.id_item ?? null) : null;
  const esEdicion = Boolean(editItemId || createdItemId);
  const esServicioEditado =
    esEdicion && (initialItem ? Boolean(initialItem.EsServicio) : activeTab === "SERVICIO");
  const sourceItem = initialItem || plantillaItem;
  const sourceItemId = isOpen && sourceItem ? (sourceItem.IdItem ?? sourceItem.id_item ?? null) : null;
  const esSourceServicio = Boolean(sourceItem?.EsServicio);

  // Al cambiar de pestaña en modo creación, preseleccionar categoría afín
  const handleTabChange = useCallback(
    (nextTab) => {
      if (esEdicion) {
        if (esServicioEditado && nextTab !== "SERVICIO") return;
        if (!esServicioEditado && nextTab === "SERVICIO") return;
      }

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
    [categorias, initialItem, esEdicion, esServicioEditado]
  );

  useEffect(() => {
    if (!sourceItemId) return undefined;
    let cancelado = false;

    if (esSourceServicio) {
      itemsService
        .getComponentes(sourceItemId)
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
          } else if (sourceItem?.IdItemRefaccion || sourceItem?.id_item_refaccion) {
            const refId = Number(sourceItem.IdItemRefaccion ?? sourceItem.id_item_refaccion);
            const matched = itemsList.find((it) => Number(it.IdItem ?? it.id_item) === refId);
            setKitComponentes([
              {
                IdItem: refId,
                Nombre: matched?.Nombre || sourceItem.NombreRefaccionVinculada || `Refacción #${refId}`,
                Cantidad: Number(sourceItem.CantidadRefaccion ?? sourceItem.cantidad_refaccion ?? 1) || 1,
                StockActual: matched?.StockActual ?? sourceItem.StockRefaccionVinculada ?? 0,
                CodigoUbicacion: matched?.CodigoUbicacion || sourceItem.UbicacionRefaccionVinculada || null,
              },
            ]);
          } else {
            setKitComponentes([]);
          }
          setKitCargadoId(sourceItemId);
        })
        .catch(() => {
          if (!cancelado) setKitCargadoId(sourceItemId);
        });
    }

    itemsService
      .getCompatibilidad(sourceItemId)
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
        setCompatCargaError(false);
        setCompatCargadoId(sourceItemId);
        if (mapeadas.length > 0 && !masDetallesEditadoPorUsuarioRef.current) {
          setMasDetallesAbierto(true);
        }
        const marcasUnicas = [...new Set(mapeadas.map((m) => m.marca).filter(Boolean))];
        marcasUnicas.forEach((m) => cargarModelosDeMarca(m));
      })
      .catch(() => {
        if (!cancelado) {
          setCompatCargaError(true);
          setCompatCargadoId(sourceItemId);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [sourceItemId, esSourceServicio, sourceItem, itemsList, cargarModelosDeMarca]);

  const cargandoKit = Boolean(sourceItemId && esSourceServicio && kitCargadoId !== sourceItemId);
  const cargandoCompatibilidad = Boolean(sourceItemId && compatCargadoId !== sourceItemId);
  const puedeGuardarCompatibilidad = !cargandoCompatibilidad && !compatCargaError;
  const marcaBloqueadaPorCompatibilidad = activeTab === "AUTOMOTRIZ" && compatibilidades.length > 1;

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

  // Acciones de Marca / Modelo y Compatibilidad vehicular
  const handleAutoMarcaChange = useCallback(
    (val) => {
      setAutoMarca(val);
      marcaDesdeCampoEditadaRef.current = true;
      if (activeTab !== "AUTOMOTRIZ") return;
      setCompatibilidades((prev) => {
        if (prev.length !== 1) return prev;
        compatModificadaRef.current = true;
        const fila = prev[0];
        const marcaAnterior = String(fila.marca || "").trim().toLowerCase();
        const marcaNueva = String(val || "").trim().toLowerCase();
        const cambioMarca = marcaNueva !== marcaAnterior;
        return [
          {
            ...fila,
            marca: val,
            modelo: cambioMarca ? autoModelo.trim() : fila.modelo,
          },
        ];
      });
    },
    [activeTab, autoModelo]
  );

  const handleAutoModeloChange = useCallback(
    (val) => {
      setAutoModelo(val);
      if (activeTab !== "AUTOMOTRIZ") return;
      if (compatibilidades.length === 0 && autoMarca.trim()) {
        marcaDesdeCampoEditadaRef.current = true;
      } else if (compatibilidades.length === 1 && marcaDesdeCampoEditadaRef.current) {
        compatModificadaRef.current = true;
        setCompatibilidades((prev) =>
          prev.length === 1 ? [{ ...prev[0], modelo: val.trim() }] : prev
        );
      }
    },
    [activeTab, compatibilidades.length, autoMarca]
  );

  const handleAgregarFilaCompatibilidad = useCallback(() => {
    compatModificadaRef.current = true;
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

  const handleActualizarFilaCompatibilidad = useCallback(
    (idx, campo, valor) => {
      compatModificadaRef.current = true;
      if (campo === "modelo") {
        marcaDesdeCampoEditadaRef.current = false;
      }
      if (compatibilidades.length === 1 && idx === 0 && campo === "marca") {
        setAutoMarca(valor);
      }
      setCompatibilidades((prev) =>
        prev.map((fila, i) => (i === idx ? { ...fila, [campo]: valor } : fila))
      );
    },
    [compatibilidades.length]
  );

  const handleQuitarFilaCompatibilidad = useCallback(
    (idx) => {
      compatModificadaRef.current = true;
      const siguientes = compatibilidades.filter((_, i) => i !== idx);
      setCompatibilidades(siguientes);
      if (activeTab === "AUTOMOTRIZ") {
        if (siguientes.length === 0) {
          setAutoMarca("");
        } else if (siguientes.length === 1) {
          setAutoMarca(siguientes[0].marca || "");
        }
      }
    },
    [compatibilidades, activeTab]
  );

  // Verificación de duplicado en vivo (con debounce de 400ms)
  useDuplicadoNombre({ effectiveName, initialItem, setDuplicateWarning, setIsCheckingDuplicate });

  // Producto completo para acciones del aviso "ya existe" (prefiere itemsList si está cargado)
  const existenteCompleto = useMemo(() => {
    if (!duplicateWarning) return null;
    const idDup = Number(duplicateWarning.IdItem ?? duplicateWarning.id_item);
    if (Number.isInteger(idDup) && idDup > 0 && Array.isArray(itemsList)) {
      const encontrado = itemsList.find((it) => Number(it.IdItem ?? it.id_item) === idDup);
      if (encontrado) return encontrado;
    }
    return duplicateWarning;
  }, [duplicateWarning, itemsList]);

  const handleToggleMasDetalles = useCallback(() => {
    masDetallesEditadoPorUsuarioRef.current = true;
    setMasDetallesAbierto((prev) => !prev);
  }, []);

  const resumenMasDetalles = useMemo(() => {
    const partes = [];
    if (activeTab !== "SERVICIO" && compatibilidades.length > 0) {
      partes.push(
        `${compatibilidades.length} ${compatibilidades.length === 1 ? "vehículo" : "vehículos"}`
      );
    }
    const tieneFoto =
      Boolean(uploadFile) ||
      Boolean(remoteImageUrl.trim()) ||
      Boolean(currentImageUrl && !eliminarFoto);
    if (tieneFoto) {
      partes.push("foto");
    }
    if (descripcion.trim()) {
      partes.push("descripción");
    }
    return partes.length > 0 ? partes.join(" · ") : "Vacío";
  }, [
    activeTab,
    compatibilidades.length,
    uploadFile,
    remoteImageUrl,
    currentImageUrl,
    eliminarFoto,
    descripcion,
  ]);

  const limpiarAvisoGuardadoOtro = useCallback(() => {
    if (avisoTimerRef.current) {
      clearTimeout(avisoTimerRef.current);
      avisoTimerRef.current = null;
    }
    setAvisoGuardadoOtro(null);
  }, []);

  // Ocultar el aviso verde en cuanto el usuario edite cualquier campo
  useEffect(() => {
    if (!avisoGuardadoOtro) {
      avisoSnapshotRef.current = null;
      return;
    }
    const firmaActual = JSON.stringify([
      activeTab,
      isManualNameEdit,
      manualName,
      autoSubtipo,
      autoMarca,
      autoModelo,
      autoBotones,
      autoForja,
      autoChip,
      autoFrecuencia,
      resTipo,
      resForja,
      servicioNombre,
      kitComponentes,
      compatibilidades,
      idCategoria,
      precioVenta,
      costoReferencia,
      codigoUbicacion,
      codigoBarras,
      descripcion,
      activo,
      alertaStock,
      stockActual,
      stockMinimo,
      Boolean(uploadFile),
      remoteImageUrl,
      eliminarFoto,
    ]);
    if (avisoSnapshotRef.current === null) {
      avisoSnapshotRef.current = firmaActual;
      return;
    }
    if (avisoSnapshotRef.current !== firmaActual) {
      limpiarAvisoGuardadoOtro();
    }
  }, [
    avisoGuardadoOtro,
    limpiarAvisoGuardadoOtro,
    activeTab,
    isManualNameEdit,
    manualName,
    autoSubtipo,
    autoMarca,
    autoModelo,
    autoBotones,
    autoForja,
    autoChip,
    autoFrecuencia,
    resTipo,
    resForja,
    servicioNombre,
    kitComponentes,
    compatibilidades,
    idCategoria,
    precioVenta,
    costoReferencia,
    codigoUbicacion,
    codigoBarras,
    descripcion,
    activo,
    alertaStock,
    stockActual,
    stockMinimo,
    uploadFile,
    remoteImageUrl,
    eliminarFoto,
  ]);

  const handleToggleImprimirEtiqueta = useCallback((checked) => {
    const val = Boolean(checked);
    setImprimirEtiquetaAlGuardar(val);
    try {
      localStorage.setItem(LS_IMPRIMIR_ETIQUETA_KEY, val ? "true" : "false");
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, []);

  const mostrarGuardarYOtro = Boolean(!initialItem && !stockLoRecibe);
  const mostrarImprimirAlGuardar = Boolean(
    !initialItem && activeTab !== "SERVICIO" && typeof onImprimirEtiqueta === "function"
  );

  // Manejador de Guardado ("cerrar" por defecto, "otro" para guardar y registrar siguiente)
  async function handleSubmit(e, modo = "cerrar") {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    setFormError(null);

    if (activeTab === "AUTOMOTRIZ" && !isManualNameEdit && !String(autoSubtipo || "").trim()) {
      setFormError("Elige el subtipo (carcasa, control, llave…).");
      return;
    }

    const nombreFinal = effectiveName;
    if (!nombreFinal) {
      setFormError("El nombre del producto o servicio es obligatorio.");
      return;
    }
    if (!idCategoria) {
      setFormError("Por favor selecciona una categoría.");
      return;
    }
    if (String(precioVenta).trim() === "") {
      setFormError("El precio de venta es obligatorio.");
      return;
    }
    const precio = Number(precioVenta);
    if (!Number.isFinite(precio) || precio < 0) {
      setFormError("El precio de venta debe ser un número mayor o igual a 0.");
      return;
    }

    // Validar costo opcional y compatibilidades vehiculares antes de guardar
    const isService = activeTab === "SERVICIO";
    let costoFinal = null;
    if (!isService) {
      const costoTexto = String(costoReferencia ?? "").trim();
      if (costoTexto !== "") {
        const costoNum = Number(costoTexto);
        if (!Number.isFinite(costoNum) || costoNum < 0) {
          setFormError("El costo debe ser un número mayor o igual a 0.");
          return;
        }
        costoFinal = costoNum === 0 ? null : costoNum;
      }
    }
    const anioMax = obtenerAnioMaximoVehiculo();
    const compatPayload = [];
    if (!isService) {
      for (let i = 0; i < compatibilidades.length; i++) {
        const f = compatibilidades[i];
        const marcaLimpia = String(f.marca || "").trim();
        if (!marcaLimpia) {
          setMasDetallesAbierto(true);
          setFormError(`La fila #${i + 1} de compatibilidad requiere una marca vehicular.`);
          return;
        }
        const desde = String(f.anioDesde || "").trim() ? Number(f.anioDesde) : null;
        const hasta = String(f.anioHasta || "").trim() ? Number(f.anioHasta) : null;
        if (desde !== null && (!Number.isInteger(desde) || desde < ANIO_MINIMO_VEHICULO || desde > anioMax)) {
          setMasDetallesAbierto(true);
          setFormError(`El año desde en la fila #${i + 1} debe estar entre ${ANIO_MINIMO_VEHICULO} y ${anioMax}.`);
          return;
        }
        if (hasta !== null && (!Number.isInteger(hasta) || hasta < ANIO_MINIMO_VEHICULO || hasta > anioMax)) {
          setMasDetallesAbierto(true);
          setFormError(`El año hasta en la fila #${i + 1} debe estar entre ${ANIO_MINIMO_VEHICULO} y ${anioMax}.`);
          return;
        }
        if (desde !== null && hasta !== null && desde > hasta) {
          setMasDetallesAbierto(true);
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
    setSavingMode(modo);
    try {
      // En AUTOMOTRIZ, si no hay filas de compatibilidad pero sí marca escrita, derivar una fila por marca
      if (
        activeTab === "AUTOMOTRIZ" &&
        puedeGuardarCompatibilidad &&
        compatPayload.length === 0 &&
        autoMarca.trim()
      ) {
        const marcasUnicas = [];
        const vistas = new Set();
        for (const parte of autoMarca.split(",")) {
          const limpia = parte.trim().replace(/\s+/g, " ");
          if (limpia && !vistas.has(limpia.toLowerCase())) {
            vistas.add(limpia.toLowerCase());
            marcasUnicas.push(limpia);
          }
        }
        const modeloForm = autoModelo.trim() || null;
        for (const m of marcasUnicas) {
          compatPayload.push({
            marca: m,
            modelo: marcasUnicas.length === 1 ? modeloForm : null,
            anioDesde: null,
            anioHasta: null,
          });
        }
      }

      const primerComponente = isService && kitComponentes.length > 0 ? kitComponentes[0] : null;

      const itemId = initialItem?.IdItem || initialItem?.id_item || createdItemIdRef.current;
      const esEdicionActual = Boolean(itemId);

      // Armar marca de compatibilidad preservando datos previos si no se puede guardar compatibilidad o al editar en Residencial
      let marcaComp = null;
      if (!isService) {
        if (esEdicionActual && !puedeGuardarCompatibilidad) {
          marcaComp = initialItem?.CompatibilidadMarca ?? null;
        } else if (compatPayload.length > 0) {
          marcaComp = [...new Set(compatPayload.map((c) => c.marca))].join(", ").slice(0, 255);
        } else if (activeTab === "AUTOMOTRIZ") {
          marcaComp = autoMarca.trim() ? autoMarca.trim().slice(0, 255) : null;
        } else if (esEdicionActual) {
          marcaComp = autoMarca.trim()
            ? autoMarca.trim().slice(0, 255)
            : (initialItem?.CompatibilidadMarca ?? null);
        }
      }

      const payload = {
        Nombre: nombreFinal,
        Descripcion: descripcion.trim() || null,
        IdCategoria: Number(idCategoria),
        PrecioVenta: precio,
        CostoReferencia: costoFinal,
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
        TipoChip:
          activeTab === "AUTOMOTRIZ"
            ? autoChip.trim() || null
            : !isService && esEdicionActual
              ? autoChip.trim() || initialItem?.TipoChip || null
              : null,
        Frecuencia:
          activeTab === "AUTOMOTRIZ"
            ? autoFrecuencia.trim() || null
            : !isService && esEdicionActual
              ? autoFrecuencia.trim() || initialItem?.Frecuencia || null
              : null,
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

      // Guardar compatibilidad vehicular solo si cargó bien y corresponde actualizarla
      const debeGuardarCompatibilidad =
        targetId &&
        !isService &&
        puedeGuardarCompatibilidad &&
        (esEdicionActual
          ? compatModificadaRef.current || marcaDesdeCampoEditadaRef.current
          : compatPayload.length > 0);

      if (debeGuardarCompatibilidad) {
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

      if (modo === "otro") {
        // Preparar formulario para la siguiente variante conservando atributos base
        createdItemIdRef.current = null;
        setCreatedItemId(null);
        compatModificadaRef.current = false;
        marcaDesdeCampoEditadaRef.current = false;
        setCodigoBarras("");
        setCodigoUbicacion("");
        setStockActual("0");
        setUploadFile(null);
        setRemoteImageUrl("");
        setCurrentImageUrl(null);
        setEliminarFoto(false);
        setDescripcion("");
        setKitComponentes([]);
        setIsManualNameEdit(false);
        setManualName("");
        setFormError(null);
        setDuplicateWarning(null);
        setBarcodeError(null);
        setCodigoGeneradoPorId({});
        setRegistradosEnSesion((n) => n + 1);

        avisoSnapshotRef.current = null;
        setAvisoGuardadoOtro(
          `Guardado: ${nombreFinal}. Cambia lo que sea distinto y guarda el siguiente.`
        );
        if (avisoTimerRef.current) {
          clearTimeout(avisoTimerRef.current);
        }
        avisoTimerRef.current = setTimeout(() => {
          setAvisoGuardadoOtro(null);
          avisoTimerRef.current = null;
        }, 6000);

        if (bodyRef.current) {
          bodyRef.current.scrollTop = 0;
        }
        return;
      }

      setCodigoGeneradoPorId({});
      setBarcodeError(null);
      onClose();
      if (mostrarImprimirAlGuardar && imprimirEtiquetaAlGuardar && targetId) {
        onImprimirEtiqueta(Number(targetId));
      }
    } catch (err) {
      setFormError(err?.message || "Ocurrió un error al guardar el elemento.");
    } finally {
      setIsSaving(false);
      setSavingMode(null);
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
    handleAutoMarcaChange,
    autoModelo,
    setAutoModelo,
    handleAutoModeloChange,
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
    marcaBloqueadaPorCompatibilidad,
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
    savingMode,
    formError,
    duplicateWarning,
    existenteCompleto,
    isCheckingDuplicate,
    plantillaItem,
    onAbrirExistente,
    onRecibirExistente,
    bodyRef,
    masDetallesAbierto,
    handleToggleMasDetalles,
    resumenMasDetalles,
    avisoGuardadoOtro,
    registradosEnSesion,
    mostrarGuardarYOtro,
    mostrarImprimirAlGuardar,
    imprimirEtiquetaAlGuardar,
    handleToggleImprimirEtiqueta,
    ubicacionesExistentes,
    marcasDisponibles,
    modelosSugeridos,
    canonicalGeneratedName,
    effectiveName,
    categoriasFiltradas,
    editItemId,
    esEdicion,
    esServicioEditado,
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
