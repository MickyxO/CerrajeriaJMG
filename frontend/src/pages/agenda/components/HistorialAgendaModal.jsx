import { useCallback, useEffect, useRef, useState } from "react";
import { History, RotateCcw, Search, X } from "lucide-react";
import Ventana from "../../../components/common/Ventana";
import { agendaService } from "../../../services/agenda.service";
import { formatFechaHoraMedia, formatMoney } from "../../../utils/formato";
import { CLASE_CAMPO_AGENDA } from "../utils/agenda";

export default function HistorialAgendaModal({ onCerrar, onReabierto }) {
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");
  const [registros, setRegistros] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState("");
  const [reabriendoId, setReabriendoId] = useState(null);

  const solicitudIdRef = useRef(0);
  const abortRef = useRef(null);
  const montadoRef = useRef(true);
  const primeraCargaRef = useRef(true);

  const cargarPagina = useCallback(async ({ texto, numPagina, anexar }) => {
    const idSolicitud = ++solicitudIdRef.current;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (anexar) {
      setCargandoMas(true);
    } else {
      setCargando(true);
    }
    setError("");

    try {
      const data = await agendaService.historial({
        buscar: texto,
        pagina: numPagina,
        signal: controller.signal,
      });
      if (!montadoRef.current || idSolicitud !== solicitudIdRef.current) return;

      const nuevos = Array.isArray(data?.registros) ? data.registros : [];
      setRegistros((prev) => (anexar ? [...prev, ...nuevos] : nuevos));
      setHayMas(Boolean(data?.hayMas));
      setPagina(numPagina);
      setBusquedaAplicada(texto);
    } catch (err) {
      if (err?.name === "AbortError" || !montadoRef.current) return;
      if (idSolicitud !== solicitudIdRef.current) return;
      setError(err?.message || "No se pudo cargar el historial.");
    } finally {
      if (montadoRef.current && idSolicitud === solicitudIdRef.current) {
        setCargando(false);
        setCargandoMas(false);
      }
    }
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    const esperaMs = primeraCargaRef.current ? 0 : 300;
    primeraCargaRef.current = false;
    const timer = window.setTimeout(() => {
      cargarPagina({ texto: busqueda.trim(), numPagina: 1, anexar: false });
    }, esperaMs);
    return () => window.clearTimeout(timer);
  }, [busqueda, cargarPagina]);

  const manejarVerMas = () => {
    if (cargandoMas || !hayMas) return;
    cargarPagina({
      texto: busquedaAplicada,
      numPagina: pagina + 1,
      anexar: true,
    });
  };

  const manejarReabrir = async (item) => {
    if (reabriendoId !== null) return;
    setReabriendoId(item.IdAgenda);
    setError("");
    try {
      await agendaService.reabrir(item.IdAgenda);
      if (!montadoRef.current) return;
      setRegistros((prev) => prev.filter((r) => r.IdAgenda !== item.IdAgenda));
      onReabierto?.();
    } catch (err) {
      if (!montadoRef.current) return;
      setError(err?.message || "No se pudo reabrir el registro.");
      if (err?.status === 409 || err?.status === 404) {
        cargarPagina({ texto: busquedaAplicada, numPagina: 1, anexar: false });
        onReabierto?.();
      }
    } finally {
      if (montadoRef.current) {
        setReabriendoId(null);
      }
    }
  };

  const hayBusquedaActiva = busquedaAplicada.length > 0;

  return (
    <Ventana
      etiqueta="Historial de la agenda"
      onCerrar={onCerrar}
      ocupado={reabriendoId !== null}
      cerrarAlFondo
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="shrink-0 space-y-3 border-b border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-800">Historial</h3>
            <button
              type="button"
              data-cerrar-ventana
              disabled={reabriendoId !== null}
              aria-label="Cerrar historial"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              data-foco-inicial
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por cliente, asunto o teléfono"
              aria-label="Buscar en el historial"
              className={`${CLASE_CAMPO_AGENDA} pl-9`}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {error && (
            <div className="m-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={() =>
                  cargarPagina({ texto: busqueda.trim(), numPagina: 1, anexar: false })
                }
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          )}

          {cargando ? (
            <div className="px-6 py-12 text-center text-sm font-semibold text-slate-500">
              Cargando historial…
            </div>
          ) : registros.length === 0 && !error ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
              {hayBusquedaActiva ? (
                <Search className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
              ) : (
                <History className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
              )}
              <p className="text-sm font-semibold text-slate-500">
                {hayBusquedaActiva
                  ? "No se encontró nada con esa búsqueda"
                  : "Todavía no hay nada en el historial"}
              </p>
            </div>
          ) : (
            <div>
              {registros.map((item) => {
                const esHecho = item.Estado === "HECHO";
                const tieneMonto = item.Monto !== null && item.Monto !== undefined;
                const cierrePartes = [];
                if (item.FechaCierre) {
                  cierrePartes.push(formatFechaHoraMedia(item.FechaCierre));
                }
                if (item.NombreUsuarioCierre) {
                  cierrePartes.push(
                    esHecho
                      ? `Cerró ${item.NombreUsuarioCierre}`
                      : `Canceló ${item.NombreUsuarioCierre}`
                  );
                }
                const ocupadoFila = reabriendoId === item.IdAgenda;

                return (
                  <article
                    key={item.IdAgenda}
                    className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-words text-sm font-extrabold text-slate-800">
                          {item.Cliente}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            esHecho
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {esHecho ? "Hecho" : "Cancelado"}
                        </span>
                      </div>

                      <p className="break-words text-sm text-slate-700">
                        {item.Asunto}
                        {tieneMonto && (
                          <>
                            {" · "}
                            <strong className="font-extrabold text-slate-900">
                              {formatMoney(item.Monto)}
                            </strong>
                          </>
                        )}
                      </p>

                      {cierrePartes.length > 0 && (
                        <p className="break-words text-xs text-slate-500">
                          {cierrePartes.join(" · ")}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 justify-end">
                      <button
                        type="button"
                        disabled={reabriendoId !== null}
                        onClick={() => manejarReabrir(item)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>{ocupadoFila ? "Reabriendo…" : "Reabrir"}</span>
                      </button>
                    </div>
                  </article>
                );
              })}

              {hayMas && (
                <div className="p-4 text-center">
                  <button
                    type="button"
                    disabled={cargandoMas}
                    onClick={manejarVerMas}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {cargandoMas ? "Cargando…" : "Ver más"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Ventana>
  );
}
