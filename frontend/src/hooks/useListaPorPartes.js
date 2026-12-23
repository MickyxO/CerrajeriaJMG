import { useCallback, useEffect, useRef, useState } from "react";

const TAMANO_PARTE = 60;

/**
 * Muestra una lista larga por partes: agrega más al acercarse al final.
 * `clave` identifica los filtros: al cambiar, se vuelve a empezar desde la primera parte
 * (un cambio en los datos con los mismos filtros conserva lo ya mostrado).
 */
export function useListaPorPartes(lista, clave, tamano = TAMANO_PARTE) {
  const [avance, setAvance] = useState({ clave, limite: tamano });
  const limite = avance.clave === clave ? avance.limite : tamano;
  const hayMas = lista.length > limite;

  const mostrarMas = useCallback(() => {
    setAvance((prev) => ({ clave, limite: (prev.clave === clave ? prev.limite : tamano) + tamano }));
  }, [clave, tamano]);

  const finRef = useRef(null);
  useEffect(() => {
    const nodo = finRef.current;
    if (!nodo || !hayMas || typeof IntersectionObserver === "undefined") return undefined;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) mostrarMas();
      },
      { rootMargin: "600px 0px" }
    );
    observador.observe(nodo);
    return () => observador.disconnect();
    // `limite` vuelve a observar tras cada parte: si el final sigue a la vista, carga la siguiente
  }, [hayMas, mostrarMas, limite]);

  return { visibles: hayMas ? lista.slice(0, limite) : lista, hayMas, mostrarMas, finRef };
}
