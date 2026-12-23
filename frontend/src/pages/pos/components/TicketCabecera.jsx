

export default function TicketCabecera({ lines, clear }) {
  const totalArticulos = lines.reduce((acc, l) => acc + l.cantidad, 0);

  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
      <div className="flex min-w-0 items-center gap-2">
        <svg className="h-4 w-4 shrink-0 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        <h2 className="truncate text-sm font-bold text-slate-800">
          Ticket de Venta ({totalArticulos})
        </h2>
      </div>
      {lines.length > 0 && (
        <button
          type="button"
          onClick={clear}
          className="inline-flex min-h-[44px] lg:min-h-0 shrink-0 items-center px-1 text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
        >
          Vaciar Carrito
        </button>
      )}
    </div>
  );
}
