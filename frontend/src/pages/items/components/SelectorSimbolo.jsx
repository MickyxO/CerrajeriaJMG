import { COLORES, SIMBOLOS, simboloDeCategoria } from "../../../utils/simbolosCategoria";

export default function SelectorSimbolo({
  categoria,
  muestraFoto,
  tieneSimboloElegido,
  onElegirIcono,
  onElegirColor,
  onUsarSugerido,
}) {
  const { simbolo: simboloActivo, color: colorActivo } = simboloDeCategoria(categoria);

  return (
    <div className="flex flex-col gap-3">
      {muestraFoto && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
          Mientras tenga foto, se muestra la foto.
        </div>
      )}

      <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5">
        <div className="grid grid-cols-5 justify-items-center gap-2 sm:grid-cols-7">
          {SIMBOLOS.map((item) => {
            const Icono = item.Icono;
            const activo = simboloActivo.clave === item.clave;
            return (
              <button
                key={item.clave}
                type="button"
                title={item.nombre}
                aria-label={item.nombre}
                aria-pressed={activo}
                onClick={() => onElegirIcono(item.clave)}
                className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                  activo
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icono className="h-[22px] w-[22px]" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-slate-600">Color</span>
        <div className="flex flex-wrap gap-2">
          {COLORES.map((col) => {
            const activo = colorActivo.clave === col.clave;
            return (
              <button
                key={col.clave}
                type="button"
                title={col.nombre}
                aria-label={col.nombre}
                aria-pressed={activo}
                onClick={() => onElegirColor(col.clave)}
                className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                  activo
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`h-6 w-6 rounded-full ${col.muestra}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>

      {tieneSimboloElegido && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onUsarSugerido}
            className="min-h-[44px] cursor-pointer px-2 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
          >
            Usar el sugerido
          </button>
        </div>
      )}
    </div>
  );
}
