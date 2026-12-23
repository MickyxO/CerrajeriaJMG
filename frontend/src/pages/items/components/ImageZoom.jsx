import Ventana from "../../../components/common/Ventana";
export default function ImageZoom({ zoomSrc, setZoomSrc }) {
  return (
    <Ventana
      etiqueta="Imagen ampliada"
      onCerrar={() => setZoomSrc(null)}
      cerrarAlFondo
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs cursor-pointer"
    >
      <img
        src={zoomSrc}
        alt="Vista ampliada"
        data-cerrar-ventana
        className="max-h-[85vh] max-w-[85vw] rounded-3xl object-contain shadow-2xl"
      />
    </Ventana>
  );
}
