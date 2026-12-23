import { Wrench } from "lucide-react";
import KitRefaccionesSection from "./KitRefaccionesSection";

export default function SeccionServicio({ form }) {
  const {
    servicioNombre,
    setServicioNombre,
    kitComponentes,
    cargandoKit,
    handleAgregarComponenteKit,
    handleCambiarCantidadKit,
    handleQuitarComponenteKit,
    handleMoverComponenteKit,
    editItemId,
    itemsList,
  } = form;

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col gap-3 shrink-0">
      <div className="flex items-center gap-2 text-amber-900 font-extrabold">
        <Wrench className="h-4 w-4 text-amber-600 shrink-0" />
        <span>{editItemId ? "Refacciones del servicio" : "Registro de Servicio / Mano de Obra"}</span>
      </div>
      {!editItemId && (
        <>
          <p className="text-[12px] text-amber-800 font-medium leading-relaxed">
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
        </>
      )}

      {/* KIT DE REFACCIONES (VARIAS PIEZAS FÍSICAS CON SALIDA AUTOMÁTICA EN POS) */}
      <KitRefaccionesSection
        kitComponentes={kitComponentes}
        cargandoKit={cargandoKit}
        onAgregarComponente={handleAgregarComponenteKit}
        onCambiarCantidad={handleCambiarCantidadKit}
        onQuitarComponente={handleQuitarComponenteKit}
        onMoverComponente={handleMoverComponenteKit}
        idServicioActual={editItemId}
        itemsList={itemsList}
      />
    </div>
  );
}
