import { formatMoney } from "../../../utils/formato";

export default function SubmenuModelosFrecuentes({
  activeKeyConfig,
  modelsForActiveSubmenu,
  setActiveFastKeySubmenu,
  addedFeedback,
  handleSelectSubmenuModel,
  catalogo,
  addItem,
  setAddedFeedback,
}) {
  return (
    <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50/80 via-white to-amber-50/30 p-4 shadow-sm transition-all animate-in fade-in slide-in-from-top-2 duration-200">
      {/* Cabecera del sub-menú */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
            {activeKeyConfig.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-slate-800">
                Modelos con control de stock: {activeKeyConfig.nombre}
              </h4>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                {modelsForActiveSubmenu.length} {modelsForActiveSubmenu.length === 1 ? "opción" : "opciones"}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Mostrando únicamente piezas con <strong>control de stock activo</strong> (AlertaStock). Haz clic para agregar al ticket.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveFastKeySubmenu(null)}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-xs hover:bg-slate-100 active:scale-95 cursor-pointer"
        >
          <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          <span>Cerrar</span>
        </button>
      </div>

      {/* Mensaje de confirmación temporal cuando se añade un modelo */}
      {addedFeedback && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 shadow-xs">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>Agregado al ticket: <span className="underline">{addedFeedback.name}</span></span>
          </div>
          <span className="text-[12px] font-semibold text-emerald-700">Stock descontado al cobrar</span>
        </div>
      )}

      {/* Grid de Modelos Frecuentes */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {modelsForActiveSubmenu.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-4 text-center text-xs text-slate-600">
            <p className="font-bold text-amber-900">
              No hay modelos con control de stock activo para esta categoría.
            </p>
            <p className="mt-1 text-[12px] text-slate-500">
              Para que aparezcan aquí, activa el campo <strong>¿Contar y controlar stock?</strong> en la sección <strong>Catálogo & Stock</strong>, o usa el botón "+ Otra / Genérica".
            </p>
          </div>
        )}

        {modelsForActiveSubmenu.map((m) => {
          const isLowStock = m.stock !== null && m.stock > 0 && m.stock <= 2;
          const isZeroStock = m.stock !== null && m.stock <= 0;

          return (
            <button
              key={m.item?.IdItem || m.code}
              type="button"
              onClick={() =>
                handleSelectSubmenuModel(
                  m.item,
                  m.code,
                  activeKeyConfig.precio,
                  activeKeyConfig.nombre
                )
              }
              className="group flex flex-col items-center justify-between rounded-xl border border-amber-200/90 bg-white p-3 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md active:scale-95 cursor-pointer"
            >
              {/* Código / Nombre clave */}
              <div className="flex h-10 w-full items-center justify-center rounded-lg bg-amber-50 font-black text-sm text-amber-950 group-hover:bg-amber-100 transition-colors">
                {m.code}
              </div>

              {/* Nombre completo en inventario */}
              <span className="mt-1.5 line-clamp-1 text-[12px] font-semibold text-slate-600 group-hover:text-slate-900" title={m.item?.Nombre || m.code}>
                {m.item?.Nombre || m.code}
              </span>

              {/* Estado de Stock */}
              <div className="mt-1.5 flex items-center gap-1">
                {m.stock !== null ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${
                      isZeroStock
                        ? "bg-rose-100 text-rose-700"
                        : isLowStock
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {isZeroStock ? `Stock: ${m.stock} (Agotado)` : `Stock: ${m.stock}`}
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                    Sin stock reg.
                  </span>
                )}
              </div>

              {/* Precio y Coordenada */}
              <div className="mt-2 flex w-full items-center justify-between border-t border-slate-100 pt-1.5 text-[12px] font-bold text-slate-700">
                <span className="text-amber-700 font-black">{formatMoney(m.precio)}</span>
                {m.ubicacion ? (
                  <span className="rounded bg-slate-100 px-1 text-[11px] font-mono text-slate-500" title={`Ubicación: ${m.ubicacion}`}>
                    {m.ubicacion}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 font-normal">--</span>
                )}
              </div>
            </button>
          );
        })}

        {/* Opción "+ Otra / Genérica" (para modelos no listados en el menú rápido) */}
        <button
          type="button"
          onClick={() => {
            const genericItem = catalogo.articulos.find((it) => {
              if (activeKeyConfig.genericItemId) {
                return it.IdItem === activeKeyConfig.genericItemId;
              }
              if (activeKeyConfig.id === "LLAVE_SENCILLA") return it.IdItem === 675;
              if (activeKeyConfig.id === "LLAVE_LARGA") return it.IdItem === 676;
              if (activeKeyConfig.id === "LLAVE_TETRA") return it.IdItem === 677;
              if (activeKeyConfig.id === "LLAVE_PUNTOS") return it.IdItem === 678;
              return false;
            });

            if (genericItem) {
              addItem(genericItem, 1);
            } else {
              addItem(
                {
                  IdItem: `GEN_${activeKeyConfig.id}`,
                  Nombre: `${activeKeyConfig.nombre} (Genérica)`,
                  PrecioVenta: activeKeyConfig.precio,
                  EsServicio: false,
                  AlertaStock: false,
                },
                1
              );
            }
            setAddedFeedback({ name: `${activeKeyConfig.nombre} (Genérica)`, code: "Genérica" });
            setTimeout(() => setAddedFeedback(null), 1800);
          }}
            className="group flex flex-col items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-400 hover:bg-slate-100 active:scale-95 cursor-pointer"
          >
            <div className="flex h-10 w-full items-center justify-center rounded-lg bg-slate-200/70 font-black text-xs text-slate-700 group-hover:bg-slate-300/70">
              + Otra / Genérica
            </div>
            <span className="mt-1.5 text-[11px] text-slate-500">
              Otro modelo
            </span>
            <div className="mt-2 w-full border-t border-slate-200 pt-1.5 text-[12px] font-extrabold text-slate-700">
              {formatMoney(activeKeyConfig.precio)}
            </div>
          </button>
        </div>
      </div>
  );
}
