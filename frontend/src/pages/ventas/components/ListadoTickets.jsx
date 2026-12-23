import TicketsCards from "./TicketsCards";
import TicketsTabla from "./TicketsTabla";

export default function ListadoTickets({
  ventas,
  isLoading,
  error,
  abrirTicket,
  mensajeVacio,
  mostrarBuscarTodas,
  onBuscarTodas,
}) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:hidden">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-black text-slate-900">Listado de Tickets</span>
          <span className="text-xs font-black px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
            {ventas.length}
          </span>
        </div>
        {isLoading && <span className="text-xs font-bold text-indigo-600 animate-pulse">Cargando tickets...</span>}
      </div>

      {error && (
        <div className="p-4 m-4 bg-rose-50 text-rose-700 rounded-2xl text-xs font-bold border border-rose-200">
          {error}
        </div>
      )}

      <TicketsCards
        ventas={ventas}
        isLoading={isLoading}
        abrirTicket={abrirTicket}
        mensajeVacio={mensajeVacio}
        mostrarBuscarTodas={mostrarBuscarTodas}
        onBuscarTodas={onBuscarTodas}
      />

      <TicketsTabla
        ventas={ventas}
        isLoading={isLoading}
        abrirTicket={abrirTicket}
        mensajeVacio={mensajeVacio}
        mostrarBuscarTodas={mostrarBuscarTodas}
        onBuscarTodas={onBuscarTodas}
      />
    </div>
  );
}
