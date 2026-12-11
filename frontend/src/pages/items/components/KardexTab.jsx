import { formatFechaHoraCorta } from "../../../utils/formato";

export default function KardexTab({ movimientos, movsLoading, loadMovimientos }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black text-slate-800">Auditoría de Movimientos de Inventario</h2>
          <p className="text-xs text-slate-500 font-medium">
            Registro cronológico de entradas, salidas, ventas y ajustes manuales.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMovimientos}
          disabled={movsLoading}
          className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
        >
          <svg className={`h-3.5 w-3.5 text-slate-600 ${movsLoading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 21h5v-5" />
          </svg>
          <span>{movsLoading ? "Actualizando..." : "Actualizar"}</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3 pl-6 pr-3">Fecha</th>
                <th className="px-3 py-3">Producto</th>
                <th className="px-3 py-3">Tipo Movimiento</th>
                <th className="px-3 py-3">Cantidad</th>
                <th className="px-3 py-3">Usuario</th>
                <th className="py-3 pl-3 pr-6">Motivo / Comentario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {movimientos.map((m) => {
                const qty = Number(m.cantidad ?? 0);
                const isPositive = qty > 0;
                return (
                  <tr key={m.id_movimiento} className="hover:bg-slate-50/60">
                    <td className="py-3 pl-6 pr-3 text-slate-500 whitespace-nowrap">
                      {formatFechaHoraCorta(m.fecha)}
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-900">
                      {m.nombre_item || `Item #${m.id_item}`}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-black ${
                          m.tipo_movimiento === "VENTA"
                            ? "bg-blue-100 text-blue-900"
                            : m.tipo_movimiento === "AJUSTE"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {m.tipo_movimiento}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-black">
                      <span className={isPositive ? "text-emerald-700" : "text-rose-700"}>
                        {isPositive ? `+${qty}` : qty}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500">{m.usuario || "Sistema"}</td>
                    <td className="py-3 pl-3 pr-6 text-slate-600 font-normal">
                      {m.comentario || "-"}
                    </td>
                  </tr>
                );
              })}

              {movimientos.length === 0 && !movsLoading && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs font-semibold text-slate-400">
                    No hay movimientos de inventario registrados recientemente.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
