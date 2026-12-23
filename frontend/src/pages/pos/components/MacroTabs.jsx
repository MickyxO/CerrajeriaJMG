

export default function MacroTabs({ handleMacroTabChange, macroTab }) {
  return (
    <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Macro Categorías">
      <button
        type="button"
        onClick={() => handleMacroTabChange("RESIDENCIAL")}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3.5 text-xs font-bold uppercase tracking-wider lg:max-xl:flex-col lg:max-xl:gap-0.5 lg:max-xl:px-1 lg:max-xl:py-1.5 lg:max-xl:text-[11px] lg:max-xl:tracking-normal transition-all active:scale-95 cursor-pointer ${
          macroTab === "RESIDENCIAL"
            ? "border-amber-400 bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        <span>Residencial</span>
      </button>

      <button
        type="button"
        onClick={() => handleMacroTabChange("AUTOMOTRIZ")}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3.5 text-xs font-bold uppercase tracking-wider lg:max-xl:flex-col lg:max-xl:gap-0.5 lg:max-xl:px-1 lg:max-xl:py-1.5 lg:max-xl:text-[11px] lg:max-xl:tracking-normal transition-all active:scale-95 cursor-pointer ${
          macroTab === "AUTOMOTRIZ"
            ? "border-blue-500 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C2.1 10.7 2 11.3 2 12v4c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
          <path d="M5 17H3v-4h18v4h-2" />
        </svg>
        <span>Automotriz</span>
      </button>

      <button
        type="button"
        onClick={() => handleMacroTabChange("ACCESORIOS")}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3.5 text-xs font-bold uppercase tracking-wider lg:max-xl:flex-col lg:max-xl:gap-0.5 lg:max-xl:px-1 lg:max-xl:py-1.5 lg:max-xl:text-[11px] lg:max-xl:tracking-normal transition-all active:scale-95 cursor-pointer ${
          macroTab === "ACCESORIOS"
            ? "border-teal-400 bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="7.5" cy="15.5" r="5.5" />
          <path d="m21 2-9.6 9.6" />
          <path d="m15.5 7.5 3 3L22 7l-3-3" />
        </svg>
        <span>Accesorios</span>
      </button>

      <button
        type="button"
        onClick={() => handleMacroTabChange("SERVICIOS")}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3.5 text-xs font-bold uppercase tracking-wider lg:max-xl:flex-col lg:max-xl:gap-0.5 lg:max-xl:px-1 lg:max-xl:py-1.5 lg:max-xl:text-[11px] lg:max-xl:tracking-normal transition-all active:scale-95 cursor-pointer ${
          macroTab === "SERVICIOS"
            ? "border-purple-400 bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/20"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
        <span>Servicios</span>
      </button>
    </nav>
  );
}
