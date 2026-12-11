import SelectorImagen from "../../common/SelectorImagen";
import ImagenMiniatura from "../../common/ImagenMiniatura";

export default function FotoSection({ form }) {
  const {
    currentImageUrl,
    eliminarFoto,
    setEliminarFoto,
    uploadFile,
    setUploadFile,
    remoteImageUrl,
    setRemoteImageUrl,
  } = form;

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
      <span className="font-bold text-slate-700">Fotografía:</span>

      {/* Foto actual */}
      {currentImageUrl && !eliminarFoto && (
        <div className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <ImagenMiniatura
              url={currentImageUrl}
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

      <SelectorImagen
        archivo={uploadFile}
        onChange={(file) => {
          setUploadFile(file);
          if (file) {
            setEliminarFoto(false);
            setRemoteImageUrl("");
          }
        }}
      />

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-[11px] text-slate-400">o desde una URL:</span>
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
  );
}
