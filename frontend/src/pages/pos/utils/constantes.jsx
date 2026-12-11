// Subcategorías residenciales rápidas con SVGs vectoriales y soporte para sub-menú dinámico por AlertaStock
export const RESIDENCIAL_FAST_KEYS = [
  {
    id: "LLAVE_SENCILLA",
    nombre: "Llave Sencilla",
    precio: 25.0,
    badge: "$25",
    hasSubmenu: true,
    categoriaIds: [2],
    categoriaMatch: ["sencilla"],
    genericItemId: 675,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7.5" cy="15.5" r="5.5" />
        <path d="m21 2-9.6 9.6" />
        <path d="m15.5 7.5 3 3L22 7l-3-3" />
      </svg>
    ),
  },
  {
    id: "LLAVE_LARGA",
    nombre: "Llave Larga",
    precio: 30.0,
    badge: "$30",
    hasSubmenu: true,
    categoriaIds: [51],
    categoriaMatch: ["larga", "largas"],
    genericItemId: 676,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="16" r="4" />
        <path d="m22 4-12 12" />
        <path d="m15 7 2 2" />
        <path d="m18 10 2 2" />
        <path d="m20 6 2 2" />
      </svg>
    ),
  },
  {
    id: "LLAVE_TETRA",
    nombre: "Llave Tetra",
    precio: 50.0,
    badge: "$50",
    hasSubmenu: true,
    categoriaIds: [49],
    categoriaMatch: ["tetra"],
    genericItemId: 677,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M7 12h10" />
        <path d="M12 7v10" />
      </svg>
    ),
  },
  {
    id: "LLAVE_PUNTOS",
    nombre: "Llave de Puntos",
    precio: 95.0,
    badge: "$95",
    hasSubmenu: true,
    categoriaIds: [50],
    categoriaMatch: ["puntos"],
    genericItemId: 678,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m21 2-9.6 9.6" />
        <circle cx="7.5" cy="15.5" r="5.5" />
        <circle cx="15.5" cy="6.5" r="1" fill="currentColor" />
        <circle cx="17.5" cy="4.5" r="1" fill="currentColor" />
        <circle cx="19.5" cy="2.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "PUNTOS_CORTA",
    nombre: "Puntos Corta",
    precio: 80.0,
    badge: "$80",
    hasSubmenu: false,
    categoriaIds: [52],
    categoriaMatch: ["puntos corta"],
    genericItemId: 679,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m19 5-8 8" />
        <circle cx="7" cy="17" r="4" />
        <circle cx="13" cy="9" r="1" fill="currentColor" />
        <circle cx="16" cy="6" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "RECTANGULAR_TR5",
    nombre: "Rectangular TR5",
    precio: 80.0,
    badge: "$80",
    hasSubmenu: false,
    categoriaIds: [48],
    categoriaMatch: ["rectangular", "tr5"],
    genericItemId: 680,
    icon: (
      <svg className="h-6 w-6 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="10" width="8" height="10" rx="1" />
        <path d="M11 15h10v-3h-4v-2h-3v2h-3" />
      </svg>
    ),
  },
];

// Presets de gastos rápidos de caja chica con iconos vectoriales
export const QUICK_EXPENSE_PRESETS = [
  {
    concepto: "Garrafón de agua",
    monto: 35,
    icon: (
      <svg className="h-3.5 w-3.5 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    ),
  },
  {
    concepto: "Comida / Desayuno",
    monto: 80,
    icon: (
      <svg className="h-3.5 w-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
        <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
        <line x1="6" y1="1" x2="6" y2="4" />
        <line x1="10" y1="1" x2="10" y2="4" />
        <line x1="14" y1="1" x2="14" y2="4" />
      </svg>
    ),
  },
  {
    concepto: "Insumos taller",
    monto: 150,
    icon: (
      <svg className="h-3.5 w-3.5 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 8 12 3 3 8l9 5 9-5Z" />
        <path d="M3 8v8l9 5 9-5V8" />
        <path d="M12 13v8" />
      </svg>
    ),
  },
  {
    concepto: "Material cerrajería",
    monto: 200,
    icon: (
      <svg className="h-3.5 w-3.5 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
];
