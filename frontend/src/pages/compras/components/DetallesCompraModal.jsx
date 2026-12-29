import { useState } from "react";
import { X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import { CLASE_CAMPO_AGENDA } from "../../agenda/utils/agenda";
import {
  MAX_CANTIDAD_COMPRA,
  normalizarCantidadTexto,
  validarTelefonoCompra,
} from "../utils/compras";

export default function DetallesCompraModal({
  compra,
  onCerrar,
  onGuardar,
}) {
  const esDelCatalogo = compra?.IdItem != null;
  const cantidadInicial = Number(compra?.Cantidad) || 1;

  const [descripcion, setDescripcion] = useState(() => compra?.Nombre || "");
  const [cantidadStr, setCantidadStr] = useState(() => String(cantidadInicial));
  const [ultimaCantidadValida, setUltimaCantidadValida] = useState(cantidadInicial);
  const [nota, setNota] = useState(() => compra?.Nota || "");
  const [cliente, setCliente] = useState(() => compra?.Cliente || "");
  const [telefono, setTelefono] = useState(() => compra?.Telefono || "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const normalizarCantidadEnBlur = () => {
    const normalizada = normalizarCantidadTexto(
      cantidadStr,
      ultimaCantidadValida,
      MAX_CANTIDAD_COMPRA
    );
    setUltimaCantidadValida(normalizada);
    setCantidadStr(String(normalizada));
  };

  const validarYConstruirCambios = () => {
    const descLimpia = descripcion.trim();
    if (!esDelCatalogo) {
      if (!descLimpia) {
        return { error: "Escribe qué hace falta." };
      }
      if (descLimpia.length > 200) {
        return { error: "La descripción no puede superar 200 caracteres." };
      }
    }

    const cantLimpia = cantidadStr.trim();
    if (!/^\d+$/.test(cantLimpia)) {
      return { error: `La cantidad debe ser un número entero entre 1 y ${MAX_CANTIDAD_COMPRA}.` };
    }
    const cantNum = Number(cantLimpia);
    if (!Number.isSafeInteger(cantNum) || cantNum < 1 || cantNum > MAX_CANTIDAD_COMPRA) {
      return { error: `La cantidad debe ser un número entero entre 1 y ${MAX_CANTIDAD_COMPRA}.` };
    }

    const notaLimpia = nota.trim();
    if (notaLimpia.length > 200) {
      return { error: "La nota no puede superar 200 caracteres." };
    }

    const clienteLimpio = cliente.trim();
    if (clienteLimpio.length > 120) {
      return { error: "El nombre del cliente no puede superar 120 caracteres." };
    }

    const validacionTel = validarTelefonoCompra(telefono);
    if (!validacionTel.ok) {
      return { error: validacionTel.error };
    }

    if (validacionTel.digitos && !clienteLimpio) {
      return { error: "Escribe el nombre del cliente." };
    }

    const cambios = {};
    if (!esDelCatalogo && descLimpia !== (compra?.Nombre || "")) {
      cambios.descripcion = descLimpia;
    }
    if (cantNum !== cantidadInicial) {
      cambios.cantidad = cantNum;
    }
    const notaActual = compra?.Nota || "";
    if (notaLimpia !== notaActual) {
      cambios.nota = notaLimpia || null;
    }
    const clienteActual = compra?.Cliente || "";
    if (clienteLimpio !== clienteActual) {
      cambios.cliente = clienteLimpio || null;
    }
    const telActual = compra?.Telefono || "";
    const telNuevo = validacionTel.digitos || "";
    if (telNuevo !== telActual) {
      cambios.telefono = telNuevo || null;
    }

    return {
      cambios,
      sinCambios: Object.keys(cambios).length === 0,
    };
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (guardando) return;

    const resultado = validarYConstruirCambios();
    if (resultado.error) {
      setError(resultado.error);
      return;
    }

    if (resultado.sinCambios) {
      onCerrar?.();
      return;
    }

    setGuardando(true);
    setError("");
    try {
      await onGuardar(compra.IdCompra, resultado.cambios);
      onCerrar?.();
    } catch (err) {
      setError(err?.message || "No se pudieron guardar los detalles.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Ventana
      etiqueta="Detalles"
      onCerrar={onCerrar}
      ocupado={guardando}
      avisarCambios
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-800">Detalles</h3>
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
          {esDelCatalogo ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <p className="break-words text-sm font-extrabold text-slate-800">
                {compra.Nombre}
              </p>
            </div>
          ) : (
            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">
                ¿Qué hace falta?
              </span>
              <input
                type="text"
                data-foco-inicial
                maxLength={200}
                disabled={guardando}
                value={descripcion}
                onChange={(e) => {
                  setDescripcion(e.target.value);
                  if (error) setError("");
                }}
                className={CLASE_CAMPO_AGENDA}
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="block text-xs font-bold text-slate-700">Cantidad</span>
            <input
              type="text"
              inputMode="numeric"
              data-foco-inicial={esDelCatalogo ? "" : undefined}
              disabled={guardando}
              value={cantidadStr}
              onChange={(e) => {
                setCantidadStr(e.target.value);
                if (error) setError("");
              }}
              onBlur={normalizarCantidadEnBlur}
              className={CLASE_CAMPO_AGENDA}
            />
          </label>

          <label className="block space-y-1">
            <span className="block text-xs font-bold text-slate-700">
              Nota (opcional)
            </span>
            <input
              type="text"
              maxLength={200}
              placeholder="De las doradas"
              disabled={guardando}
              value={nota}
              onChange={(e) => {
                setNota(e.target.value);
                if (error) setError("");
              }}
              className={CLASE_CAMPO_AGENDA}
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">
                Cliente (opcional)
              </span>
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
              <span className="block text-xs text-slate-500">
                Llénalo solo si es un pedido especial
              </span>
            </label>

            <label className="block space-y-1">
              <span className="block text-xs font-bold text-slate-700">
                Teléfono (opcional)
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
