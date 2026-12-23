import { AlertCircle, CheckCircle2 } from "lucide-react";
import Ventana from "../common/Ventana";
import { useItemForm } from "./itemForm/useItemForm";
import ItemFormHeader from "./itemForm/ItemFormHeader";
import ItemFormTabs from "./itemForm/ItemFormTabs";
import SeccionAutomotriz from "./itemForm/SeccionAutomotriz";
import SeccionResidencial from "./itemForm/SeccionResidencial";
import SeccionServicio from "./itemForm/SeccionServicio";
import DatosVehiculoSection from "./itemForm/DatosVehiculoSection";
import RearmarNombreSection from "./itemForm/RearmarNombreSection";
import NombreCanonicoCard from "./itemForm/NombreCanonicoCard";
import CategoriaPreciosSection from "./itemForm/CategoriaPreciosSection";
import StockSection from "./itemForm/StockSection";
import MasDetallesSection from "./itemForm/MasDetallesSection";
import ItemFormFooter from "./itemForm/ItemFormFooter";

export default function ItemFormModal({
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
  zIndexClase = "z-50",
}) {
  const form = useItemForm({
    isOpen,
    onClose,
    initialItem,
    plantillaItem,
    categorias,
    onSaveSuccess,
    itemsList,
    onCodigoGenerado,
    onImprimirEtiqueta,
    onAbrirExistente,
    onRecibirExistente,
    codigoBarrasInicial,
    stockLoRecibe,
  });
  const {
    activeTab,
    esEdicion,
    handleTabChange,
    handleSubmit,
    isSaving,
    savingMode,
    formError,
    bodyRef,
    avisoGuardadoOtro,
    registradosEnSesion,
    mostrarGuardarYOtro,
    mostrarImprimirAlGuardar,
    imprimirEtiquetaAlGuardar,
    handleToggleImprimirEtiqueta,
  } = form;

  if (!isOpen) return null;

  return (
    <Ventana
      etiqueta={initialItem ? "Editar producto o servicio" : "Registrar producto o servicio"}
      onCerrar={onClose}
      ocupado={isSaving}
      avisarCambios
      claveCambios={registradosEnSesion}
      className={`fixed inset-0 ${zIndexClase} flex items-center justify-center bg-slate-950/60 backdrop-blur-xs`}
    >
      <div className="flex flex-col w-full max-w-2xl max-h-full rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Cabecera Pinned */}
        <ItemFormHeader initialItem={initialItem} plantillaItem={plantillaItem} />

        {/* Pestañas para elegir qué se registra (al editar manda la categoría) */}
        {!esEdicion && <ItemFormTabs activeTab={activeTab} handleTabChange={handleTabChange} />}

        <form noValidate onSubmit={(e) => handleSubmit(e, "cerrar")} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Cuerpo scrolleable del formulario */}
          <div
            ref={bodyRef}
            className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-4 text-xs"
          >
            {/* Aviso de guardado exitoso en modo "Guardar y registrar otro" */}
            {avisoGuardadoOtro && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-bold text-emerald-800 animate-in fade-in duration-150 shrink-0"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{avisoGuardadoOtro}</span>
              </div>
            )}

            {initialItem ? (
              <>
                {/* Al editar: primero lo que se guarda; armar el nombre de nuevo queda aparte */}
                <NombreCanonicoCard form={form} />
                <CategoriaPreciosSection form={form} />
                {activeTab !== "SERVICIO" && <StockSection form={form} />}
                {activeTab === "AUTOMOTRIZ" && <DatosVehiculoSection form={form} />}
                {activeTab === "SERVICIO" ? (
                  <SeccionServicio form={form} />
                ) : (
                  <RearmarNombreSection form={form} />
                )}
              </>
            ) : (
              <>
                {/* 1. SECCIÓN GUIADA SEGÚN LA PESTAÑA SELECCIONADA */}
                {activeTab === "AUTOMOTRIZ" && <SeccionAutomotriz form={form} />}
                {activeTab === "RESIDENCIAL" && <SeccionResidencial form={form} />}
                {activeTab === "SERVICIO" && <SeccionServicio form={form} />}

                {/* 2. TARJETA EN VIVO: NOMBRE FINAL & AVISO DE DUPLICADOS */}
                <NombreCanonicoCard form={form} />

                {/* 3. CATEGORÍA, PRECIOS Y COORDENADA DE GAVETA */}
                <CategoriaPreciosSection form={form} />

                {/* 4. CONTROL DE STOCK (SOLO PARA FÍSICOS) */}
                {activeTab !== "SERVICIO" && <StockSection form={form} />}
              </>
            )}

            {/* 5. MÁS DETALLES (OPCIONAL): COMPATIBILIDAD, FOTO Y DESCRIPCIÓN */}
            <MasDetallesSection form={form} />
          </div>

          {/* Error siempre a la vista, junto al botón de guardar */}
          {formError && (
            <div
              role="alert"
              className="flex shrink-0 items-start gap-2 border-t border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 sm:px-6"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">No se guardó. {formError}</span>
            </div>
          )}

          {/* Botones de acción Pinned en el pie */}
          <ItemFormFooter
            initialItem={initialItem}
            isSaving={isSaving}
            savingMode={savingMode}
            mostrarGuardarYOtro={mostrarGuardarYOtro}
            onGuardarYOtro={(e) => handleSubmit(e, "otro")}
            registradosEnSesion={registradosEnSesion}
            mostrarImprimirAlGuardar={mostrarImprimirAlGuardar}
            imprimirEtiquetaAlGuardar={imprimirEtiquetaAlGuardar}
            onToggleImprimirEtiqueta={handleToggleImprimirEtiqueta}
          />
        </form>
      </div>
    </Ventana>
  );
}
