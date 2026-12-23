import Ventana from "../../../components/common/Ventana";
import { useEffect, useRef } from "react";
import Select from "../../../components/common/Select";

export default function ConteoModal({ countModalItem, setCountModalItem, conteoFisico, setConteoFisico, conteoMotivo, setConteoMotivo, conteoComentario, setConteoComentario, countError, isSavingCount, handleGuardarConteo }) {
  const inputConteoRef = useRef(null);

  useEffect(() => {
    if (!countModalItem) return;
    const input = inputConteoRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [countModalItem]);

  const conteoTexto = String(conteoFisico ?? "").trim();
  const conteoNumero = conteoTexto === "" ? NaN : Number(conteoTexto);
  const diferenciaConteo = Number.isFinite(conteoNumero)
    ? conteoNumero - Number(countModalItem.StockActual ?? 0)
    : null;

  return (
    <Ventana
      etiqueta={`Conteo de ${countModalItem.Nombre}`}
      onCerrar={() => setCountModalItem(null)}
      ocupado={isSavingCount}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header del Modal */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider text-blue-600">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <line x1="8" y1="6" x2="16" y2="6" />
                <line x1="16" y1="14" x2="16" y2="18" />
                <path d="M16 10h.01" />
                <path d="M12 10h.01" />
                <path d="M8 10h.01" />
                <path d="M12 14h.01" />
                <path d="M8 14h.01" />
                <path d="M12 18h.01" />
                <path d="M8 18h.01" />
              </svg>
              <span>Conteo Físico de Stock</span>
            </span>
            <h3 className="mt-1 text-base font-black text-slate-900">
              {countModalItem.Nombre}
            </h3>
            {countModalItem.CodigoUbicacion && (
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <svg className="h-3.5 w-3.5 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>Ubicación: {countModalItem.CodigoUbicacion}</span>
              </span>
            )}
          </div>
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

        {/* Contenido del Conteo */}
        <div className="my-4 flex flex-col gap-4">
          {/* COMPARATIVA SISTEMA VS FÍSICO */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">En Sistema</span>
              <div className="text-xl font-black text-slate-700">
                {countModalItem.StockActual ?? 0}
              </div>
              <span className="text-[11px] text-slate-400">piezas registradas</span>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase text-blue-700">Diferencia</span>
              {(() => {
                if (diferenciaConteo === null) return <div className="text-xl font-black text-slate-400">-</div>;
                if (diferenciaConteo === 0) {
                  return <div className="text-xl font-black text-blue-600">0 (Exacto)</div>;
                }
                return (
                  <div className={`text-xl font-black ${diferenciaConteo > 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {diferenciaConteo > 0 ? `+${diferenciaConteo}` : diferenciaConteo} piezas
                  </div>
                );
              })()}
              <span className="text-[11px] text-slate-400">
                {diferenciaConteo === null
                  ? "Ingresa un conteo"
                  : diferenciaConteo < 0
                  ? "Faltante / Merma"
                  : diferenciaConteo > 0
                  ? "Excedente / Entrada"
                  : "Sin variación"}
              </span>
            </div>
          </div>

          {/* INPUT NUMÉRICO GRANDE */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-black text-slate-800">
              ¿Cuántas piezas físicas contaste en el cajón / mostrador?
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputConteoRef}
                type="number"
                min="0"
                step="1"
                className="w-full rounded-2xl border-2 border-blue-500 bg-white px-4 py-3 text-center text-3xl font-black text-slate-900 focus:outline-none"
                value={conteoFisico}
                onChange={(e) => setConteoFisico(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleGuardarConteo();
                }}
              />
            </div>

            {/* BOTONES DE AJUSTE RÁPIDO (+1, -1, +5, +10) */}
            <div className="mt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setConteoFisico((prev) => String(Math.max(0, Number(prev || 0) - 1)))}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => setConteoFisico((prev) => String(Math.max(0, Number(prev || 0) + 1)))}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => setConteoFisico((prev) => String(Math.max(0, Number(prev || 0) + 5)))}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                +5
              </button>
              <button
                type="button"
                onClick={() => setConteoFisico((prev) => String(Math.max(0, Number(prev || 0) + 10)))}
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                +10
              </button>
            </div>
          </div>

          {/* MOTIVO DEL CONTEO */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700">Motivo del ajuste:</label>
            <Select
              value={conteoMotivo}
              onChange={(e) => setConteoMotivo(e.target.value)}
              options={[
                "Auditoría / Conteo Físico",
                "Entrada de mercancía / Compra",
                "Merma / Llave rota o dañada",
                "Corrección de error de captura",
              ]}
            />
          </div>

          {/* COMENTARIO OPCIONAL */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700">Nota adicional (opcional):</label>
            <input
              type="text"
              placeholder="Ej. Se encontraron 3 llaves en otro cajón"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              value={conteoComentario}
              onChange={(e) => setConteoComentario(e.target.value)}
            />
          </div>

          {countError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-700">
              {countError}
            </div>
          )}
        </div>

        {/* Footer con Botones de Acción */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            data-cerrar-ventana
            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleGuardarConteo}
            disabled={isSavingCount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-black text-white hover:bg-blue-700 active:scale-95 cursor-pointer shadow-xs"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{isSavingCount ? "Guardando..." : "Confirmar y Actualizar Stock"}</span>
          </button>
        </div>
      </div>
    </Ventana>
  );
}
