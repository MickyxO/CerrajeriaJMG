
export default function ItemsTabs({ activeTab, setActiveTab, categorias }) {
  return (
    <div className="flex items-center gap-1 sm:gap-2 border-b border-slate-200 overflow-x-auto no-scrollbar">
      <button
        type="button"
        onClick={() => setActiveTab("ITEMS")}
        className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
          activeTab === "ITEMS"
            ? "border-blue-600 text-blue-600"
            : "border-transparent text-slate-500 hover:text-slate-800"
        }`}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8 12 3 3 8l9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </svg>
        <span className="hidden sm:inline">Productos & Stock</span>
        <span className="sm:hidden">Productos</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("CATEGORIAS")}
        className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
          activeTab === "CATEGORIAS"
            ? "border-blue-600 text-blue-600"
            : "border-transparent text-slate-500 hover:text-slate-800"
        }`}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
        <span>Categorías ({categorias.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("KARDEX")}
        className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
          activeTab === "KARDEX"
            ? "border-blue-600 text-blue-600"
            : "border-transparent text-slate-500 hover:text-slate-800"
        }`}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" />
        </svg>
        <span className="hidden sm:inline">Historial de Movimientos (Kardex)</span>
        <span className="sm:hidden">Kardex</span>
      </button>
    </div>
  );
}
