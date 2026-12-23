import { Lock, Unlock } from "lucide-react";

export default function AbrirCajaTarjeta({
  montoInicial,
  setMontoInicial,
  normalizarMontoAlSalir,
  isOpening,
  aperturaError,
  handleAbrirCaja,
}) {
  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-600">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-800 sm:text-lg">
              La caja está cerrada
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
              Ábrela con el dinero que dejas para dar cambio. Sin abrirla no se puede vender.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAbrirCaja}
          className="flex w-full flex-col gap-3 sm:flex-row sm:items-end lg:w-auto"
        >
          <div className="flex flex-col gap-1 sm:w-48">
            <label
              htmlFor="abrir-caja-fondo-inicial"
              className="text-xs font-extrabold text-slate-700"
            >
              Fondo inicial
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                $
              </span>
              <input
                id="abrir-caja-fondo-inicial"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="¿Con cuánto abres?"
                value={montoInicial}
                onChange={(e) => setMontoInicial(e.target.value)}
                onBlur={normalizarMontoAlSalir}
                disabled={isOpening}
                className="min-h-[44px] w-full rounded-2xl border border-slate-300 bg-slate-50 pl-7 pr-3 py-2 text-sm font-extrabold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isOpening}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:w-auto shrink-0"
          >
            <Unlock className="h-4 w-4" aria-hidden="true" />
            <span>{isOpening ? "Abriendo..." : "Abrir caja"}</span>
          </button>
        </form>
      </div>

      {aperturaError && (
        <div
          role="alert"
          className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
        >
          {aperturaError}
        </div>
      )}
    </section>
  );
}
