
export default function ImageZoom({ zoomSrc, setZoomSrc }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs cursor-pointer"
      onClick={() => setZoomSrc(null)}
    >
      <img
        src={zoomSrc}
        alt="Vista ampliada"
        className="max-h-[85vh] max-w-[85vw] rounded-3xl object-contain shadow-2xl"
      />
    </div>
  );
}
