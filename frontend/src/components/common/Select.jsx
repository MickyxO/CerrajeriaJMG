import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";

/**
 * Normaliza la comparación de valores para evitar discrepancias de tipos (ej. 12 vs "12", null vs "")
 */
function isValueEqual(a, b) {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  if (a === null || b === null) return false;
  return String(a).trim() === String(b).trim();
}

/**
 * Componente Select / Dropdown estandarizado para toda la plataforma SoftSmith POS.
 * 
 * Características:
 * - Diseño coherente con el sistema de diseño (Tailwind, bordes redondeados, tipografía exacta).
 * - Manejo robusto de tipos (números, strings, booleanos).
 * - Soporta tanto prop `options` (array de strings u objetos {value, label, icon, ...})
 *   como prop `children` (<option value="...">...</option>).
 * - Soporta búsqueda rápida cuando hay más de 7 opciones o con prop `searchable`.
 * - Cierre automático al hacer clic fuera o presionar Escape.
 * - Apertura inteligente hacia arriba si no hay espacio suficiente hacia abajo.
 * - Accesibilidad por teclado (Enter, Flechas, Escape).
 */
export default function Select({
  value,
  onChange,
  onValueChange,
  options: optionsProp,
  children,
  placeholder = "Seleccionar opción...",
  disabled = false,
  className = "",
  menuClassName = "",
  name,
  id,
  size = "md", // "sm" | "md" | "lg"
  icon: LeadingIcon,
  clearable = false,
  searchable = false,
  required = false,
  error = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const triggerRef = useRef(null);

  // 1. Extraer lista unificada de opciones desde `optionsProp` o desde `children`
  const parsedOptions = useMemo(() => {
    // Si se pasaron opciones por prop
    if (Array.isArray(optionsProp)) {
      return optionsProp.map((opt) => {
        if (opt === null || opt === undefined) {
          return { value: "", label: "" };
        }
        if (typeof opt === "object") {
          const val = opt.value !== undefined ? opt.value : (opt.id !== undefined ? opt.id : opt.IdCategoria);
          const lbl = opt.label !== undefined ? opt.label : (opt.nombre !== undefined ? opt.nombre : (opt.NombreCategoria || String(val)));
          return {
            value: val,
            label: String(lbl),
            originalValue: val,
            disabled: Boolean(opt.disabled),
            icon: opt.icon,
            description: opt.description,
          };
        }
        return {
          value: opt,
          label: String(opt),
          originalValue: opt,
          disabled: false,
        };
      });
    }

    // Si se pasaron `<option>` como children
    if (children) {
      const result = [];
      React.Children.forEach(children, (child) => {
        if (!React.isValidElement(child)) return;
        if (child.type === "option") {
          const optVal = child.props.value !== undefined ? child.props.value : child.props.children;
          result.push({
            value: optVal,
            label: String(child.props.children || optVal),
            originalValue: optVal,
            disabled: Boolean(child.props.disabled),
          });
        }
      });
      return result;
    }

    return [];
  }, [optionsProp, children]);

  // 2. Encontrar opción seleccionada actualmente
  const selectedOption = useMemo(() => {
    return parsedOptions.find((opt) => isValueEqual(opt.value, value)) || null;
  }, [parsedOptions, value]);

  // 3. Filtrar opciones si la búsqueda está habilitada o activa
  const showSearch = searchable || parsedOptions.length > 8;
  const filteredOptions = useMemo(() => {
    if (!showSearch || !searchQuery.trim()) return parsedOptions;
    const q = searchQuery.trim().toLowerCase();
    return parsedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [parsedOptions, showSearch, searchQuery]);

  // 4. Calcular dirección de apertura (arriba o abajo según espacio en ventana)
  const calculatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    // Si queda poco espacio abajo (< 230px) y arriba hay más espacio, abrir hacia arriba
    if (spaceBelow < 230 && spaceAbove > 230) {
      setOpenUpward(true);
    } else {
      setOpenUpward(false);
    }
  }, []);

  // 5. Manejar apertura/cierre
  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      calculatePosition();
      setSearchQuery("");
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  // Foco en input de búsqueda al abrir (solo en dispositivos no táctiles para evitar abrir teclado virtual)
  useEffect(() => {
    if (isOpen && showSearch) {
      const isTouch =
        typeof window !== "undefined" &&
        ("ontouchstart" in window ||
          navigator.maxTouchPoints > 0 ||
          window.matchMedia("(pointer: coarse)").matches);
      if (!isTouch) {
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 50);
      }
    }
  }, [isOpen, showSearch]);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // 6. Selección de una opción
  const handleSelectOption = (opt) => {
    if (opt.disabled) return;
    const nextVal = opt.originalValue !== undefined ? opt.originalValue : opt.value;

    // Disparar callback moderno con valor directo
    if (onValueChange) {
      onValueChange(nextVal);
    }

    // Disparar callback React onChange compatible con sintetizado de evento
    if (onChange) {
      const syntheticEvent = {
        target: {
          name,
          id,
          value: nextVal,
        },
        currentTarget: {
          name,
          id,
          value: nextVal,
        },
        value: nextVal,
        stopPropagation: () => {},
        preventDefault: () => {},
      };
      onChange(syntheticEvent, nextVal);
    }

    setIsOpen(false);
    setSearchQuery("");
    triggerRef.current?.focus();
  };

  // Limpiar selección
  const handleClear = (e) => {
    e.stopPropagation();
    if (onValueChange) onValueChange("");
    if (onChange) {
      const syntheticEvent = {
        target: { name, id, value: "" },
        currentTarget: { name, id, value: "" },
        value: "",
      };
      onChange(syntheticEvent, "");
    }
    triggerRef.current?.focus();
  };

  // Navegación por teclado
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === "Enter" || e.key === " ") {
      if (!isOpen) {
        e.preventDefault();
        handleToggle();
      } else if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        e.preventDefault();
        handleSelectOption(filteredOptions[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      // Cerrada, la tecla sigue su camino (p. ej. cierra la ventana que la contiene)
      if (!isOpen) return;
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        handleToggle();
      } else {
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        handleToggle();
      } else {
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
      }
    }
  };

  // Tamaños y paddings
  const sizeClasses = {
    sm: "px-2.5 py-1.5 text-xs min-h-[32px] rounded-xl",
    md: "px-3 py-2 text-xs font-bold min-h-[38px] rounded-xl sm:rounded-2xl",
    lg: "px-4 py-2.5 text-sm font-bold min-h-[44px] rounded-2xl",
  }[size] || "px-3 py-2 text-xs font-bold rounded-xl";

  return (
    <div
      ref={containerRef}
      className={`relative w-full text-left select-none ${className}`}
      onKeyDown={handleKeyDown}
    >
      {/* Botón Gatillo (Trigger) */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`group flex w-full items-center justify-between gap-2 border bg-white text-slate-800 transition-all cursor-pointer ${sizeClasses} ${
          error
            ? "border-rose-300 bg-rose-50/30 text-rose-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-200"
            : isOpen
            ? "border-blue-500 ring-2 ring-blue-500/20 bg-white"
            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-slate-50/40"
        } ${disabled ? "opacity-50 cursor-not-allowed bg-slate-100/80" : ""}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {LeadingIcon && (
            <LeadingIcon className="h-4 w-4 text-slate-400 shrink-0 group-hover:text-slate-600" />
          )}
          {selectedOption?.icon && (
            <span className="shrink-0 text-slate-500">{selectedOption.icon}</span>
          )}
          <span
            className={`truncate block ${
              selectedOption
                ? "text-slate-900 font-bold"
                : "text-slate-400 font-normal italic"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-1">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              className="p-0.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
              title="Limpiar selección"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-blue-600" : "group-hover:text-slate-600"
            }`}
          />
        </div>
      </button>

      {/* Menú Desplegable (Popover) */}
      {isOpen && (
        <div
          ref={menuRef}
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 z-50 w-full rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in-0 zoom-in-95 duration-100 ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${menuClassName}`}
          style={{ minWidth: "100%" }}
        >
          {/* Barra de Búsqueda Rápida */}
          {showSearch && (
            <div className="relative mb-1.5 px-1 pt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder="Filtrar opciones..."
                className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    handleKeyDown(e);
                  }
                }}
              />
            </div>
          )}

          {/* Lista de Opciones */}
          <div className="max-h-56 overflow-y-auto flex flex-col gap-0.5 pr-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, idx) => {
                const isSelected = isValueEqual(opt.value, value);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => handleSelectOption(opt)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/80 font-black text-blue-700"
                        : isHighlighted
                        ? "bg-slate-100 text-slate-900 font-bold"
                        : "text-slate-700 font-bold hover:bg-slate-50 hover:text-slate-900"
                    } ${opt.disabled ? "opacity-40 cursor-not-allowed pointer-events-none" : ""}`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <div className="min-w-0">
                        <span className="truncate block leading-tight">{opt.label}</span>
                        {opt.description && (
                          <span className="text-[11px] text-slate-400 block truncate mt-0.5">
                            {opt.description}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs font-medium text-slate-400">
                No se encontraron opciones
              </div>
            )}
          </div>
        </div>
      )}

      {/* Input oculto para formularios HTML nativos si required */}
      {required && (
        <input
          type="text"
          value={value || ""}
          required={required}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
      )}
    </div>
  );
}

