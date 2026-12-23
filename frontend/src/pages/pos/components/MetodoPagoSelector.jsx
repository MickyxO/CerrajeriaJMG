

export default function MetodoPagoSelector({ setMetodoPago, metodoPago }) {
  return (
    <div
      role="group"
      aria-label="Método de pago"
      className="grid grid-cols-4 gap-1.5"
    >
      {[
        {
          id: "Efectivo",
          label: "Efectivo",
          icon: (
            <svg className="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 lg:max-xl:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
          ),
        },
        {
          id: "Tarjeta",
          label: "Tarjeta",
          icon: (
            <svg className="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 lg:max-xl:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="14" x="2" y="5" rx="2" />
              <line x1="2" x2="22" y1="10" y2="10" />
            </svg>
          ),
        },
        {
          id: "Transferencia",
          label: "Transf.",
          icon: (
            <svg className="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 lg:max-xl:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
              <path d="M12 18h.01" />
            </svg>
          ),
        },
        {
          id: "Otro",
          label: "Otro",
          icon: (
            <svg className="h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 lg:max-xl:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="8" r="6" />
              <path d="M18.09 10.37A6 6 0 1 1 10.34 18" />
              <path d="M7 6h1v4" />
              <path d="m16.71 13.88.7.71-2.82 2.82" />
            </svg>
          ),
        },
      ].map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={metodoPago === m.id}
          onClick={() => setMetodoPago(m.id)}
          className={`flex min-h-[44px] lg:min-h-0 lg:h-10 min-w-0 items-center justify-center gap-1 xl:gap-1.5 rounded-xl border px-1 xl:px-2 text-[12px] xl:text-xs font-bold transition-all active:scale-95 cursor-pointer ${
            metodoPago === m.id
              ? "border-blue-600 bg-blue-600 text-white shadow-xs"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {m.icon}
          <span className="truncate">{m.label}</span>
        </button>
      ))}
    </div>
  );
}
