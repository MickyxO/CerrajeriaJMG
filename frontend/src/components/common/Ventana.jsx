import { useCallback, useEffect, useRef } from "react";
import { useConfirmModal } from "../../hooks/useConfirmModal";

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Ventanas abiertas en orden: solo la última responde a Escape y retiene el foco.
const pila = [];

function actualizarBloqueoDeFondo() {
  document.documentElement.classList.toggle("ventana-abierta", pila.length > 0);
}

/**
 * Base común de las ventanas (sustituye al <div className="fixed inset-0 ...">):
 * - Escape cierra solo la de arriba; el foco entra a la ventana, no se sale con Tab y regresa al cerrar.
 * - Cualquier botón interno con `data-cerrar-ventana` cierra por el mismo camino que Escape.
 * - Con `avisarCambios`, si ya se escribió algo pide confirmar antes de cerrar.
 *   `hayCambios`: señal opcional para cambios que no pasan por `onInput`/`onChange` (p. ej. botones que modifican el formulario).
 *   `claveCambios`: al cambiar de valor se olvida lo escrito (p. ej. tras «guardar y registrar otro»).
 * - `ocupado` impide cerrar mientras se guarda.
 * - El margen con el borde y el alto máximo los pone la base (.ventana-centrada en index.css). Si el
 *   contenido tiene su propia zona desplazable, lleva `max-h-full`; si no, se desplaza toda la ventana.
 * - `pantallaCompleta` ocupa todo y solo respeta las orillas del teléfono.
 * - `cerrarAlFondo` cierra al tocar fuera del contenido.
 * Para enfocar algo en particular al abrir: `autoFocus` o `data-foco-inicial`.
 */
export default function Ventana({
  onCerrar,
  avisarCambios = false,
  hayCambios = false,
  claveCambios,
  ocupado = false,
  cerrarAlFondo = false,
  pantallaCompleta = false,
  etiqueta,
  className = "",
  children,
}) {
  const ref = useRef(null);
  const hayCambiosRef = useRef(false);
  const preguntandoRef = useRef(false);
  const { confirm, modal: confirmModal } = useConfirmModal();

  const intentarCerrar = useCallback(async () => {
    if (ocupado || preguntandoRef.current) return;
    if (avisarCambios && (hayCambiosRef.current || hayCambios)) {
      preguntandoRef.current = true;
      const cerrar = await confirm({
        title: "¿Cerrar sin guardar?",
        message: "Lo que escribiste en esta ventana se perderá.",
        confirmText: "Cerrar sin guardar",
        cancelText: "Seguir aquí",
        tone: "danger",
        enfocarCancelar: true,
      });
      preguntandoRef.current = false;
      if (!cerrar) {
        ref.current?.focus({ preventScroll: true });
        return;
      }
    }
    onCerrar?.();
  }, [avisarCambios, confirm, hayCambios, ocupado, onCerrar]);

  const intentarCerrarRef = useRef(intentarCerrar);
  useEffect(() => {
    intentarCerrarRef.current = intentarCerrar;
  }, [intentarCerrar]);

  useEffect(() => {
    hayCambiosRef.current = false;
  }, [claveCambios]);

  useEffect(() => {
    const nodo = ref.current;
    const focoPrevio = document.activeElement;
    pila.push(nodo);
    actualizarBloqueoDeFondo();

    if (!nodo.contains(document.activeElement)) {
      const destino = nodo.querySelector("[data-foco-inicial]") || nodo;
      destino.focus({ preventScroll: true });
    }

    const alPresionar = (e) => {
      if (pila[pila.length - 1] !== nodo) return;
      // El ConfirmModal maneja sus propias teclas
      if (document.querySelector(".confirmModal")) return;

      if (e.key === "Escape") {
        // Un menú o lista abierta dentro de la ventana ya usó esta tecla
        if (e.defaultPrevented) return;
        e.preventDefault();
        intentarCerrarRef.current();
        return;
      }

      if (e.key === "Tab") {
        const lista = [...nodo.querySelectorAll(ENFOCABLES)].filter((el) => el.offsetParent !== null);
        if (lista.length === 0) {
          e.preventDefault();
          return;
        }
        const primero = lista[0];
        const ultimo = lista[lista.length - 1];
        const actual = document.activeElement;
        const fuera = !nodo.contains(actual) || actual === nodo;
        if (e.shiftKey && (fuera || actual === primero)) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && (actual === ultimo || !nodo.contains(actual))) {
          e.preventDefault();
          primero.focus();
        }
      }
    };
    window.addEventListener("keydown", alPresionar);

    return () => {
      window.removeEventListener("keydown", alPresionar);
      pila.splice(pila.indexOf(nodo), 1);
      actualizarBloqueoDeFondo();
      const activo = document.activeElement;
      const focoPerdido = !activo || activo === document.body || nodo.contains(activo);
      if (focoPerdido && focoPrevio instanceof HTMLElement && focoPrevio.isConnected) {
        focoPrevio.focus({ preventScroll: true });
      }
    };
  }, []);

  // Los eventos de React suben también desde ventanas anidadas: solo cuentan los de esta.
  const esDeEstaVentana = (e) => e.target.closest?.("[data-ventana]") === ref.current;

  const marcarCambios = (e) => {
    if (esDeEstaVentana(e)) hayCambiosRef.current = true;
  };

  const alHacerClic = (e) => {
    if (!esDeEstaVentana(e)) return;
    if (e.target.closest("[data-cerrar-ventana]") || (cerrarAlFondo && e.target === ref.current)) {
      intentarCerrar();
    }
  };

  return (
    <>
      <div
        ref={ref}
        data-ventana=""
        role="dialog"
        aria-modal="true"
        aria-label={etiqueta}
        tabIndex={-1}
        className={`${pantallaCompleta ? "ventana-completa" : "ventana-centrada"} ${className} focus:outline-none`}
        onClick={alHacerClic}
        onInput={marcarCambios}
        onChange={marcarCambios}
      >
        {children}
      </div>
      {confirmModal}
    </>
  );
}
