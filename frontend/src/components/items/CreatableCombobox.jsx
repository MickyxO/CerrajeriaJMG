import { useState, useRef, useEffect, useMemo } from "react";

/**
 * Selector híbrido inteligente:
 * Permite buscar entre sugerencias existentes O escribir un valor nuevo libremente.
 */
export default function CreatableCombobox({
  value = "",
  onChange,
  options = [],
  placeholder = "Escribe o selecciona...",
  className = "",
  id,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value || "");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Sincronizar estado interno si cambia el value externo
  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtrar opciones basado en lo que escribe el usuario
  const filteredOptions = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    if (!q) return options.slice(0, 50); // Primeras 50 si no escribe nada
    return options.filter((opt) => opt.toLowerCase().includes(q)).slice(0, 50);
  }, [options, query]);

  // Saber si el texto escrito coincide exactamente con alguna opción
  const exactMatchExists = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    if (!q) return true;
    return options.some((opt) => opt.toLowerCase() === q);
  }, [options, query]);

  function handleSelect(val) {
    if (disabled) return;
    setQuery(val);
    onChange(val);
    setIsOpen(false);
  }

  function handleInputChange(e) {
    if (disabled) return;
    const nextVal = e.target.value;
    setQuery(nextVal);
    onChange(nextVal);
    if (!isOpen) setIsOpen(true);
  }

  function handleKeyDown(e) {
    if (disabled) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const trimmed = query.trim();
      if (trimmed) {
        handleSelect(trimmed);
      }
    } else if (e.key === "Escape" && isOpen) {
      e.preventDefault();
      setIsOpen(false);
    }
  }

  const dropdownAbierto = isOpen && !disabled;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={query}
          disabled={disabled}
          onChange={handleInputChange}
          onFocus={() => {
            if (!disabled) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold transition-all focus:outline-none ${
            disabled
              ? "bg-slate-100 text-slate-500 cursor-not-allowed pr-3"
              : "bg-slate-50 pr-8 text-slate-900 focus:border-blue-500 focus:bg-white"
          }`}
        />
        {!disabled && (query ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => handleSelect("")}
            className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-200/60"
            title="Limpiar"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIsOpen((prev) => !prev);
            }}
            className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        ))}
      </div>

      {/* Desplegable de Opciones */}
      {dropdownAbierto && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
          {/* Si escribió algo que no existe en las opciones, dar la opción de crear al vuelo */}
          {!exactMatchExists && query.trim().length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(query.trim());
              }}
              className="flex w-full items-center gap-2 rounded-xl bg-blue-50/70 px-2.5 py-2 text-left text-xs font-black text-blue-700 hover:bg-blue-100 cursor-pointer transition-colors"
            >
              <svg className="h-3.5 w-3.5 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span className="truncate">
                Usar <strong>"{query.trim()}"</strong> (nuevo)
              </span>
            </button>
          )}

          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(opt);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  opt.toLowerCase() === (query || "").trim().toLowerCase()
                    ? "bg-slate-100 font-black text-blue-700"
                    : "font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="truncate">{opt}</span>
                {opt.toLowerCase() === (query || "").trim().toLowerCase() && (
                  <svg className="h-3.5 w-3.5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))
          ) : (
            exactMatchExists && (
              <div className="px-2.5 py-2 text-center text-[12px] font-medium text-slate-400">
                No hay coincidencias
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

