import { useState } from "react";
import { Percent, X } from "lucide-react";
import { round2, formatMoney } from "../../../utils/formato";
import {
  validarDescuento,
  formatearEtiquetaDescuento,
} from "../utils/descuento";

const MODOS = [
  { id: "pct", etiqueta: "%", placeholder: "Porcentaje" },
  { id: "monto", etiqueta: "$", placeholder: "Monto a descontar" },
  { id: "final", etiqueta: "Precio final", placeholder: "Subtotal final" },
];

const PORCENTAJES_RAPIDOS = [5, 10, 15, 20];

export default function PanelDescuento({
  subtotalCalculado,
  descuento,
  montoDescuento,
  aplicarDescuento,
  quitarDescuento,
}) {
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useState("pct");
  const [valorTexto, setValorTexto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  const modoActual = MODOS.find((m) => m.id === modo) || MODOS[0];

  const handleAbrir = () => {
    setModo("pct");
    setValorTexto("");
    setMotivo("");
    setError("");
    setAbierto(true);
  };

  const handleCancelar = () => {
    setAbierto(false);
    setValorTexto("");
    setMotivo("");
    setError("");
  };

  const handleCambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    setValorTexto("");
    setError("");
  };

  const handleValorChange = (e) => {
    const raw = e.target.value.replace(",", ".");
    if (raw === "" || /^\d*\.?\d*$/.test(raw)) {
      setValorTexto(raw);
      if (error) setError("");
    }
  };

  const handleValorBlur = () => {
    const texto = valorTexto.trim();
    if (texto === "") {
      setValorTexto("");
      return;
    }
    const n = Number(texto);
    if (Number.isFinite(n)) {
      setValorTexto(String(round2(n)));
    }
  };

  const handleAplicar = () => {
    const resultado = validarDescuento(modo, valorTexto, subtotalCalculado);
    if (!resultado.ok) {
      setError(resultado.error);
      return;
    }
    aplicarDescuento({
      modo,
      valor: resultado.valor,
      motivo: motivo.trim().slice(0, 80),
    });
    setAbierto(false);
    setValorTexto("");
    setMotivo("");
    setError("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAplicar();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancelar();
    }
  };

  // Estado con descuento aplicado
  if (descuento) {
    const esAumento = descuento.modo === "final" && montoDescuento < 0;
    const etiqueta = formatearEtiquetaDescuento(descuento, montoDescuento);
    const montoAbs = Math.abs(round2(montoDescuento));

    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs ${
          esAumento
            ? "border-slate-200 bg-slate-100/90 text-slate-700"
            : "border-rose-200 bg-rose-50/90 text-rose-700"
        }`}
      >
        <div className="min-w-0 flex-1">
          <span className="font-bold break-words">{etiqueta}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`font-black tabular-nums ${
              esAumento ? "text-slate-700" : "text-rose-600"
            }`}
          >
            {esAumento ? "+" : "−"}
            {formatMoney(montoAbs)}
          </span>
          <button
            type="button"
            onClick={quitarDescuento}
            className="inline-flex min-h-[44px] lg:min-h-[32px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-98 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Quitar</span>
          </button>
        </div>
      </div>
    );
  }

  const mostrarPanel = abierto && subtotalCalculado > 0;

  return (
    <div className="flex flex-col gap-2">
      {/* Botón Descuento alineado a la derecha */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={mostrarPanel ? handleCancelar : handleAbrir}
          disabled={subtotalCalculado <= 0}
          className="inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:border-blue-600 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <Percent className="h-3.5 w-3.5" />
          <span>Descuento</span>
        </button>
      </div>

      {/* Panel desplegable de descuento */}
      {mostrarPanel && (
        <div className="flex flex-col gap-2 rounded-2xl border border-blue-600 bg-blue-50 p-2.5">
          {/* Selector de 3 segmentos */}
          <div
            role="tablist"
            aria-label="Tipo de descuento"
            className="grid grid-cols-3 gap-1 rounded-xl border border-blue-200 bg-white p-1"
          >
            {MODOS.map((item) => {
              const activo = modo === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activo}
                  onClick={() => handleCambiarModo(item.id)}
                  className={`min-h-[44px] lg:min-h-[34px] rounded-lg px-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    activo
                      ? "bg-blue-600 text-white shadow-2xs"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.etiqueta}
                </button>
              );
            })}
          </div>

          {/* Botones rápidos de porcentaje */}
          {modo === "pct" && (
            <div className="grid grid-cols-4 gap-1.5">
              {PORCENTAJES_RAPIDOS.map((pct) => {
                const seleccionado = valorTexto === String(pct);
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setValorTexto(String(pct));
                      if (error) setError("");
                    }}
                    className={`min-h-[44px] lg:min-h-[34px] rounded-xl border text-xs font-extrabold transition-colors cursor-pointer ${
                      seleccionado
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-blue-200 bg-white text-blue-700 hover:bg-blue-100/70"
                    }`}
                  >
                    {pct} %
                  </button>
                );
              })}
            </div>
          )}

          {/* Input numérico */}
          <div className="flex flex-col gap-1">
            <input
              type="text"
              inputMode="decimal"
              value={valorTexto}
              onChange={handleValorChange}
              onBlur={handleValorBlur}
              onKeyDown={handleKeyDown}
              placeholder={modoActual.placeholder}
              autoFocus
              className={`min-h-[44px] lg:min-h-[36px] w-full rounded-xl border bg-white px-3 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 ${
                error
                  ? "border-rose-500 focus:border-rose-600 focus:ring-rose-200"
                  : "border-blue-200 focus:border-blue-600 focus:ring-blue-200"
              }`}
            />
            {error && (
              <p className="text-xs font-semibold text-rose-600">{error}</p>
            )}
          </div>

          {/* Motivo opcional */}
          <input
            type="text"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={80}
            placeholder="Motivo (opcional)"
            className="min-h-[44px] lg:min-h-[36px] w-full rounded-xl border border-blue-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-blue-600 focus:ring-2 focus:ring-blue-200 focus:outline-none"
          />

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCancelar}
              className="min-h-[44px] lg:min-h-[36px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAplicar}
              className="min-h-[44px] lg:min-h-[36px] rounded-xl bg-blue-600 px-3 text-xs font-extrabold text-white hover:bg-blue-700 cursor-pointer"
            >
              Aplicar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
