

export default function TabsMovil({ setMobileView, mobileView, lines }) {
  const totalArticulos = lines.reduce((a, l) => a + l.cantidad, 0);

  return (
    <div className="lg:hidden flex overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Tab Catálogo */}
      <button
        type="button"
        onClick={() => setMobileView("catalogo")}
        className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 py-2.5 text-sm font-bold transition-colors ${
          mobileView === "catalogo"
            ? "bg-blue-600 text-white"
            : "text-slate-500 hover:bg-slate-50"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8 12 3 3 8l9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </svg>
        Catálogo
      </button>

      {/* Divisor */}
      <div className="w-px bg-slate-200" />

      {/* Tab Ticket */}
      <button
        type="button"
        onClick={() => setMobileView("ticket")}
        className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-2 py-2.5 text-sm font-bold transition-colors ${
          mobileView === "ticket"
            ? "bg-blue-600 text-white"
            : "text-slate-500 hover:bg-slate-50"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
          <path d="M16 8h-8" /><path d="M16 12h-8" /><path d="M14 16h-6" />
        </svg>
        Ticket
        {/* Badge con cantidad de artículos */}
        {totalArticulos > 0 && (
          <span className={`ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[12px] font-black ${
            mobileView === "ticket" ? "bg-white text-blue-600" : "bg-blue-600 text-white"
          }`}>
            {totalArticulos}
          </span>
        )}
      </button>
    </div>
  );
}
