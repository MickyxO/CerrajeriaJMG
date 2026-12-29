import { useEffect, useState } from "react";
import Ventana from "../../../components/common/Ventana";
import Select from "../../../components/common/Select";
import SelectorImagen from "../../../components/common/SelectorImagen";
import ImagenMiniatura from "../../../components/common/ImagenMiniatura";
import ImagenCategoria from "../../../components/common/ImagenCategoria";
import SelectorSimbolo from "./SelectorSimbolo";
import { estadoIdentificacionCategoria } from "../../../utils/simbolosCategoria";

export default function CategoriaModal({ catForm, setCatForm, catFormError, isSavingCat, setShowCatModal, handleSaveCategoria }) {
  const [inicial] = useState(() => ({
    Icono: catForm.Icono ?? null,
    ColorIcono: catForm.ColorIcono ?? null,
    EliminarImagen: Boolean(catForm.EliminarImagen),
    ArchivoImagen: catForm.ArchivoImagen ?? null,
  }));
  const [pestana, setPestana] = useState(() =>
    catForm.ImagenUrl && !catForm.EliminarImagen ? "foto" : "simbolo"
  );
  const [previewArchivo, setPreviewArchivo] = useState({ archivo: null, url: null });

  useEffect(() => {
    const archivo = catForm.ArchivoImagen;
    if (!archivo) return undefined;
    const url = URL.createObjectURL(archivo);
    const frame = requestAnimationFrame(() => {
      setPreviewArchivo({ archivo, url });
    });
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [catForm.ArchivoImagen]);

  const urlArchivoNuevo =
    catForm.ArchivoImagen && previewArchivo.archivo === catForm.ArchivoImagen
      ? previewArchivo.url
      : null;

  const identificacion = estadoIdentificacionCategoria(catForm);
  const nombreLimpio = (catForm.NombreCategoria || "").trim();
  const imagenPreview = identificacion.tieneFotoNueva
    ? urlArchivoNuevo
    : identificacion.tieneFotoActual
      ? catForm.ImagenUrl
      : null;

  const categoriaPreview = {
    NombreCategoria: catForm.NombreCategoria,
    Clasificacion: catForm.Clasificacion,
    Icono: catForm.Icono,
    ColorIcono: catForm.ColorIcono,
    ImagenUrl: imagenPreview,
  };

  const hayCambiosVisuales =
    (catForm.Icono ?? null) !== inicial.Icono ||
    (catForm.ColorIcono ?? null) !== inicial.ColorIcono ||
    Boolean(catForm.EliminarImagen) !== inicial.EliminarImagen ||
    (catForm.ArchivoImagen ?? null) !== inicial.ArchivoImagen;

  return (
    <Ventana
      etiqueta="Categoría"
      onCerrar={() => setShowCatModal(false)}
      ocupado={isSavingCat}
      avisarCambios
      hayCambios={hayCambiosVisuales}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="inline-flex items-center gap-2 text-base font-black text-slate-900">
            <svg className="h-4 w-4 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {catForm.IdCategoria ? (
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              ) : (
                <>
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </>
              )}
            </svg>
            <span>{catForm.IdCategoria ? "Editar Categoría" : "Nueva Categoría"}</span>
          </h3>
          <button
            type="button"
            data-cerrar-ventana
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer" aria-label="Cerrar"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSaveCategoria} className="mt-4 flex flex-col gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Nombre de la Categoría *</label>
            <input
              type="text"
              required
              placeholder="Ej. Llaves Automotrices, Candados, Forjas"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              value={catForm.NombreCategoria}
              onChange={(e) => setCatForm((prev) => ({ ...prev, NombreCategoria: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-bold text-slate-700">Clasificación / Grupo</label>
            <Select
              value={catForm.Clasificacion}
              onChange={(e) => setCatForm((prev) => ({ ...prev, Clasificacion: e.target.value }))}
              options={[
                { value: "Automotriz", label: "Automotriz" },
                { value: "Residencial", label: "Residencial" },
                { value: "Servicios", label: "Servicios" },
                { value: "Accesorios", label: "Accesorios y Herramientas" },
              ]}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <span className="font-bold text-slate-700">Cómo se identifica</span>

            {/* Vista previa */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
              <ImagenCategoria
                categoria={categoriaPreview}
                className="h-14 w-14 shrink-0 rounded-2xl"
                claseFoto="border border-slate-200 bg-white object-cover"
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-black ${
                    nombreLimpio ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {nombreLimpio || "Nombre de la categoría"}
                </p>
                <p className="text-xs text-slate-500">{identificacion.etiqueta}</p>
              </div>
            </div>

            {/* Pestañas Símbolo / Foto */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                aria-pressed={pestana === "simbolo"}
                onClick={() => setPestana("simbolo")}
                className={`flex h-11 cursor-pointer items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                  pestana === "simbolo"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Símbolo
              </button>
              <button
                type="button"
                aria-pressed={pestana === "foto"}
                onClick={() => setPestana("foto")}
                className={`flex h-11 cursor-pointer items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                  pestana === "foto"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Foto
              </button>
            </div>

            {pestana === "simbolo" ? (
              <SelectorSimbolo
                categoria={catForm}
                muestraFoto={identificacion.muestraFoto}
                tieneSimboloElegido={identificacion.tieneSimboloElegido}
                onElegirIcono={(clave) => setCatForm((prev) => ({ ...prev, Icono: clave }))}
                onElegirColor={(clave) => setCatForm((prev) => ({ ...prev, ColorIcono: clave }))}
                onUsarSugerido={() => setCatForm((prev) => ({ ...prev, Icono: null, ColorIcono: null }))}
              />
            ) : (
              <div className="flex flex-col gap-2">
                {catForm.ImagenUrl && !catForm.EliminarImagen && !catForm.ArchivoImagen && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <ImagenMiniatura
                        url={catForm.ImagenUrl}
                        alt="Imagen actual"
                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                      <span className="truncate text-xs font-bold text-slate-800">Imagen actual asignada</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCatForm((prev) => ({ ...prev, EliminarImagen: true }))}
                      className="shrink-0 cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      Borrar imagen
                    </button>
                  </div>
                )}
                {catForm.EliminarImagen && !catForm.ArchivoImagen && (
                  <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-800">
                    <span>La imagen se eliminará al guardar.</span>
                    <button
                      type="button"
                      onClick={() => setCatForm((prev) => ({ ...prev, EliminarImagen: false }))}
                      className="cursor-pointer text-xs font-black text-rose-700 underline hover:text-rose-950"
                    >
                      Deshacer
                    </button>
                  </div>
                )}
                <SelectorImagen
                  archivo={catForm.ArchivoImagen}
                  onChange={(file) => setCatForm((prev) => ({ ...prev, ArchivoImagen: file, EliminarImagen: file ? false : prev.EliminarImagen }))}
                />
              </div>
            )}
          </div>

          {catFormError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-700">
              {catFormError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              data-cerrar-ventana
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSavingCat}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{isSavingCat ? "Guardando..." : "Guardar Categoría"}</span>
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
