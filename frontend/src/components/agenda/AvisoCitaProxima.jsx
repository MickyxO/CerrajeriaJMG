import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import {
  citasProximas,
  claveAvisoCita,
  formatearHora12,
  textoTiempoRestanteCita,
} from "../../pages/agenda/utils/agenda";

const STORAGE_VISTOS_KEY = "softsmith.agenda.vistos";

function podarMapaVistos(mapa, ahoraMs) {
  const limpio = {};
  let cambio = false;

  if (!mapa || typeof mapa !== "object" || Array.isArray(mapa)) {
    return { limpio, cambio: true };
  }

  for (const [clave, valor] of Object.entries(mapa)) {
    const ts = typeof valor === "number" ? valor : Date.parse(valor);
    if (Number.isFinite(ts) && ts > ahoraMs) {
      limpio[clave] = ts;
    } else {
      cambio = true;
    }
  }

  return { limpio, cambio };
}

function guardarVistos(mapa) {
  try {
    if (Object.keys(mapa).length === 0) {
      localStorage.removeItem(STORAGE_VISTOS_KEY);
    } else {
      localStorage.setItem(STORAGE_VISTOS_KEY, JSON.stringify(mapa));
    }
  } catch {
    // Tolerar bloqueos o cuotas de localStorage
  }
}

function leerVistosVigentes(ahoraMs) {
  try {
    const raw = localStorage.getItem(STORAGE_VISTOS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const { limpio, cambio } = podarMapaVistos(parsed, ahoraMs);
    if (cambio) {
      guardarVistos(limpio);
    }
    return limpio;
  } catch {
    return {};
  }
}

export default function AvisoCitaProxima() {
  const { registros, ahoraMs } = useDatosAgenda();
  const navigate = useNavigate();
  const location = useLocation();

  const [vistos, setVistos] = useState(() => leerVistosVigentes(Date.now()));

  // Limpiar de localStorage las entradas de citas cuya hora ya pasó.
  useEffect(() => {
    leerVistosVigentes(ahoraMs);
  }, [ahoraMs]);

  const proximas = useMemo(
    () => citasProximas(registros, ahoraMs, 30),
    [registros, ahoraMs]
  );

  const visibles = useMemo(
    () => proximas.filter((cita) => !vistos[claveAvisoCita(cita)]),
    [proximas, vistos]
  );

  const marcarComoVisto = useCallback(
    (cita) => {
      const clave = claveAvisoCita(cita);
      const ts = cita?.FechaHora ? Date.parse(cita.FechaHora) : NaN;
      const expiraMs = Number.isFinite(ts) ? ts : ahoraMs + 30 * 60_000;

      setVistos((prev) => {
        const { limpio } = podarMapaVistos(prev, ahoraMs);
        const siguiente = { ...limpio, [clave]: expiraMs };
        guardarVistos(siguiente);
        return siguiente;
      });
    },
    [ahoraMs]
  );

  if (visibles.length === 0) {
    return null;
  }

  const actual = visibles[0];
  const restantes = visibles.length - 1;
  const enAgenda = location.pathname === "/agenda";
  const horaTexto = formatearHora12(actual.Hora);

  const handleVerAgenda = () => {
    marcarComoVisto(actual);
    navigate("/agenda");
  };

  const handleEntendido = () => {
    marcarComoVisto(actual);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-3 right-3 top-[4.75rem] z-40 sm:left-auto sm:right-4 sm:w-[360px] print:hidden bg-slate-900 text-white rounded-2xl shadow-2xl p-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-extrabold text-white">
              {textoTiempoRestanteCita(actual, ahoraMs)}
            </p>
            {restantes > 0 && (
              <span className="shrink-0 text-xs font-bold text-slate-300">
                y {restantes} más
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-sm font-bold text-blue-200">
            {actual.Cliente}
            {horaTexto ? `, ${horaTexto}` : ""}
          </p>

          <p className="mt-1 line-clamp-2 break-words text-xs text-slate-300">
            {actual.Asunto}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {!enAgenda && (
              <button
                type="button"
                onClick={handleVerAgenda}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-500 transition-colors cursor-pointer"
              >
                Ver agenda
              </button>
            )}
            <button
              type="button"
              onClick={handleEntendido}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-white/15 px-3.5 text-xs font-bold text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
