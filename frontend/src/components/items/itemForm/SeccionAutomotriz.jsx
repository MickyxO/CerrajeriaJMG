import CreatableCombobox from "../CreatableCombobox";
import Select from "../../common/Select";
import {
  SUBTIPOS_AUTOMOTRICES,
  CONFIGURACIONES_BOTONES,
  FORJAS_ESPARDINES_COMUNES,
  CHIPS_TRANSPONDERS,
  FRECUENCIAS_COMUNES,
} from "../catalogConstants";

export default function SeccionAutomotriz({ form }) {
  const {
    autoSubtipo,
    setAutoSubtipo,
    marcasDisponibles,
    autoMarca,
    handleAutoMarcaChange,
    autoModelo,
    handleAutoModeloChange,
    compatibilidades,
    marcaBloqueadaPorCompatibilidad,
    modelosSugeridos,
    autoBotones,
    setAutoBotones,
    autoForja,
    setAutoForja,
    autoChip,
    setAutoChip,
    autoFrecuencia,
    setAutoFrecuencia,
  } = form;

  const valorMarcaMostrada = marcaBloqueadaPorCompatibilidad
    ? [...new Set(compatibilidades.map((c) => String(c.marca || "").trim()).filter(Boolean))].join(", ")
    : autoMarca;

  return (
    <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 flex flex-col gap-3 shrink-0">
      <span className="font-extrabold text-blue-900 flex items-center gap-1.5">
        <span>Atributos Automotrices:</span>
        <span className="hidden text-[11px] text-blue-600 font-semibold sm:inline">(Generación canónica sin errores ortográficos)</span>
      </span>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Subtipo */}
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Subtipo / Formato *</label>
          <Select
            value={autoSubtipo}
            onChange={(e) => setAutoSubtipo(e.target.value)}
            options={SUBTIPOS_AUTOMOTRICES}
            placeholder="Elige el subtipo"
          />
        </div>

        {/* Marca Automotriz (Creatable) */}
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Marca Vehicular *</label>
          <CreatableCombobox
            value={valorMarcaMostrada}
            onChange={(val) => handleAutoMarcaChange(val)}
            options={marcasDisponibles}
            placeholder="Ej. Honda, Volkswagen, Chevrolet..."
            disabled={marcaBloqueadaPorCompatibilidad}
          />
          {marcaBloqueadaPorCompatibilidad && (
            <p className="text-[12px] font-medium text-slate-500">
              La marca se cambia en Más detalles › Compatibilidad
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Modelo / Vehículo (Creatable) */}
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Modelo / Línea</label>
          <CreatableCombobox
            value={autoModelo}
            onChange={(val) => handleAutoModeloChange(val)}
            options={modelosSugeridos}
            placeholder="Ej. City, Jetta, Aveo..."
          />
        </div>

        {/* Configuración de Botones */}
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Botones / Configuración</label>
          <Select
            value={autoBotones}
            onChange={(e) => setAutoBotones(e.target.value)}
            options={CONFIGURACIONES_BOTONES}
            placeholder="Elige los botones (opcional)"
            clearable
          />
        </div>

        {/* Forja / Espadín (Creatable) */}
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Forja / Espadín</label>
          <CreatableCombobox
            value={autoForja}
            onChange={(val) => setAutoForja(val)}
            options={FORJAS_ESPARDINES_COMUNES}
            placeholder="Ej. HON66, HU66..."
          />
        </div>
      </div>

      {/* Transponder & Frecuencia opcionales */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-blue-100/80">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Tipo de Chip (Transponder)</label>
          <CreatableCombobox
            value={autoChip}
            onChange={(val) => setAutoChip(val)}
            options={CHIPS_TRANSPONDERS}
            placeholder="Ej. ID46, ID48..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-bold text-slate-700">Frecuencia</label>
          <CreatableCombobox
            value={autoFrecuencia}
            onChange={(val) => setAutoFrecuencia(val)}
            options={FRECUENCIAS_COMUNES}
            placeholder="Ej. 315 MHz, 433 MHz..."
          />
        </div>
      </div>
    </div>
  );
}
