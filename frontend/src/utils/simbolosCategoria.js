import {
  Battery,
  BriefcaseBusiness,
  CarFront,
  Circle,
  CircleDot,
  Cog,
  Cpu,
  DoorClosed,
  DoorOpen,
  Drill,
  FingerprintPattern,
  Hammer,
  House,
  Key,
  KeyRound,
  KeySquare,
  Keyboard,
  Lock,
  LockOpen,
  Motorbike,
  Nfc,
  Package,
  Plus,
  RectangleHorizontal,
  Shield,
  ShieldCheck,
  Tag,
  Truck,
  Vault,
  Wifi,
  Wrench,
} from "lucide-react";
import IconoControl from "../components/common/IconoControl";

export const SIMBOLOS = [
  { clave: "llave", nombre: "Llave", Icono: Key },
  { clave: "llave-redonda", nombre: "Llave redonda", Icono: KeyRound },
  { clave: "llave-cuadrada", nombre: "Llave cuadrada", Icono: KeySquare },
  { clave: "control", nombre: "Control", Icono: IconoControl },
  { clave: "chip", nombre: "Chip", Icono: Cpu },
  { clave: "llave-chip", nombre: "Llave con chip", Icono: Nfc },
  { clave: "presencia", nombre: "Presencia", Icono: Wifi },
  { clave: "auto", nombre: "Auto", Icono: CarFront },
  { clave: "moto", nombre: "Moto", Icono: Motorbike },
  { clave: "camion", nombre: "Camión", Icono: Truck },
  { clave: "bateria", nombre: "Batería", Icono: Battery },
  { clave: "candado", nombre: "Candado", Icono: Lock },
  { clave: "candado-abierto", nombre: "Candado abierto", Icono: LockOpen },
  { clave: "chapa", nombre: "Chapa", Icono: DoorClosed },
  { clave: "puerta", nombre: "Puerta", Icono: DoorOpen },
  { clave: "casa", nombre: "Casa", Icono: House },
  { clave: "caja-fuerte", nombre: "Caja fuerte", Icono: Vault },
  { clave: "huella", nombre: "Huella", Icono: FingerprintPattern },
  { clave: "teclado", nombre: "Teclado", Icono: Keyboard },
  { clave: "cruz", nombre: "Cruz o tetra", Icono: Plus },
  { clave: "rectangulo", nombre: "Rectangular", Icono: RectangleHorizontal },
  { clave: "argolla", nombre: "Argolla", Icono: CircleDot },
  { clave: "goma", nombre: "Goma", Icono: Circle },
  { clave: "llavero", nombre: "Llavero", Icono: Tag },
  { clave: "funda", nombre: "Funda", Icono: Shield },
  { clave: "funda-suave", nombre: "Funda suave", Icono: ShieldCheck },
  { clave: "refaccion", nombre: "Refacción", Icono: Cog },
  { clave: "herramienta", nombre: "Herramienta", Icono: Wrench },
  { clave: "martillo", nombre: "Martillo", Icono: Hammer },
  { clave: "taladro", nombre: "Taladro", Icono: Drill },
  { clave: "trabajo", nombre: "Trabajo", Icono: BriefcaseBusiness },
  { clave: "paquete", nombre: "Paquete", Icono: Package },
];

export const COLORES = [
  { clave: "azul", nombre: "Azul", fondo: "bg-blue-50", texto: "text-blue-700", muestra: "bg-blue-500" },
  { clave: "indigo", nombre: "Índigo", fondo: "bg-indigo-50", texto: "text-indigo-700", muestra: "bg-indigo-500" },
  { clave: "morado", nombre: "Morado", fondo: "bg-purple-50", texto: "text-purple-700", muestra: "bg-purple-500" },
  { clave: "rosa", nombre: "Rosa", fondo: "bg-pink-50", texto: "text-pink-700", muestra: "bg-pink-500" },
  { clave: "naranja", nombre: "Naranja", fondo: "bg-orange-50", texto: "text-orange-700", muestra: "bg-orange-500" },
  { clave: "ambar", nombre: "Ámbar", fondo: "bg-amber-50", texto: "text-amber-700", muestra: "bg-amber-500" },
  { clave: "verde", nombre: "Verde", fondo: "bg-emerald-50", texto: "text-emerald-700", muestra: "bg-emerald-500" },
  { clave: "gris", nombre: "Gris", fondo: "bg-slate-100", texto: "text-slate-700", muestra: "bg-slate-500" },
];

