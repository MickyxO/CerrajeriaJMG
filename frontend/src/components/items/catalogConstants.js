/**
 * Constantes y Catálogos de Dominio de Cerrajería
 * Cerrajería JMG - SoftSmith POS
 */

export const MARCAS_AUTOMOTRICES = [
  "Volkswagen",
  "Chevrolet",
  "Nissan",
  "Ford",
  "Honda",
  "Toyota",
  "Kia",
  "Hyundai",
  "Mazda",
  "Suzuki",
  "Renault",
  "Jeep",
  "Dodge",
  "Chrysler",
  "RAM",
  "Seat",
  "Audi",
  "BMW",
  "Mercedes-Benz",
  "Mitsubishi",
  "Peugeot",
  "Fiat",
  "Subaru",
  "GMC",
  "Buick",
  "Cadillac",
  "Lincoln",
  "Acura",
  "Infiniti",
  "Volvo",
  "Mini",
  "MG",
  "BYD",
  "Omoda",
  "Changan",
  "JAC",
  "Geely",
  "Italika",
  "Yamaha",
  "Bajaj",
  "Kymco",
];

export const MODELOS_COMUNES = {
  Honda: ["City", "Civic", "CR-V", "Accord", "HR-V", "Fit", "BR-V", "Pilot", "Odyssey", "Insight"],
  Volkswagen: ["Jetta Clásico", "Jetta A4", "Jetta A6", "Jetta A7", "Bora", "Golf", "Vento", "Gol", "Polo", "Taos", "Tiguan", "Beetle", "Passat", "Saveiro", "Amarok", "Crafter"],
  Chevrolet: ["Aveo", "Spark", "Sonic", "Cruze", "Cavalier", "Trax", "Silverado", "Cheyenne", "Tahoe", "Suburban", "Onix", "Tracker", "S10", "Colorado", "Equinox", "Camaro", "Tornado"],
  Nissan: ["Versa", "Sentra", "Tsuru", "March", "NP300", "Tiida", "Altima", "Kicks", "X-Trail", "Frontier", "Maxima", "Rogue", "Urvan", "Pathfinder"],
  Ford: ["Fiesta", "Focus", "Figo", "EcoSport", "Escape", "Ranger", "Lobo", "F-150", "Explorer", "Edge", "Mustang", "Fusion", "Transit", "Expedition"],
  Toyota: ["Corolla", "Yaris", "RAV4", "Hilux", "Tacoma", "Camry", "Avanza", "Sienna", "Highlander", "Tundra", "Prius"],
  Kia: ["Rio", "Forte", "Sportage", "Seltos", "Soul", "Optima", "Sorento", "K3", "Sedona"],
  Hyundai: ["Grand i10", "Elantra", "Creta", "Tucson", "Accent", "Santa Fe", "Sonata", "Venue"],
  Mazda: ["Mazda 2", "Mazda 3", "Mazda 6", "CX-3", "CX-30", "CX-5", "CX-9", "CX-50", "MX-5"],
  Suzuki: ["Swift", "Vitara", "Ignis", "S-Cross", "Ciaz", "Ertiga", "Jimny"],
  Renault: ["Duster", "Kwid", "Logan", "Sandero", "Stepway", "Clio", "Kangoo", "Captur", "Koleos", "Oroch"],
  Jeep: ["Wrangler", "Grand Cherokee", "Cherokee", "Compass", "Renegade", "Patriot", "Liberty"],
  Dodge: ["Attitude", "Journey", "Charger", "Challenger", "Durango", "Neon", "Dart", "Ram 700"],
};

export const SUBTIPOS_AUTOMOTRICES = [
  "Carcasa Abatible",
  "Carcasa Presencia (Smart Key)",
  "Carcasa Llave Control",
  "Carcasa Tarjeta",
  "Llave con Chip (Transponder)",
  "Llave Hueca",
  "Llave Control Completa",
  "Llave de Presencia Completa",
  "Control Independiente",
  "Chip Transponder",
  "Batería / Pila",
  "Switch / Cilindro",
];

export const CONFIGURACIONES_BOTONES = [
  "2 Botones",
  "3 Botones",
  "3 BTN + Pánico",
  "4 Botones",
  "4 BTN + Pánico",
  "5 Botones",
  "6 Botones",
  "1 Botón",
  "Sin Botones",
];

export const FORJAS_ESPARDINES_COMUNES = [
  "HON66",
  "HU66",
  "B102",
  "HU100",
  "NSN14",
  "FO38",
  "HU101",
  "TOY43",
  "TOY48",
  "HYN14R",
  "KIA7",
  "VA2",
  "HU83",
  "SIP22",
  "MIT8",
  "MIT11",
  "MAZ24",
  "DAT15",
  "DAT21",
];

export const CHIPS_TRANSPONDERS = [
  "ID46 (PCF7936)",
  "ID48 (Megamos)",
  "ID4D (60, 63, 67, 70)",
  "ID8A (H Toyota)",
  "ID47 (Hitag 3)",
  "ID49 (Hitag Pro)",
  "PCF7935",
  "T5 (Copia Fijo)",
  "Super Chip (XT27)",
];

export const FRECUENCIAS_COMUNES = [
  "315 MHz",
  "433 MHz",
  "434 MHz",
  "868 MHz",
  "902 MHz",
];

export const FORJAS_RESIDENCIALES_RAPIDAS = [
  { ref: "E4B", label: "CASA E4B (Alba/Phillips)", tipo: "CASA" },
  { ref: "TR5", label: "CASA TR5 (Tover Rectangular)", tipo: "CASA" },
  { ref: "YA22D", label: "CASA YA22D (Yale)", tipo: "CASA" },
  { ref: "S6", label: "CASA S6 Corta (Schlage)", tipo: "CASA" },
  { ref: "TE 81", label: "CASA TE 81 (Tesa)", tipo: "CASA" },
  { ref: "CS01", label: "CASA CS01 (Cisa)", tipo: "CASA" },
  { ref: "CMX 10D", label: "CASA CMX 10D", tipo: "CASA" },
  { ref: "F15", label: "CANDADO F15 (Fanal)", tipo: "CANDADO" },
  { ref: "TOV 8D", label: "PUNTOS TOV 8D (Tover)", tipo: "PUNTOS" },
  { ref: "DEXTER", label: "PUNTOS DEXTER", tipo: "PUNTOS" },
  { ref: "LOC3D", label: "CANDADO LOC3D", tipo: "CANDADO" },
  { ref: "Tetra Alba", label: "TETRA Alba/JMA", tipo: "TETRA" },
];

