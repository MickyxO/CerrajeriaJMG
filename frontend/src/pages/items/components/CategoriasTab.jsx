import ImagenMiniatura from "../../../components/common/ImagenMiniatura";

export default function CategoriasTab({ categorias, items, openNewCatModal, openEditCatModal, handleDeleteCategoria }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-black text-slate-800">Familias de Productos y Servicios</h2>
        <button
          type="button"
          onClick={openNewCatModal}
          className="flex items-center gap-1.5 rounded-2xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
        >
          <span>+</span>
          <span>Nueva Categoría</span>
        </button>
      </div>

      {categorias.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white py-12 px-4 text-center text-xs font-semibold text-slate-400 shadow-xs">
          No hay categorías registradas todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categorias.map((c) => {
            const id = c.IdCategoria ?? c.id_categoria;
            const name = c.NombreCategoria ?? c.nombre;
            const clasif = c.Clasificacion ?? c.clasificacion ?? "General";
            const imgUrl = c.ImagenUrl ?? c.imagen_url ?? null;
            const countItems = items.filter((it) => String(it.IdCategoria) === String(id)).length;
            const iconoCategoria = (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
              </div>
            );

            return (
              <div
                key={id}
                className="flex min-w-0 items-center justify-between gap-2.5 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <ImagenMiniatura
                    url={imgUrl}
                    alt={name}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover p-0.5"
                    placeholder={iconoCategoria}
                  />
                  <div className="min-w-0 flex-1">
                    <strong
                      title={name}
                      className="block line-clamp-2 text-sm font-black leading-snug text-slate-900 [overflow-wrap:anywhere]"
                    >
                      {name}
                    </strong>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-bold text-slate-600">
                        {clasif}
                      </span>
                      <span className="whitespace-nowrap">{countItems} items asociados</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditCatModal(c)}
                    className="inline-flex min-h-[44px] min-w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Editar categoría"
                    aria-label={`Editar categoría ${name}`}
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategoria(c)}
                    className="inline-flex min-h-[44px] min-w-[38px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    title="Eliminar categoría"
                    aria-label={`Eliminar categoría ${name}`}
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
