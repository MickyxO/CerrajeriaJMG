import { formatMoney } from "../../../utils/formato";

export default function BotonCobrar({
  handleCobrar,
  isCharging,
  lines,
  totalPagar,
  faltante = 0,
  compacto = false,
}) {
  const hayFaltante = faltante > 0;

  return (
    <button
      type="button"
      onClick={handleCobrar}
      disabled={isCharging || lines.length === 0 || totalPagar <= 0 || hayFaltante}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-800 ${
        compacto ? "px-2.5 text-sm" : "px-3 text-base"
      } font-black uppercase tracking-wider text-white shadow-lg shadow-blue-600/30 transition-all hover:brightness-110 active:scale-98 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer`}
    >
      {isCharging ? (
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          <span>Procesando...</span>
        </div>
      ) : hayFaltante ? (
        <span className={compacto ? "text-xs sm:text-sm truncate" : "text-sm sm:text-base"}>
          Faltan {formatMoney(faltante)}{compacto ? "" : " por recibir"}
        </span>
      ) : (
        <>
          <span className="truncate">{compacto ? "COBRAR" : `COBRAR ${formatMoney(totalPagar)}`}</span>
          <kbd className="hidden lg:inline-flex items-center rounded-md border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-normal text-white/90">
            F12
          </kbd>
        </>
      )}
    </button>
  );
}
