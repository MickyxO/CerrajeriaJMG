import { Car, Home, Wrench } from "lucide-react";

export default function ItemFormTabs({
  activeTab,
  handleTabChange,
  esEdicion = false,
  esServicioEditado = false,
}) {
  const mostrarProductos = !esEdicion || !esServicioEditado;
  const mostrarServicio = !esEdicion || esServicioEditado;
  const columnas =
    mostrarProductos && mostrarServicio
      ? "grid-cols-3"
      : mostrarProductos
        ? "grid-cols-2"
        : "grid-cols-1";

  return (
    <div className="bg-white px-5 sm:px-6 pt-3 pb-2 shrink-0 border-b border-slate-100/70">
      <div className={`grid ${columnas} gap-2 rounded-2xl bg-slate-100 p-1`}>
        {mostrarProductos && (
          <>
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
          </>
        )}

        {mostrarServicio && (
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
        )}
      </div>
    </div>
  );
}
