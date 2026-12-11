import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { itemsService } from "../../services/items.service";
import { inventarioService } from "../../services/inventario.service";
import CreatableCombobox from "./CreatableCombobox";
import Select from "../common/Select";
import {
  MARCAS_AUTOMOTRICES,
  MODELOS_COMUNES,
  SUBTIPOS_AUTOMOTRICES,
  CONFIGURACIONES_BOTONES,
  FORJAS_ESPARDINES_COMUNES,
  CHIPS_TRANSPONDERS,
  FRECUENCIAS_COMUNES,
  FORJAS_RESIDENCIALES_RAPIDAS,
} from "./catalogConstants";
import { API_URL } from "../../services/api";
import { resolveImageUrl } from "../../utils/image";
import {
  Car,
  Home,
  Wrench,
  Plus,
  Pencil,
  RotateCcw,
  MapPin,
  AlertTriangle,
  X,
  Check,
} from "lucide-react";

export default function ItemFormModal({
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
    if (autoSubtipo) parts.push(autoSubtipo.trim());
    if (autoMarca) parts.push(autoMarca.trim());
    if (autoModelo) parts.push(autoModelo.trim());
    if (autoBotones && autoBotones !== "Sin Botones") parts.push(autoBotones.trim());
    if (autoForja) parts.push(`(${autoForja.trim().toUpperCase()})`);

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
  }, [categorias, activeTab]);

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
  useEffect(() => {
    const candidateName = effectiveName;
    if (!candidateName || candidateName.length < 3) {
      setDuplicateWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingDuplicate(true);
      try {
        const excludeId = initialItem?.IdItem || initialItem?.id_item || undefined;
        const res = await itemsService.verificarNombre(candidateName, { excludeId });
        if (res && res.existe && res.item) {
          setDuplicateWarning(res.item);
        } else {
          setDuplicateWarning(null);
        }
      } catch (err) {
        console.warn("Aviso en verificación de duplicado:", err);
      } finally {
        setIsCheckingDuplicate(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [effectiveName, initialItem]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="flex flex-col w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Cabecera Pinned */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-6 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              {initialItem ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 leading-tight">
                {initialItem ? "Editar Elemento del Catálogo" : "Registrar en Inventario / Catálogo"}
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                {initialItem ? `ID #${initialItem.IdItem || initialItem.id_item}` : "Registro estandarizado guiado por categoría"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 cursor-pointer"
            title="Cerrar ventana"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pestañas de Familia de Producto Pinned */}
        <div className="bg-white px-5 sm:px-6 pt-3 pb-2 shrink-0 border-b border-slate-100/70">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTabChange("AUTOMOTRIZ")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
                activeTab === "AUTOMOTRIZ"
                  ? "bg-white text-blue-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Car className="h-4 w-4 shrink-0" />
              <span>Automotriz</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("RESIDENCIAL")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
                activeTab === "RESIDENCIAL"
                  ? "bg-white text-emerald-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>Residencial / Forjas</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("SERVICIO")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
                activeTab === "SERVICIO"
                  ? "bg-white text-amber-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Wrench className="h-4 w-4 shrink-0" />
              <span>Servicio / Mano de Obra</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Cuerpo scrolleable del formulario */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-4 text-xs">
          {/* ========================================================= */}
          {/* 1. SECCIÓN GUIADA SEGÚN LA PESTAÑA SELECCIONADA          */}
          {/* ========================================================= */}

          {activeTab === "AUTOMOTRIZ" && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 flex flex-col gap-3">
              <span className="font-extrabold text-blue-900 flex items-center gap-1.5">
                <span>Atributos Automotrices:</span>
                <span className="text-[10px] text-blue-600 font-semibold">(Generación canónica sin errores ortográficos)</span>
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Subtipo */}
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Subtipo / Formato *</label>
                  <Select
                    value={autoSubtipo}
                    onChange={(e) => setAutoSubtipo(e.target.value)}
                    options={SUBTIPOS_AUTOMOTRICES}
                  />
                </div>

                {/* Marca Automotriz (Creatable) */}
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Marca Vehicular *</label>
                  <CreatableCombobox
                    value={autoMarca}
                    onChange={(val) => setAutoMarca(val)}
                    options={marcasDisponibles}
                    placeholder="Ej. Honda, Volkswagen, Chevrolet..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* Modelo / Vehículo (Creatable) */}
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Modelo / Línea</label>
                  <CreatableCombobox
                    value={autoModelo}
                    onChange={(val) => setAutoModelo(val)}
                    options={modelosSugeridos}
                    placeholder="Ej. City, Jetta, Aveo..."
                  />
                </div>

                {/* Configuración de Botones */}
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Botones / Configuración</label>
                  <Select
                    value={autoBotones}
                    onChange={(e) => setAutoBotones(e.target.value)}
                    options={CONFIGURACIONES_BOTONES}
                  />
                </div>

                {/* Forja / Espadín (Creatable) */}
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Forja / Espadín</label>
                  <CreatableCombobox
                    value={autoForja}
                    onChange={(val) => setAutoForja(val)}
                    options={FORJAS_ESPARDINES_COMUNES}
                    placeholder="Ej. HON66, HU66..."
                  />
                </div>
              </div>

              {/* Transponder & Frecuencia opcionales */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-blue-100/80">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Tipo de Chip (Transponder)</label>
                  <CreatableCombobox
                    value={autoChip}
                    onChange={(val) => setAutoChip(val)}
                    options={CHIPS_TRANSPONDERS}
                    placeholder="Ej. ID46, ID48..."
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Frecuencia</label>
                  <CreatableCombobox
                    value={autoFrecuencia}
                    onChange={(val) => setAutoFrecuencia(val)}
                    options={FRECUENCIAS_COMUNES}
                    placeholder="Ej. 315 MHz, 433 MHz..."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "RESIDENCIAL" && (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 flex flex-col gap-3">
              <span className="font-extrabold text-emerald-950 flex items-center justify-between">
                <span>Catálogo de Forjas y Cerrajería Tradicional:</span>
                <span className="text-[10px] text-emerald-700 font-semibold">Atajos rápidos Alba, Yale, Tover</span>
              </span>

              {/* Atajos Rápidos de un clic */}
              <div className="flex flex-wrap gap-1.5">
                {FORJAS_RESIDENCIALES_RAPIDAS.map((item) => (
                  <button
                    key={item.ref}
                    type="button"
                    onClick={() => {
                      setResTipo(item.tipo);
                      setResForja(item.ref);
                      setIsManualNameEdit(false);
                    }}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-black border transition-all cursor-pointer ${
                      resForja === item.ref
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-100/60"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-emerald-100">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Tipo de Llave / Artículo</label>
                  <Select
                    value={resTipo}
                    onChange={(e) => setResTipo(e.target.value)}
                    options={[
                      { value: "CASA", label: "CASA (Llave residencial tradicional)" },
                      { value: "MOTO", label: "MOTO (Llave de motocicleta)" },
                      { value: "CANDADO", label: "CANDADO (Llave de candado)" },
                      { value: "TETRA", label: "TETRA (Llave de cruz / tetra)" },
                      { value: "PUNTOS", label: "PUNTOS (Llave de seguridad multipuntos)" },
                      { value: "CHAPA", label: "CHAPA / CERRADURA" },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-bold text-slate-700">Referencia / Forja *</label>
                  <input
                    type="text"
                    value={resForja}
                    onChange={(e) => setResForja(e.target.value.toUpperCase())}
                    placeholder="Ej. E4B, YA22D, TR5, S6..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none uppercase"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "SERVICIO" && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold">
                <Wrench className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Registro de Servicio / Mano de Obra</span>
              </div>
              <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                Los servicios no descuentan existencias físicas de sí mismos ni requieren coordenadas de gavetas.
              </p>

              <div className="flex flex-col gap-1 pt-1">
                <label className="font-bold text-slate-700">Nombre del Servicio *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Programación Llave con Chip, Apertura Residencial, Duplicado Llave Especial"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  value={servicioNombre}
                  onChange={(e) => setServicioNombre(e.target.value)}
                />
              </div>

              {/* VINCULACIÓN DE REFACCIÓN FÍSICA PARA SALIDA AUTOMÁTICA EN POS */}
              <div className="pt-2.5 border-t border-amber-200/70 flex flex-col gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vincularRefaccionServicio}
                    onChange={(e) => {
                      setVincularRefaccionServicio(e.target.checked);
                      if (!e.target.checked) {
                        setRefaccionSeleccionadaId("");
                        setRefaccionCantidadServicio("1");
                      }
                    }}
                    className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-800 select-none">
                    ¿Vincular refacción física por defecto? (Salida automática en POS)
                  </span>
                </label>
                <p className="text-[11px] text-slate-500">
                  Al vender este servicio en el mostrador (POS), la pieza física seleccionada se agregará automáticamente al ticket con precio $0 para descontar su existencia del almacén.
                </p>

                {vincularRefaccionServicio && (
                  <div className="mt-1 p-3 rounded-2xl bg-white border border-amber-200/90 shadow-2xs flex flex-col gap-2.5 animate-in fade-in duration-150">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-slate-700">
                        Pieza / Refacción a descontar *
                      </label>
                      <Select
                        searchable
                        value={refaccionSeleccionadaId}
                        onChange={(e) => setRefaccionSeleccionadaId(e.target.value)}
                        placeholder="Buscar y seleccionar pieza física..."
                        options={refaccionOptions}
                        size="sm"
                        className="w-full text-xs"
                      />
                    </div>

                    {refaccionSeleccionadaObj && (
                      <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                        <span className="font-medium text-slate-600">
                          Stock actual en gaveta: <b className="text-slate-900">{refaccionSeleccionadaObj.StockActual ?? 0}</b>
                          {refaccionSeleccionadaObj.CodigoUbicacion && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-blue-600 font-bold">
                              <MapPin className="h-3 w-3" />
                              {refaccionSeleccionadaObj.CodigoUbicacion}
                            </span>
                          )}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-1 w-32">
                      <label className="text-[11px] font-bold text-slate-700">Cantidad a descontar</label>
                      <input
                        type="number"
                        min="1"
                        max="999"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                        value={refaccionCantidadServicio}
                        onChange={(e) => setRefaccionCantidadServicio(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. TARJETA EN VIVO: NOMBRE FINAL & AVISO DE DUPLICADOS    */}
          {/* ========================================================= */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <span>Nombre que se guardará en mostrador:</span>
                {isCheckingDuplicate && (
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                )}
              </span>

              {/* Botón Switch para ajuste libre / escape hatch */}
              <button
                type="button"
                onClick={() => {
                  if (!isManualNameEdit) {
                    setManualName(effectiveName);
                  }
                  setIsManualNameEdit(!isManualNameEdit);
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-blue-600 hover:text-blue-800 cursor-pointer underline"
              >
                {isManualNameEdit ? (
                  <>
                    <RotateCcw className="h-3 w-3" />
                    <span>Restaurar generador automático</span>
                  </>
                ) : (
                  <>
                    <Pencil className="h-3 w-3" />
                    <span>Ajustar texto manualmente</span>
                  </>
                )}
              </button>
            </div>

            {isManualNameEdit ? (
              <input
                type="text"
                required
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Escribe el nombre definitivo del producto..."
                className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 min-h-[34px] flex items-center">
                {canonicalGeneratedName ? (
                  <span>{canonicalGeneratedName}</span>
                ) : (
                  <span className="text-slate-400 font-medium italic">
                    Completa los campos arriba para ver el nombre generado...
                  </span>
                )}
              </div>
            )}

            {/* ALERTA DE DUPLICADO EN TIEMPO REAL */}
            {duplicateWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 font-bold animate-in fade-in duration-100">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span>
                    Ya existe un elemento idéntico activo: <strong>"{duplicateWarning.Nombre}"</strong>
                  </span>
                  <span className="block text-[11px] font-medium text-amber-800 mt-0.5">
                    (ID: #{duplicateWarning.IdItem}
                    {duplicateWarning.CodigoUbicacion ? ` · Gaveta: ${duplicateWarning.CodigoUbicacion}` : ""} · Stock actual: {duplicateWarning.StockActual} piezas)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* 3. CATEGORÍA, PRECIOS Y COORDENADA DE GAVETA              */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="font-bold text-slate-700">Categoría del Sistema *</label>
              <Select
                required
                placeholder="-- Selecciona Categoría --"
                value={idCategoria}
                onChange={(e) => setIdCategoria(e.target.value)}
                options={categoriasFiltradas.map((c) => ({
                  value: c.IdCategoria ?? c.id_categoria,
                  label: c.NombreCategoria ?? c.nombre,
                }))}
              />
            </div>

            {/* Coordenada de Ubicación (Solo Físicos) */}
            {activeTab !== "SERVICIO" ? (
              <div className="flex flex-col gap-1">
                <label className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>Coordenada (Rack / Gaveta)</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  list="lista-ubicaciones-items"
                  placeholder="Ej. B5, E6, 10A..."
                  value={codigoUbicacion}
                  onChange={(e) => setCodigoUbicacion(e.target.value.toUpperCase())}
                  className="rounded-xl border border-amber-300 bg-amber-50/50 px-3 py-2 text-xs font-black text-amber-950 focus:border-blue-500 focus:bg-white focus:outline-none uppercase"
                />
                <datalist id="lista-ubicaciones-items">
                  {ubicacionesExistentes.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label className="font-bold text-slate-700">Estado de Operación</label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    id="activo-check-service"
                    checked={activo}
                    onChange={(e) => setActivo(e.target.checked)}
                    className="h-4 w-4 rounded-md text-blue-600"
                  />
                  <label htmlFor="activo-check-service" className="cursor-pointer">
                    Servicio Activo en mostrador
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Precios */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="font-bold text-slate-700">Precio de Venta ($) *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                placeholder="0.00"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
              />
            </div>

            {activeTab !== "SERVICIO" && (
              <div className="flex flex-col gap-1">
                <label className="font-bold text-slate-700">Costo Referencia ($)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0.00"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
                  value={costoReferencia}
                  onChange={(e) => setCostoReferencia(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* 4. CONTROL DE STOCK (SOLO PARA FÍSICOS)                   */}
          {/* ========================================================= */}
          {activeTab !== "SERVICIO" && (
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={alertaStock}
                  onChange={(e) => setAlertaStock(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-800">
                    ¿Contar y controlar stock de este producto?
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Actívalo para contabilizar piezas y recibir alertas de bajo stock en el mostrador.
                  </span>
                </div>
              </label>

              {alertaStock && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-slate-200/80">
                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-slate-700">Stock Inicial (Piezas)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-900 focus:border-blue-500 focus:outline-none"
                      value={stockActual}
                      onChange={(e) => setStockActual(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-slate-700">Stock Mínimo para Alerta</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                      value={stockMinimo}
                      onChange={(e) => setStockMinimo(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 5. FOTOGRAFÍA                                             */}
          {/* ========================================================= */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="font-bold text-slate-700">Fotografía:</span>

            {/* Foto actual */}
            {currentImageUrl && !eliminarFoto && (
              <div className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImageUrl(currentImageUrl, { apiBaseUrl: API_URL })}
                    alt="Foto actual"
                    className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-800 block truncate">Foto actual asignada</span>
                    <span className="text-[10px] text-slate-400">Puedes reemplazarla abajo o eliminarla</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEliminarFoto(true);
                    setUploadFile(null);
                    setRemoteImageUrl("");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl border border-rose-200 text-xs transition-all cursor-pointer shrink-0 active:scale-95"
                >
                  <span>Borrar foto</span>
                </button>
              </div>
            )}

            {eliminarFoto && (
              <div className="flex items-center justify-between p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-bold">
                <span>La foto se eliminará al guardar.</span>
                <button
                  type="button"
                  onClick={() => setEliminarFoto(false)}
                  className="text-xs text-rose-700 hover:text-rose-950 underline font-black cursor-pointer"
                >
                  Deshacer
                </button>
              </div>
            )}

            {uploadFile && (
              <div className="flex items-center justify-between p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 font-bold">
                <span className="truncate">Foto nueva seleccionada: {uploadFile.name}</span>
                <button
                  type="button"
                  onClick={() => setUploadFile(null)}
                  className="text-xs text-blue-600 hover:text-blue-900 underline font-black cursor-pointer ml-2"
                >
                  Quitar
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="file"
                accept="image/*"
                className="text-xs text-slate-500 file:mr-2 file:rounded-xl file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setUploadFile(file);
                  if (file) {
                    setEliminarFoto(false);
                    setRemoteImageUrl("");
                  }
                }}
              />
              <span className="text-[11px] text-slate-400">o URL:</span>
              <input
                type="url"
                placeholder="https://ejemplo.com/foto.jpg"
                className="flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                value={remoteImageUrl}
                onChange={(e) => {
                  setRemoteImageUrl(e.target.value);
                  if (e.target.value.trim()) {
                    setEliminarFoto(false);
                    setUploadFile(null);
                  }
                }}
              />
            </div>
          </div>

          {/* Errores */}
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-700">
              {formError}
            </div>
          )}
        </div>

        {/* Botones de acción Pinned en el pie */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 sm:px-6 py-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-200/80 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{initialItem ? "Guardar Cambios" : "Registrar Elemento"}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  </div>
);
}

