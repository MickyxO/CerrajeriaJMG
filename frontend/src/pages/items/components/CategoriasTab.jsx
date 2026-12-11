import ImagenMiniatura from "../../../components/common/ImagenMiniatura";

export default function CategoriasTab({ categorias, items, openNewCatModal, openEditCatModal, handleDeleteCategoria }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
              className="flex items-center justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <ImagenMiniatura
                  url={imgUrl}
                  alt={name}
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover p-0.5"
                  placeholder={iconoCategoria}
                />
                <div>
                  <strong className="text-sm font-black text-slate-900">{name}</strong>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-bold text-slate-600">
                      {clasif}
                    </span>
                    <span>{countItems} items asociados</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditCatModal(c)}
                  className="rounded-xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="Editar categoría"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategoria(c)}
                  className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  title="Eliminar categoría"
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
    </section>
  );
}
