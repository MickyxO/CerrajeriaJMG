import { useEffect, useId, useRef } from "react";
import { AlertCircle, Plus, Search, X } from "lucide-react";
import BotonCamara from "../../../components/camara/BotonCamara";
import { esDispositivoTactil } from "../../../utils/dispositivo";
import { describirEtiquetaBuscador } from "../utils/compras";

export default function BuscadorCompras({
  inputRef,
  consulta,
  onChangeConsulta,
  onLimpiarConsulta,
  onRestaurarConsultaSiVacia,
  resultados,
  cantidadExtras,
  cargandoCatalogo,
  haCargadoCatalogo,
  errorCatalogo,
  onReintentarCatalogo,
  abierto,
  setAbierto,
  indiceActivo,
  setIndiceActivo,
  mapaPendientesLocales,
  onElegirArticulo,
  onElegirTexto,
  onCodigoCamara,
}) {
  const contenedorRef = useRef(null);
  const ultimoPunteroRef = useRef(null);
  const idLista = useId();

  const consultaLimpia = consulta.trim();
  const mostrarLista = Boolean(abierto && consultaLimpia.length > 0);
  const totalOpciones = resultados.length + 1; // resultados del catálogo + opción de texto libre
  const idOpcion = (idx) => `${idLista}-opcion-${idx}`;
  const idOpcionActiva =
    mostrarLista && indiceActivo >= 0 && indiceActivo < totalOpciones
      ? idOpcion(indiceActivo)
      : undefined;

  useEffect(() => {
    const alMoverPuntero = (e) => {
      ultimoPunteroRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", alMoverPuntero, { passive: true });
    return () => {
      window.removeEventListener("mousemove", alMoverPuntero);
    };
  }, []);

  useEffect(() => {
    if (!mostrarLista) return undefined;

    const alTocarFuera = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setAbierto(false);
        setIndiceActivo(-1);
      }
    };

    document.addEventListener("mousedown", alTocarFuera);
    document.addEventListener("touchstart", alTocarFuera);
    return () => {
      document.removeEventListener("mousedown", alTocarFuera);
      document.removeEventListener("touchstart", alTocarFuera);
    };
  }, [mostrarLista, setAbierto, setIndiceActivo]);

  const manejarMovimientoOpcion = (e, idx) => {
    const x = e.clientX;
    const y = e.clientY;
    const previo = ultimoPunteroRef.current;
    if (!previo) {
      ultimoPunteroRef.current = { x, y };
      return;
    }
    if (previo.x === x && previo.y === y) {
      return;
    }
    ultimoPunteroRef.current = { x, y };
    if (indiceActivo !== idx) {
      setIndiceActivo(idx);
    }
  };

  const enfocarSiNoEsTactil = () => {
    if (!esDispositivoTactil()) {
      inputRef?.current?.focus();
    }
  };

  const seleccionarArticulo = async (articulo) => {
    if (!articulo) return;
    const textoPrevio = consultaLimpia;
    onLimpiarConsulta?.();
    enfocarSiNoEsTactil();

    const res = await onElegirArticulo?.(articulo);
    if (res && !res.ok && !res.duplicado && !res.duplicadoEnCurso && textoPrevio) {
      onRestaurarConsultaSiVacia?.(textoPrevio);
    }
  };

  const seleccionarTexto = async () => {
    const textoElegido = consultaLimpia;
    if (!textoElegido) return;
    onLimpiarConsulta?.();
    enfocarSiNoEsTactil();

    const res = await onElegirTexto?.(textoElegido);
    if (res && !res.ok && !res.duplicado && !res.duplicadoEnCurso) {
      onRestaurarConsultaSiVacia?.(textoElegido);
    }
  };

  const manejarKeyDown = (e) => {
    if (e.key === "Escape") {
      if (mostrarLista) {
        e.preventDefault();
        setAbierto(false);
        setIndiceActivo(-1);
      }
      return;
    }

    if (!consultaLimpia) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!abierto) setAbierto(true);
      setIndiceActivo((prev) => (prev + 1 >= totalOpciones ? 0 : prev + 1));
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!abierto) setAbierto(true);
      setIndiceActivo((prev) => (prev <= 0 ? totalOpciones - 1 : prev - 1));
      return;
    }

    if (e.key === "Enter" && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();

      if (indiceActivo >= 0 && indiceActivo < resultados.length) {
        seleccionarArticulo(resultados[indiceActivo]);
        return;
      }
      if (indiceActivo === resultados.length) {
        seleccionarTexto();
        return;
      }

      // Sin nada marcado: elige el artículo solo si es único; si no hay ninguno anota el texto; con varios no hace nada
      if (resultados.length === 1) {
        seleccionarArticulo(resultados[0]);
      } else if (resultados.length === 0 && (!cargandoCatalogo || haCargadoCatalogo || Boolean(errorCatalogo))) {
        seleccionarTexto();
      }
    }
  };

  return (
    <div ref={contenedorRef} className="space-y-2">
      <div className="relative flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={mostrarLista}
            aria-controls={idLista}
            aria-activedescendant={idOpcionActiva}
            aria-autocomplete="list"
            aria-label="¿Qué hace falta?"
            placeholder="¿Qué hace falta?"
            value={consulta}
            onFocus={() => {
              if (consultaLimpia.length > 0) setAbierto(true);
            }}
            onChange={(e) => onChangeConsulta?.(e.target.value)}
            onKeyDown={manejarKeyDown}
            className="!h-[52px] w-full !rounded-2xl border border-slate-300 bg-white !pl-11 !pr-11 text-base font-semibold text-slate-800 placeholder-slate-400 shadow-xs focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />

          {consulta && (
            <button
              type="button"
              onClick={() => {
                onLimpiarConsulta?.();
                enfocarSiNoEsTactil();
              }}
              aria-label="Borrar búsqueda"
              title="Borrar búsqueda"
              className="absolute inset-y-0 right-1.5 my-auto inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {mostrarLista && (
            <div
              id={idLista}
              role="listbox"
              aria-label="Resultados del catálogo"
              className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-[min(420px,60vh)] overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl"
            >
              {cargandoCatalogo && !haCargadoCatalogo && (
                <div className="px-3.5 py-2.5 text-xs font-semibold text-slate-500">
                  Cargando catálogo…
                </div>
              )}

              {resultados.map((articulo, idx) => {
                const etiqueta = describirEtiquetaBuscador(articulo, mapaPendientesLocales);
                const activo = indiceActivo === idx;
                return (
                  <button
                    key={articulo.IdItem}
                    id={idOpcion(idx)}
                    type="button"
                    role="option"
                    aria-selected={activo}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={(e) => manejarMovimientoOpcion(e, idx)}
                    onClick={() => seleccionarArticulo(articulo)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      activo ? "bg-blue-50" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="min-w-0 flex-1 line-clamp-2 break-words text-sm font-bold text-slate-800">
                      {articulo.Nombre}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${etiqueta.clase}`}
                    >
                      {etiqueta.texto}
                    </span>
                  </button>
                );
              })}

              {cantidadExtras > 0 && (
                <div className="border-t border-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
                  Hay {cantidadExtras} más. Escribe otra palabra para acercarte.
                </div>
              )}

              <div className={resultados.length > 0 || cargandoCatalogo ? "border-t border-slate-100" : ""}>
                <button
                  id={idOpcion(resultados.length)}
                  type="button"
                  role="option"
                  aria-selected={indiceActivo === resultados.length}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={(e) => manejarMovimientoOpcion(e, resultados.length)}
                  onClick={seleccionarTexto}
                  className={`flex min-h-[48px] w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-bold text-blue-700 transition-colors cursor-pointer ${
                    indiceActivo === resultados.length ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words">
                    Anotar «{consultaLimpia}» como texto
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        <BotonCamara
          onCodigo={onCodigoCamara}
          continuo
          titulo="Anotar con la cámara"
          className="h-[52px] w-[52px] min-h-[52px] min-w-[52px]"
        />
      </div>

      {errorCatalogo && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>No se pudo cargar el catálogo. Puedes seguir anotando como texto.</span>
          </div>
          <button
            type="button"
            onClick={onReintentarCatalogo}
            className="min-h-[32px] rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