const SIMBOLOS_POR_CLAVE = new Map(SIMBOLOS.map((item) => [item.clave, item]));
const COLORES_POR_CLAVE = new Map(COLORES.map((item) => [item.clave, item]));
const SIMBOLO_RESPALDO = SIMBOLOS_POR_CLAVE.get("paquete") || SIMBOLOS[0];
const COLOR_RESPALDO = COLORES_POR_CLAVE.get("gris") || COLORES[0];

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Reglas ordenadas: la primera que coincide gana.
// Fundas y llaveros van antes de cualquier regla de «llave» para no confundirse con ella.
const REGLAS_NOMBRE = [
  { prueba: (n) => /\bfundas?\b/.test(n) && /\bsuaves?\b/.test(n), resultado: { icono: "funda-suave", color: "rosa" } },
  { prueba: (n) => /\bfundas?\b/.test(n), resultado: { icono: "funda", color: "indigo" } },
  { prueba: (n) => /\bllaveros?\b/.test(n), resultado: { icono: "llavero", color: "rosa" } },
  { prueba: (n) => /\bmotos?\b|\bmotocicletas?\b/.test(n), resultado: { icono: "moto", color: "naranja" } },
  { prueba: (n) => /\bcamion(?:es)?\b|\btrailers?\b/.test(n), resultado: { icono: "camion", color: "azul" } },
  { prueba: (n) => /\bllaves?\b/.test(n) && /\bchips?\b/.test(n), resultado: { icono: "llave-chip", color: "indigo" } },
  { prueba: (n) => /\bchips?\b|\btransponders?\b/.test(n), resultado: { icono: "chip", color: "morado" } },
  {
    prueba: (n) => (/\bcontrol(?:es)?\b|\bmandos?\b|\bremotos?\b/.test(n)) && /\bindependientes?\b/.test(n),
    resultado: { icono: "control", color: "morado" },
  },
  { prueba: (n) => /\bcontrol(?:es)?\b|\bmandos?\b|\bremotos?\b/.test(n), resultado: { icono: "control", color: "azul" } },
  { prueba: (n) => /\bpresencias?\b|\bsmart\b|\bproximidad\b/.test(n), resultado: { icono: "presencia", color: "azul" } },
  { prueba: (n) => /\bhuecas?\b/.test(n), resultado: { icono: "llave-redonda", color: "azul" } },
  { prueba: (n) => /\bbaterias?\b|\bpilas?\b/.test(n), resultado: { icono: "bateria", color: "verde" } },
  { prueba: (n) => /\bcarcasas?\b/.test(n), resultado: { icono: "llave-cuadrada", color: "gris" } },
  { prueba: (n) => /\brefaccion(?:es)?\b/.test(n), resultado: { icono: "refaccion", color: "gris" } },
  { prueba: (n) => /\bgomas?\b/.test(n), resultado: { icono: "goma", color: "gris" } },
  { prueba: (n) => /\bargollas?\b|\banillos?\b/.test(n), resultado: { icono: "argolla", color: "ambar" } },
  { prueba: (n) => /\bcandados?\b/.test(n), resultado: { icono: "candado", color: "ambar" } },
  { prueba: (n) => /\bcajas?\s+fuertes?\b/.test(n), resultado: { icono: "caja-fuerte", color: "gris" } },
  { prueba: (n) => /\bhuellas?\b|\bbiometric[oa]s?\b/.test(n), resultado: { icono: "huella", color: "indigo" } },
  { prueba: (n) => /\bteclados?\b/.test(n), resultado: { icono: "teclado", color: "indigo" } },
  { prueba: (n) => /\bchapas?\b|\bcerraduras?\b/.test(n), resultado: { icono: "chapa", color: "naranja" } },
  { prueba: (n) => /\bpuertas?\b/.test(n), resultado: { icono: "puerta", color: "naranja" } },
  { prueba: (n) => /\bcasas?\b|\bhogar\b/.test(n), resultado: { icono: "casa", color: "verde" } },
  { prueba: (n) => /\btetras?\b|\bcruz\b|\bcruces\b/.test(n), resultado: { icono: "cruz", color: "verde" } },
  { prueba: (n) => /\bpuntos?\b/.test(n) && /\bcortas?\b/.test(n), resultado: { icono: "llave-cuadrada", color: "rosa" } },
  { prueba: (n) => /\bpuntos?\b/.test(n), resultado: { icono: "llave-cuadrada", color: "morado" } },
  { prueba: (n) => /\brectangular(?:es)?\b|\btr5\b/.test(n), resultado: { icono: "rectangulo", color: "ambar" } },
  { prueba: (n) => /\blargas?\b/.test(n), resultado: { icono: "llave", color: "azul" } },
  { prueba: (n) => /\bsencillas?\b/.test(n), resultado: { icono: "llave", color: "ambar" } },
  { prueba: (n) => /\blibres?\b/.test(n), resultado: { icono: "llave", color: "verde" } },
  { prueba: (n) => /\btrabajos?\b/.test(n), resultado: { icono: "trabajo", color: "azul" } },
  { prueba: (n) => /\btaladros?\b/.test(n), resultado: { icono: "taladro", color: "naranja" } },
  { prueba: (n) => /\bherramientas?\b/.test(n), resultado: { icono: "herramienta", color: "gris" } },
  { prueba: (n) => /\bservicios?\b/.test(n), resultado: { icono: "herramienta", color: "morado" } },
  { prueba: (n) => /\bautos?\b|\bcarros?\b|\bvehiculos?\b/.test(n), resultado: { icono: "auto", color: "azul" } },
  { prueba: (n) => /\bllaves?\b/.test(n), resultado: { icono: "llave", color: "ambar" } },
];

