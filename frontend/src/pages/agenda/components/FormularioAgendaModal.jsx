import { useMemo, useState } from "react";
import { X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import {
  CLASE_CAMPO_AGENDA,
  sugerenciaFechaHoraCreacion,
  sumarDias,
} from "../utils/agenda";

const TIPOS_CREAR = [
  { id: "COTIZACION", etiqueta: "Cotización" },
  { id: "CITA", etiqueta: "Cita" },
  { id: "PENDIENTE", etiqueta: "Otro" },
];

const ETIQUETA_ASUNTO = {
  COTIZACION: "¿Qué quiere cotizar?",
  CITA: "¿A qué viene?",
  PENDIENTE: "¿Qué hay que hacer?",
};

function normalizarMontoParaMostrar(valorStr) {
  const limpio = String(valorStr ?? "").trim();
  if (!limpio) return "";
  const num = Number(limpio);
  if (!Number.isFinite(num) || num <= 0) return limpio;
  const red = Math.round((num + Number.EPSILON) * 100) / 100;
  return String(red);
}

export default function FormularioAgendaModal({
  registro = null,
  hoy,
  onCerrar,
  onGuardar,
}) {
  const esEdicion = Boolean(registro);
  const manana = useMemo(() => (hoy ? sumarDias(hoy, 1) : ""), [hoy]);
  const sugerenciaInicial = useMemo(() => sugerenciaFechaHoraCreacion(hoy), [hoy]);

  const [tipo, setTipo] = useState(() => (esEdicion ? registro.Tipo : "COTIZACION"));
  const [asunto, setAsunto] = useState(() => (esEdicion ? registro.Asunto || "" : ""));
  const [cliente, setCliente] = useState(() => (esEdicion ? registro.Cliente || "" : ""));
  const [telefono, setTelefono] = useState(() => (esEdicion ? registro.Telefono || "" : ""));
  const [fecha, setFecha] = useState(() =>
    esEdicion ? registro.Fecha || "" : sugerenciaInicial.fecha
  );
  const [hora, setHora] = useState(() =>
    esEdicion ? registro.Hora || "" : sugerenciaInicial.hora
  );
  const [horaTocada, setHoraTocada] = useState(esEdicion);
  const [montoStr, setMontoStr] = useState(() =>
    esEdicion && registro.Monto !== null && registro.Monto !== undefined
      ? String(registro.Monto)
      : ""
  );
  const [cambioPorBoton, setCambioPorBoton] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cambiarTipo = (nuevoTipo) => {
    setTipo(nuevoTipo);
    setError("");
    if (!esEdicion && !horaTocada) {
      if (nuevoTipo === "CITA") {
        setHora("");
      } else {
        setHora(sugerenciaInicial.hora);
      }
    }
  };

  const elegirFechaRapida = (nuevaFecha) => {
    if (!nuevaFecha) return;
    setFecha(nuevaFecha);
    setCambioPorBoton(true);
    setError("");
  };

  const validarYConstruirPayload = () => {
    const asuntoLimpio = asunto.trim();
    if (!asuntoLimpio) {
      return { error: "Escribe el asunto." };
    }
    if (asuntoLimpio.length > 300) {
      return { error: "El asunto no puede superar 300 caracteres." };
    }

    const clienteLimpio = cliente.trim();
    if (!clienteLimpio) {
      return { error: "Escribe el nombre del cliente." };
    }
    if (clienteLimpio.length > 120) {
      return { error: "El nombre del cliente no puede superar 120 caracteres." };
    }

    const telLimpio = telefono.trim();
    if (tipo === "COTIZACION" && !telLimpio) {
      return { error: "El teléfono es obligatorio para una cotización." };
    }
    if (telLimpio) {
      if (!/^[0-9\s\-()+]+$/.test(telLimpio)) {
        return {
          error: "El teléfono solo puede contener números, espacios, guiones, paréntesis o +.",
        };
      }
      const digitos = telLimpio.replace(/\D/g, "");
      if (digitos.length < 10 || digitos.length > 15) {
        return { error: "El teléfono debe tener entre 10 y 15 dígitos." };
      }
    }

    if (!fecha) {
      return { error: "Elige una fecha." };
    }
    if (!hora) {
      return { error: "Escribe la hora." };
    }

    let montoValor = null;
    if (tipo === "COTIZACION" && montoStr.trim() !== "") {
      const num = Number(montoStr.trim());
      if (!Number.isFinite(num)) {
        return { error: "El precio debe ser un número válido." };
      }
      const red = Math.round((num + Number.EPSILON) * 100) / 100;
      if (num <= 0 || red <= 0) {
        return { error: "El precio debe ser mayor que 0." };
      }
      if (num > 9999999.99 || red > 9999999.99) {
        return { error: "El precio no puede superar 9,999,999.99." };
      }
      montoValor = red;
    }

    if (!esEdicion) {
      return {
        payload: {
          tipo,
          fecha,
          hora,
          cliente: clienteLimpio,
          telefono: telLimpio || null,
          asunto: asuntoLimpio,
          monto: tipo === "COTIZACION" ? montoValor : null,
        },
      };
    }

    const cambios = {};
    if (asuntoLimpio !== (registro.Asunto || "")) {
      cambios.asunto = asuntoLimpio;
    }
    if (clienteLimpio !== (registro.Cliente || "")) {
      cambios.cliente = clienteLimpio;
    }
    const telActual = registro.Telefono || "";
    const telNuevoDigitos = telLimpio ? telLimpio.replace(/\D/g, "") : "";
    if (telNuevoDigitos !== telActual) {
      cambios.telefono = telLimpio || null;
    }
    if (fecha !== (registro.Fecha || "") || hora !== (registro.Hora || "")) {
      cambios.fecha = fecha;
      cambios.hora = hora;
    }
    if (tipo === "COTIZACION") {
      const montoActual =
        registro.Monto !== null && registro.Monto !== undefined ? Number(registro.Monto) : null;
      if (montoValor !== montoActual) {
        cambios.monto = montoValor;
      }
    }

    return { payload: cambios, sinCambios: Object.keys(cambios).length === 0 };
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (guardando) return;

    const resultado = validarYConstruirPayload();
    if (resultado.error) {
      setError(resultado.error);
      return;
    }

    if (esEdicion && resultado.sinCambios) {
      onCerrar?.();
      return;
    }

    setGuardando(true);
    setError("");
    try {
      await onGuardar(resultado.payload);
      onCerrar?.();
    } catch (err) {
      setError(err?.message || "No se pudo guardar en la agenda.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Ventana
      etiqueta={esEdicion ? "Editar registro de agenda" : "Anotar en la agenda"}
      onCerrar={onCerrar}
      ocupado={guardando}
      avisarCambios
      hayCambios={cambioPorBoton}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-800">
            {esEdicion ? "Editar" : "Anotar en la agenda"}
          </h3>
          <button
            type="button"
            data-cerrar-ventana
            disabled={guardando}
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="space-y-4">
          {!esEdicion && (
            <div
              role="radiogroup"
              aria-label="Tipo de registro"
              className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
            >
              {TIPOS_CREAR.map((opcion) => {
                const activo = tipo === opcion.id;
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    disabled={guardando}
                    onClick={() => cambiarTipo(opcion.id)}
                    className={`min-h-[40px] rounded-lg px-2 text-sm font-bold transition-colors cursor-pointer ${
                      activo
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opcion.etiqueta}
                  </button>
                );
              })}
            </div>
          )}

          <label className="block space-y-1">
            <span className="block text-xs font-bold text-slate-700">
              {ETIQUETA_ASUNTO[tipo] || "¿Qué hay que hacer?"}
            </span>
            <input
              type="text"
              data-foco-inicial
              maxLength={300}
              disabled={guardando}
              value={asunto}
              onChange={(e) => {
                setAsunto(e.target.value);
                if (error) setError("");
              }}
              className={CLASE_CAMPO_AGENDA}
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">Cliente</span>
              <input
                type="text"
                maxLength={120}
                disabled={guardando}
                value={cliente}
                onChange={(e) => {
                  setCliente(e.target.value);
                  if (error) setError("");
                }}
                className={CLASE_CAMPO_AGENDA}
              />
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">
                {tipo === "COTIZACION" ? "Teléfono" : "Teléfono (opcional)"}
              </span>
              <input
                type="tel"
                inputMode="tel"
                disabled={guardando}
                value={telefono}
                onChange={(e) => {
                  setTelefono(e.target.value);
                  if (error) setError("");
                }}
                className={CLASE_CAMPO_AGENDA}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="agenda-campo-fecha"
                  className="text-xs font-bold text-slate-700"
                >
                  {tipo === "CITA" ? "Día" : "Avisarle el"}
                </label>
                {hoy && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={guardando}
                      onClick={() => elegirFechaRapida(hoy)}
                      className={`rounded-lg px-2 py-0.5 text-xs font-bold cursor-pointer ${
                        fecha === hoy
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      disabled={guardando}
                      onClick={() => elegirFechaRapida(manana)}
                      className={`rounded-lg px-2 py-0.5 text-xs font-bold cursor-pointer ${
                        fecha === manana
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Mañana
                    </button>
                  </div>
                )}
              </div>
              <input
                id="agenda-campo-fecha"
                type="date"
                disabled={guardando}
                value={fecha}
                onChange={(e) => {
                  setFecha(e.target.value);
                  if (error) setError("");
                }}
                className={CLASE_CAMPO_AGENDA}
              />
            </div>

            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">Hora</span>
              <input
                type="time"
                disabled={guardando}
                value={hora}
                onChange={(e) => {
                  setHora(e.target.value);
                  setHoraTocada(true);
                  if (error) setError("");
                }}
                className={CLASE_CAMPO_AGENDA}
              />
            </label>
          </div>

          {tipo === "COTIZACION" && (
            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">
                Precio total (opcional)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                disabled={guardando}
                value={montoStr}
                onChange={(e) => {
                  setMontoStr(e.target.value);
                  if (error) setError("");
                }}
                onBlur={() => setMontoStr((v) => normalizarMontoParaMostrar(v))}
                className={CLASE_CAMPO_AGENDA}
              />
              <span className="block text-xs text-slate-500">
                Si todavía no lo sabes, déjalo vacío
              </span>
            </label>
          )}

          <div className="space-y-3 pt-1">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                data-cerrar-ventana
                disabled={guardando}
                className="min-h-[42px] rounded-xl px-4 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="min-h-[42px] rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {guardando ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
