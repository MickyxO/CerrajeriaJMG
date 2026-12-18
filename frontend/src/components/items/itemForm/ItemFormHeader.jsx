import { Copy, Pencil, Plus, X } from "lucide-react";

export default function ItemFormHeader({ initialItem, plantillaItem = null, onClose }) {
  const esDuplicacion = Boolean(!initialItem && plantillaItem);

  return (
    <div className="flex items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-6 py-3.5 shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          {initialItem ? (
            <Pencil className="h-4 w-4" />
          ) : esDuplicacion ? (
            <Copy className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </div>
        <div>
          <h3 className="text-base font-black text-slate-900 leading-tight">
            {initialItem
              ? "Editar Elemento del Catálogo"
              : esDuplicacion
              ? "Duplicar producto"
              : "Registrar en Inventario / Catálogo"}
          </h3>
          <p className="text-[11px] font-medium text-slate-500">
            {initialItem
              ? `ID #${initialItem.IdItem || initialItem.id_item}`
              : esDuplicacion
              ? `Copia basada en ${plantillaItem.Nombre || `ID #${plantillaItem.IdItem || plantillaItem.id_item}`}`
              : "Registro estandarizado guiado por categoría"}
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
  );
}
