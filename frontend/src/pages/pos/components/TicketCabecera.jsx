

export default function TicketCabecera({ lines, clear }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2">
        <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        <h2 className="text-base font-bold text-slate-800">
          Ticket de Venta ({lines.reduce((acc, l) => acc + l.cantidad, 0)})
        </h2>
      </div>
      {lines.length > 0 && (
        <button
          type="button"
          onClick={clear}
          className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
        >
          Vaciar Carrito
        </button>
      )}
    </div>
  );
}
