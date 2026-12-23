import { isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";

const MARGEN_VENTANA = 8;
const SEPARACION_MENU = 6;

// Mantiene una sola instancia abierta sin registrar escuchas globales en filas cerradas.
let cerrarMenuActivo = null;

const CLASES_TONO = {
  normal: {
    boton: "text-slate-700 hover:bg-slate-100 focus-visible:bg-slate-100",
    icono: "text-slate-500",
  },
  peligro: {
    boton: "text-rose-700 hover:bg-rose-50 focus-visible:bg-rose-50",
    icono: "text-rose-600",
  },
  exito: {
    boton: "text-emerald-700 hover:bg-emerald-50 focus-visible:bg-emerald-50",
    icono: "text-emerald-600",
  },
};

function renderIconoOpcion(icono, claseColor) {
  if (!icono) return null;
  if (isValidElement(icono)) {
    return (
      <span className={`shrink-0 ${claseColor}`} aria-hidden="true">
        {icono}
      </span>
    );
  }
  const IconoComponente = icono;
  return <IconoComponente className={`h-4 w-4 shrink-0 ${claseColor}`} aria-hidden="true" />;
}

/**
 * Menú contextual de acciones en portal (document.body) con posicionamiento fijo,
 * cierre global al abrir otro menú y navegación completa por teclado.
 */
export default function MenuAcciones({
  opciones = [],
  ariaLabel,
  "aria-label": ariaLabelProp,
  className = "",
}) {
  const [abierto, setAbierto] = useState(false);
  const botonRef = useRef(null);
  const menuRef = useRef(null);
  const itemsRef = useRef([]);
  const focoInicialRef = useRef(0);

  const opcionesValidas = Array.isArray(opciones) ? opciones.filter(Boolean) : [];
  const etiquetaAria = ariaLabelProp || ariaLabel || "Más acciones";

  const cerrar = useCallback((devolverFoco = false) => {
    setAbierto(false);
    if (devolverFoco) {
      botonRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const cerrarDesdeOtro = useCallback(() => {
    setAbierto(false);
  }, []);

  const abrir = useCallback(
    (indiceInicial = 0) => {
      if (cerrarMenuActivo && cerrarMenuActivo !== cerrarDesdeOtro) {
        cerrarMenuActivo();
      }
      focoInicialRef.current = indiceInicial;
      setAbierto(true);
    },
    [cerrarDesdeOtro]
  );

  // Calcula posición fija antes del pintado y mueve el foco a la opción inicial.
  useLayoutEffect(() => {
    if (!abierto) return;
    const boton = botonRef.current;
    const menu = menuRef.current;
    if (!boton || !menu) return;

    const btnRect = boton.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const anchoMenu = menuRect.width;
    const altoMenu = menuRect.height;

    // Alineado al borde derecho del botón, sin salir de la ventana.
    let left = btnRect.right - anchoMenu;
    if (left < MARGEN_VENTANA) {
      left = MARGEN_VENTANA;
    }
    if (left + anchoMenu > vw - MARGEN_VENTANA) {
      left = Math.max(MARGEN_VENTANA, vw - MARGEN_VENTANA - anchoMenu);
    }

    // Abre abajo si cabe; si no cabe abajo, abre arriba; nunca sale de la ventana.
    const espacioAbajo = vh - btnRect.bottom - SEPARACION_MENU - MARGEN_VENTANA;
    const espacioArriba = btnRect.top - SEPARACION_MENU - MARGEN_VENTANA;

    let top;
    if (altoMenu <= espacioAbajo) {
      top = btnRect.bottom + SEPARACION_MENU;
    } else if (altoMenu <= espacioArriba) {
      top = btnRect.top - SEPARACION_MENU - altoMenu;
    } else if (espacioArriba > espacioAbajo) {
      top = MARGEN_VENTANA;
    } else {
      top = Math.max(MARGEN_VENTANA, vh - MARGEN_VENTANA - altoMenu);
    }

    top = Math.max(
      MARGEN_VENTANA,
      Math.min(top, Math.max(MARGEN_VENTANA, vh - MARGEN_VENTANA - altoMenu))
    );

    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
    menu.style.maxHeight = `${Math.max(120, vh - MARGEN_VENTANA * 2)}px`;

    const botones = itemsRef.current.filter(Boolean);
    if (botones.length > 0) {
      const idx = focoInicialRef.current === -1 ? botones.length - 1 : 0;
      botones[idx]?.focus({ preventScroll: true });
    }
  }, [abierto]);

  // Escuchas globales únicamente mientras este menú está abierto.
  useEffect(() => {
    if (!abierto) return;

    cerrarMenuActivo = cerrarDesdeOtro;

    const manejarPointerFuera = (e) => {
      if (botonRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) {
        return;
      }
      cerrar(false);
    };

    const manejarTeclaGlobal = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar(true);
      } else if (e.key === "Tab") {
        cerrar(false);
      }
    };

    const manejarDesplazamiento = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      cerrar(false);
    };

    const manejarCambioTamano = () => {
      cerrar(false);
    };

    document.addEventListener("mousedown", manejarPointerFuera);
    document.addEventListener("touchstart", manejarPointerFuera);
    document.addEventListener("keydown", manejarTeclaGlobal);
    window.addEventListener("scroll", manejarDesplazamiento, true);
    window.addEventListener("resize", manejarCambioTamano);

    return () => {
      if (cerrarMenuActivo === cerrarDesdeOtro) {
        cerrarMenuActivo = null;
      }
      document.removeEventListener("mousedown", manejarPointerFuera);
      document.removeEventListener("touchstart", manejarPointerFuera);
      document.removeEventListener("keydown", manejarTeclaGlobal);
      window.removeEventListener("scroll", manejarDesplazamiento, true);
      window.removeEventListener("resize", manejarCambioTamano);
    };
  }, [abierto, cerrar, cerrarDesdeOtro]);

  if (opcionesValidas.length === 0) {
    return null;
  }

  const manejarClickBoton = () => {
    if (abierto) {
      cerrar(false);
    } else {
      abrir(0);
    }
  };

  const manejarTeclaBoton = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!abierto) abrir(0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!abierto) abrir(-1);
    }
  };

  const enfocarIndice = (indice) => {
    const botones = itemsRef.current.filter(Boolean);
    if (botones.length === 0) return;
    const destino = ((indice % botones.length) + botones.length) % botones.length;
    botones[destino]?.focus({ preventScroll: true });
  };

  const manejarTeclaMenu = (e) => {
    const botones = itemsRef.current.filter(Boolean);
    const indiceActual = botones.indexOf(document.activeElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      enfocarIndice(indiceActual === -1 ? 0 : indiceActual + 1);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      enfocarIndice(indiceActual === -1 ? botones.length - 1 : indiceActual - 1);
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      enfocarIndice(0);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      enfocarIndice(botones.length - 1);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cerrar(true);
      return;
    }
    if (e.key === "Tab") {
      // Devuelve brevemente al botón antes de cerrar para que Tab siga el orden natural.
      botonRef.current?.focus({ preventScroll: true });
      cerrar(false);
    }
  };

  const elegirOpcion = (opcion) => {
    cerrar(false);
    opcion.onClick?.();
  };

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        onClick={manejarClickBoton}
        onKeyDown={manejarTeclaBoton}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={etiquetaAria}
        title={etiquetaAria}
        className={`inline-flex h-8 w-8 min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-xl border text-xs font-bold shadow-2xs active:scale-95 cursor-pointer ${
          abierto
            ? "border-blue-300 bg-blue-50 text-blue-700"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
        } ${className}`}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {abierto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={etiquetaAria}
            onKeyDown={manejarTeclaMenu}
            className="fixed z-50 min-w-[180px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl focus:outline-none"
          >
            <div className="flex flex-col gap-0.5">
              {opcionesValidas.map((opcion, idx) => {
                const tono = CLASES_TONO[opcion.tono] || CLASES_TONO.normal;
                return (
                  <button
                    key={opcion.etiqueta}
                    ref={(el) => {
                      itemsRef.current[idx] = el;
                    }}
                    type="button"
                    role="menuitem"
                    onClick={() => elegirOpcion(opcion)}
                    className={`flex w-full min-h-[34px] items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer focus:outline-none ${tono.boton}`}
                  >
                    {renderIconoOpcion(opcion.icono, tono.icono)}
                    <span>{opcion.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
