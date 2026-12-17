import { useEffect, useRef } from "react";

/**
 * Atajos de teclado globales del POS (solo activos cuando no hay modales abiertos):
 * - F12: cobra el ticket si hay líneas, no está cobrando y el total es mayor a 0.
 * - F2: cambia a vista catálogo (en móvil) y enfoca/selecciona el buscador principal.
 */
export function useAtajosTecladoPos({
  activo = true,
  puedeCobrar = false,
  onCobrar,
  searchInputRef,
  setMobileView,
}) {
  const puedeCobrarRef = useRef(puedeCobrar);
  const onCobrarRef = useRef(onCobrar);
  const setMobileViewRef = useRef(setMobileView);

  useEffect(() => {
    puedeCobrarRef.current = puedeCobrar;
    onCobrarRef.current = onCobrar;
    setMobileViewRef.current = setMobileView;
  }, [puedeCobrar, onCobrar, setMobileView]);

  useEffect(() => {
    if (!activo) return undefined;

    const enfocarBuscador = () => {
      const input = searchInputRef?.current;
      if (!input) return;
      input.focus();
      if (typeof input.select === "function") {
        input.select();
      }
    };

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      if (e.key === "F12") {
        e.preventDefault();
        if (puedeCobrarRef.current && onCobrarRef.current) {
          onCobrarRef.current();
        }
        return;
      }

      if (e.key === "F2") {
        e.preventDefault();
        setMobileViewRef.current?.("catalogo");
        enfocarBuscador();
        if (document.activeElement !== searchInputRef?.current) {
          requestAnimationFrame(enfocarBuscador);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activo, searchInputRef]);
}
