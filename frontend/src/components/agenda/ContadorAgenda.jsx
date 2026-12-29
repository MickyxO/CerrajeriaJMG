import { useMemo } from "react";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import { contarPendientesAtrasados } from "../../pages/agenda/utils/agenda";

function textoPendientesAtrasados(cantidad) {
  return cantidad === 1
    ? "1 pendiente atrasado"
    : `${cantidad} pendientes atrasados`;
}

function InsigniaAtrasados({ cantidad, className = "", soloVisual = false }) {
  if (cantidad <= 0) return null;
  const textoVisible = cantidad > 99 ? "99+" : String(cantidad);

  return (
    <span
      className={`inline-flex items-center justify-center bg-rose-600 text-white text-xs font-extrabold min-w-[22px] h-[22px] px-1.5 rounded-full leading-none ${className}`}
      aria-hidden={soloVisual ? "true" : undefined}
    >
      <span aria-hidden={soloVisual ? undefined : "true"}>{textoVisible}</span>
      {!soloVisual && (
        <span className="sr-only"> {textoPendientesAtrasados(cantidad)}</span>
      )}
    </span>
  );
}

export default function ContadorAgenda({ className = "" }) {
  const { hoy, registros, ahoraMs } = useDatosAgenda();
  const atrasados = useMemo(
    () => contarPendientesAtrasados(registros, hoy, ahoraMs),
    [registros, hoy, ahoraMs]
  );

  return <InsigniaAtrasados cantidad={atrasados} className={className} />;
}

export function BotonMasAgenda({ onClick, icono }) {
  const { hoy, registros, ahoraMs } = useDatosAgenda();
  const atrasados = useMemo(
    () => contarPendientesAtrasados(registros, hoy, ahoraMs),
    [registros, hoy, ahoraMs]
  );

  const etiqueta =
    atrasados > 0
      ? `Más opciones, ${textoPendientesAtrasados(atrasados)}`
      : "Más opciones";

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold text-blue-300 hover:text-blue-100 transition-colors duration-150"
      aria-label={etiqueta}
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl">
        {icono}
        <InsigniaAtrasados
          cantidad={atrasados}
          className="absolute -right-1.5 -top-1"
          soloVisual
        />
      </span>
      <span className="leading-none">Más</span>
    </button>
  );
}
