import { ArrowDown, ArrowUp, CalendarRange, Loader2, Minus } from "lucide-react";
import Select from "../common/Select";
import { formatMoney } from "../../utils/formato";
import { CONCEPTOS_COMPARACION, calcularDiferencia, nombreMes, textoPeriodoComparado } from "../../utils/reportes";

function mostrarValor(concepto, valor) {
  const n = Number(valor) || 0;
  return concepto.dinero ? formatMoney(n) : n.toLocaleString("es-MX");
}

function Diferencia({ concepto, a, b }) {
  const { diferencia, porcentaje } = calcularDiferencia(a, b);
  if (diferencia === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-500">
        <Minus className="h-4 w-4" aria-hidden="true" /> Igual
      </span>
    );
  }
  const subio = diferencia > 0;
  const Flecha = subio ? ArrowUp : ArrowDown;
  return (
    <span
      className={`inline-flex flex-wrap items-center gap-x-1.5 text-sm font-black ${
        subio === concepto.masEsMejor ? "text-emerald-700" : "text-rose-600"
      }`}
    >
      <Flecha className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">
        {mostrarValor(concepto, Math.abs(diferencia))} {subio ? "más" : "menos"}
      </span>
      {porcentaje !== null && <span className="font-bold">({Math.abs(porcentaje).toFixed(1)} %)</span>}
    </span>
  );
}

export default function CompararMeses({ comparacion }) {
  const { datos, loading, error, mesA, setMesA, mesB, setMesB, mismosDias, setMismosDias } = comparacion;
  const opciones = (datos?.meses || []).map((m) => ({ value: m, label: nombreMes(m) }));

  return (
    <section className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <CalendarRange className="h-5 w-5 text-blue-600 shrink-0" aria-hidden="true" />
          <h3 className="text-base font-black text-slate-900 tracking-tight">Comparar meses</h3>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-label="Cargando" />}
        </div>
        {datos && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 lg:w-[460px]">
            <Select value={mesA || datos.mesA.mes} onChange={(e) => setMesA(e.target.value)} options={opciones} size="lg" />
            <span className="text-sm font-bold text-slate-500">contra</span>
            <Select value={mesB || datos.mesB.mes} onChange={(e) => setMesB(e.target.value)} options={opciones} size="lg" />
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm font-semibold">{error}</div>
      )}

      {datos && !error && (
        <>
          {datos.incluyeMesActual && (
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-bold text-slate-700">
              <input
                type="checkbox"
                checked={mismosDias}
                onChange={(e) => setMismosDias(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-blue-600"
              />
              Contar los mismos días en los dos meses
            </label>
          )}
          <p className="text-sm font-medium text-slate-500">
            {textoPeriodoComparado(datos)}
            {datos.incluyeMesActual && !datos.diaCorte ? ". El mes en curso todavía no termina." : ""}
          </p>

          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="hidden bg-slate-100/75 text-slate-600 md:table-header-group">
                <tr>
                  <th className="px-4 py-3 font-black">Concepto</th>
                  <th className="px-4 py-3 text-right font-black">{nombreMes(datos.mesA.mes)}</th>
                  <th className="px-4 py-3 text-right font-black">{nombreMes(datos.mesB.mes)}</th>
                  <th className="px-4 py-3 font-black">Diferencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CONCEPTOS_COMPARACION.map((c) => (
                  <tr key={c.clave} className="grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-3 md:table-row md:p-0">
                    <td className="col-span-2 font-extrabold text-slate-800 md:px-4 md:py-3">{c.nombre}</td>
                    <td className="font-black text-slate-900 md:px-4 md:py-3 md:text-right">
                      <span className="block text-xs font-medium text-slate-500 md:hidden">{nombreMes(datos.mesA.mes)}</span>
                      {mostrarValor(c, datos.mesA[c.clave])}
                    </td>
                    <td className="font-bold text-slate-600 md:px-4 md:py-3 md:text-right">
                      <span className="block text-xs font-medium text-slate-500 md:hidden">{nombreMes(datos.mesB.mes)}</span>
                      {mostrarValor(c, datos.mesB[c.clave])}
                    </td>
                    <td className="col-span-2 md:px-4 md:py-3">
                      <Diferencia concepto={c} a={datos.mesA[c.clave]} b={datos.mesB[c.clave]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