export function sugerirSimbolo(nombre, clasificacion) {
  const n = normalizar(nombre);
  if (n) {
    for (const regla of REGLAS_NOMBRE) {
      if (regla.prueba(n)) {
        return { ...regla.resultado };
      }
    }
  }

  const c = normalizar(clasificacion);
  if (c.includes("automotriz")) return { icono: "auto", color: "azul" };
  if (c.includes("residencial")) return { icono: "casa", color: "verde" };
  if (c.includes("accesorio")) return { icono: "paquete", color: "ambar" };
  if (c.includes("servicio")) return { icono: "herramienta", color: "morado" };
  return { icono: "paquete", color: "gris" };
}

export function simboloDeCategoria(categoria) {
  const nombre = categoria?.NombreCategoria ?? categoria?.nombre ?? "";
  const clasificacion = categoria?.Clasificacion ?? categoria?.clasificacion ?? "";
  const iconoElegido = categoria?.Icono ?? categoria?.icono ?? null;
  const colorElegido = categoria?.ColorIcono ?? categoria?.colorIcono ?? categoria?.color_icono ?? null;

  const sugerido = sugerirSimbolo(nombre, clasificacion);
  const simbolo =
    (iconoElegido && SIMBOLOS_POR_CLAVE.get(iconoElegido)) ||
    SIMBOLOS_POR_CLAVE.get(sugerido.icono) ||
    SIMBOLO_RESPALDO;
  const color =
    (colorElegido && COLORES_POR_CLAVE.get(colorElegido)) ||
    COLORES_POR_CLAVE.get(sugerido.color) ||
    COLOR_RESPALDO;

  return { simbolo, color };
}

/**
 * Fuente única para decidir qué se muestra en la vista previa de una categoría
 * (foto nueva, foto actual, símbolo elegido o símbolo sugerido) y su etiqueta.
 */
export function estadoIdentificacionCategoria({
  ImagenUrl = null,
  EliminarImagen = false,
  ArchivoImagen = null,
  Icono = null,
  ColorIcono = null,
} = {}) {
  const tieneFotoNueva = Boolean(ArchivoImagen);
  const tieneFotoActual = Boolean(ImagenUrl) && !EliminarImagen;
  const muestraFoto = tieneFotoNueva || tieneFotoActual;
  const tieneSimboloElegido = Boolean(Icono) || Boolean(ColorIcono);

  if (muestraFoto) {
    return {
      modo: "foto",
      muestraFoto: true,
      tieneFotoNueva,
      tieneFotoActual,
      tieneSimboloElegido,
      etiqueta: "Se muestra la foto",
    };
  }
  if (tieneSimboloElegido) {
    return {
      modo: "elegido",
      muestraFoto: false,
      tieneFotoNueva: false,
      tieneFotoActual: false,
      tieneSimboloElegido: true,
      etiqueta: "Símbolo elegido",
    };
  }
  return {
    modo: "sugerido",
    muestraFoto: false,
    tieneFotoNueva: false,
    tieneFotoActual: false,
    tieneSimboloElegido: false,
    etiqueta: "Símbolo sugerido por el nombre",
  };
}
