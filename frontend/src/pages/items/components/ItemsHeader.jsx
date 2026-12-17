
import { Barcode, PackagePlus } from "lucide-react";

export default function ItemsHeader({
  error,
  loadAll,
  openNewItemModal,
  openNewCatModal,
  openCodigosModal,
  openRecibirModal,
}) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 shadow-xs">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8 12 3 3 8l9 5 9-5Z" />
                <path d="M3 8v8l9 5 9-5V8" />
                <path d="M12 13v8" />
              </svg>
            </div>
            <h1 className="text-xl font-extrabold text-slate-800 tracking-tight sm:text-2xl">
              Catálogo & Stock
            </h1>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Administración unificada de productos, servicios, precios, coordenadas de rack y conteo de inventario.
          </p>
        </div>

        {/* BOTONES DE ACCIÓN RÁPIDA */}
        <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCodigosModal}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 cursor-pointer"
          >
            <Barcode className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="hidden sm:inline">Códigos y etiquetas</span>
            <span className="sm:hidden">Etiquetas</span>
          </button>
          <button
            type="button"
            onClick={openRecibirModal}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl bg-blue-600 px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-95 cursor-pointer"
          >
            <PackagePlus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Recibir mercancía</span>
            <span className="sm:hidden">Recibir</span>
          </button>
          <button
            type="button"
            onClick={openNewItemModal}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl bg-blue-600 px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-95 cursor-pointer"
          >
            <span>+</span>
            <span className="hidden sm:inline">Nuevo Producto o Servicio</span>
            <span className="sm:hidden">Producto</span>
          </button>
          <button
            type="button"
            onClick={openNewCatModal}
            className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 cursor-pointer"
          >
            <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </svg>
            <span className="hidden sm:inline">Nueva Categoría</span>
            <span className="sm:hidden">Categoría</span>
          </button>
        </div>
      </header>

      {/* BANNER DE ERROR AL CARGAR CATÁLOGO */}
      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4 shrink-0 text-rose-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer shadow-2xs"
          >
            Reintentar
          </button>
        </div>
      )}
    </>
  );
}
