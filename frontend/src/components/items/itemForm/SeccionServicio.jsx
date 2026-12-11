import { Wrench, MapPin } from "lucide-react";
import Select from "../../common/Select";

export default function SeccionServicio({ form }) {
  const {
    servicioNombre,
    setServicioNombre,
    vincularRefaccionServicio,
    setVincularRefaccionServicio,
    refaccionSeleccionadaId,
    setRefaccionSeleccionadaId,
    refaccionCantidadServicio,
    setRefaccionCantidadServicio,
    refaccionOptions,
    refaccionSeleccionadaObj,
  } = form;

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col gap-3">
      <div className="flex items-center gap-2 text-amber-900 font-extrabold">
        <Wrench className="h-4 w-4 text-amber-600 shrink-0" />
        <span>Registro de Servicio / Mano de Obra</span>
      </div>
      <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
        Los servicios no descuentan existencias físicas de sí mismos ni requieren coordenadas de gavetas.
      </p>

      <div className="flex flex-col gap-1 pt-1">
        <label className="font-bold text-slate-700">Nombre del Servicio *</label>
        <input
          type="text"
          required
          placeholder="Ej. Programación Llave con Chip, Apertura Residencial, Duplicado Llave Especial"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
          value={servicioNombre}
          onChange={(e) => setServicioNombre(e.target.value)}
        />
      </div>

      {/* VINCULACIÓN DE REFACCIÓN FÍSICA PARA SALIDA AUTOMÁTICA EN POS */}
      <div className="pt-2.5 border-t border-amber-200/70 flex flex-col gap-2">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={vincularRefaccionServicio}
            onChange={(e) => {
              setVincularRefaccionServicio(e.target.checked);
              if (!e.target.checked) {
                setRefaccionSeleccionadaId("");
                setRefaccionCantidadServicio("1");
              }
            }}
            className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
          />
          <span className="text-xs font-bold text-slate-800 select-none">
            ¿Vincular refacción física por defecto? (Salida automática en POS)
          </span>
        </label>
        <p className="text-[11px] text-slate-500">
          Al vender este servicio en el mostrador (POS), la pieza física seleccionada se agregará automáticamente al ticket con precio $0 para descontar su existencia del almacén.
        </p>

        {vincularRefaccionServicio && (
          <div className="mt-1 p-3 rounded-2xl bg-white border border-amber-200/90 shadow-2xs flex flex-col gap-2.5 animate-in fade-in duration-150">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-slate-700">
                Pieza / Refacción a descontar *
              </label>
              <Select
                searchable
                value={refaccionSeleccionadaId}
                onChange={(e) => setRefaccionSeleccionadaId(e.target.value)}
                placeholder="Buscar y seleccionar pieza física..."
                options={refaccionOptions}
                size="sm"
                className="w-full text-xs"
              />
            </div>

            {refaccionSeleccionadaObj && (
              <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                <span className="font-medium text-slate-600">
                  Stock actual en gaveta: <b className="text-slate-900">{refaccionSeleccionadaObj.StockActual ?? 0}</b>
                  {refaccionSeleccionadaObj.CodigoUbicacion && (
                    <span className="ml-2 inline-flex items-center gap-0.5 text-blue-600 font-bold">
                      <MapPin className="h-3 w-3" />
                      {refaccionSeleccionadaObj.CodigoUbicacion}
                    </span>
                  )}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1 w-32">
              <label className="text-[11px] font-bold text-slate-700">Cantidad a descontar</label>
              <input
                type="number"
                min="1"
                max="999"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                value={refaccionCantidadServicio}
                onChange={(e) => setRefaccionCantidadServicio(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
