import { useRef, useState } from "react";
import { Lock, Unlock } from "lucide-react";
import Ventana from "../common/Ventana";
import { cajaService } from "../../services/caja.service";
import { leerFondoInicial } from "../../utils/fondoInicial";

// Pide el fondo inicial cuando se intenta operar con la caja cerrada (ver hooks/useCajaParaOperar).
export default function AbrirCajaModal({ userId, textoBoton = "Abrir y continuar", onAbierta, onCancelar }) {
  const [monto, setMonto] = useState("");
  const [error, setError] = useState("");
  const [abriendo, setAbriendo] = useState(false);
  const enviandoRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (enviandoRef.current) return;

    const fondo = leerFondoInicial(monto);
    if (fondo.error) {
      setError(fondo.error);
      return;
    }

    enviandoRef.current = true;
    setAbriendo(true);
    setError("");
    try {
      await cajaService.abrirCaja({ montoInicial: fondo.monto, idUsuario: userId });
      onAbierta();
    } catch (err) {
      // 409: alguien la abrió en otro equipo mientras tanto; ya se puede continuar
      if (err?.status === 409) {
        onAbierta();
        return;
      }
      setError(err?.message || "No se pudo abrir la caja.");
      enviandoRef.current = false;
      setAbriendo(false);
    }
  };

  return (
    <Ventana
      etiqueta="Abrir caja"
      onCerrar={onCancelar}
      ocupado={abriendo}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex w-full max-w-sm flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">La caja está cerrada</h3>
            <p className="mt-0.5 text-sm font-medium text-slate-600">
              Cuenta el dinero que hay para dar cambio y ábrela para continuar.
            </p>
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-extrabold text-slate-700">
          Fondo inicial
          <span className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
              $
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              autoFocus
              value={monto}
              disabled={abriendo}
              onChange={(e) => {
                setMonto(e.target.value);
                if (error) setError("");
              }}
              className="min-h-[52px] w-full rounded-2xl border border-slate-300 bg-slate-50 !pl-8 pr-3 text-xl font-black text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </span>
          <span className="text-xs font-medium text-slate-500">Si no hay dinero, escribe 0.</span>
        </label>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-sm font-bold text-rose-700">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            data-cerrar-ventana
            disabled={abriendo}
            className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={abriendo}
            className="inline-flex min-h-[48px] flex-[1.6] items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-black text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Unlock className="h-4 w-4" aria-hidden="true" />
            {abriendo ? "Abriendo..." : textoBoton}
          </button>
        </div>
      </form>
    </Ventana>
  );
}
