import CreatableCombobox from "../CreatableCombobox";
import Select from "../../common/Select";
import {
  SUBTIPOS_AUTOMOTRICES,
  CONFIGURACIONES_BOTONES,
  FORJAS_ESPARDINES_COMUNES,
  CHIPS_TRANSPONDERS,
  FRECUENCIAS_COMUNES,
} from "../catalogConstants";

function Campo({ etiqueta, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="font-bold text-slate-700">{etiqueta}</label>
      {children}
    </div>
  );
}

export function CampoSubtipo({ form }) {
  return (
    <Campo etiqueta="Subtipo / Formato *">
      <Select
        value={form.autoSubtipo}
        onChange={(e) => form.setAutoSubtipo(e.target.value)}
        options={SUBTIPOS_AUTOMOTRICES}
        placeholder="Elige el subtipo"
      />
    </Campo>
  );
}

export function CampoMarca({ form, etiqueta = "Marca Vehicular *" }) {
  const { autoMarca, compatibilidades, handleAutoMarcaChange, marcaBloqueadaPorCompatibilidad, marcasDisponibles } = form;
  const valorMostrado = marcaBloqueadaPorCompatibilidad
    ? [...new Set(compatibilidades.map((c) => String(c.marca || "").trim()).filter(Boolean))].join(", ")
    : autoMarca;

  return (
    <Campo etiqueta={etiqueta}>
      <CreatableCombobox
        value={valorMostrado}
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
    </Campo>
  );
}

export function CampoModelo({ form, onChange }) {
  return (
    <Campo etiqueta="Modelo / Línea">
      <CreatableCombobox
        value={form.autoModelo}
        onChange={(val) => onChange(val)}
        options={form.modelosSugeridos}
        placeholder="Ej. City, Jetta, Aveo..."
      />
    </Campo>
  );
}

export function CampoBotones({ form }) {
  return (
    <Campo etiqueta="Botones / Configuración">
      <Select
        value={form.autoBotones}
        onChange={(e) => form.setAutoBotones(e.target.value)}
        options={CONFIGURACIONES_BOTONES}
        placeholder="Elige los botones (opcional)"
        clearable
      />
    </Campo>
  );
}

export function CampoForja({ form }) {
  return (
    <Campo etiqueta="Forja / Espadín">
      <CreatableCombobox
        value={form.autoForja}
        onChange={(val) => form.setAutoForja(val)}
        options={FORJAS_ESPARDINES_COMUNES}
        placeholder="Ej. HON66, HU66..."
      />
    </Campo>
  );
}

export function CampoChip({ form }) {
  return (
    <Campo etiqueta="Tipo de Chip (Transponder)">
      <CreatableCombobox
        value={form.autoChip}
        onChange={(val) => form.setAutoChip(val)}
        options={CHIPS_TRANSPONDERS}
        placeholder="Ej. ID46, ID48..."
      />
    </Campo>
  );
}

export function CampoFrecuencia({ form }) {
  return (
    <Campo etiqueta="Frecuencia">
      <CreatableCombobox
        value={form.autoFrecuencia}
        onChange={(val) => form.setAutoFrecuencia(val)}
        options={FRECUENCIAS_COMUNES}
        placeholder="Ej. 315 MHz, 433 MHz..."
      />
    </Campo>
  );
}
