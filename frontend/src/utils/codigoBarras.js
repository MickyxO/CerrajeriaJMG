/**
 * Utilidades de códigos de barras y codificador SVG puro (100% offline, sin CDN ni dependencias externas).
 * Cumple con ISO/IEC 15420 (EAN-13 / UPC-A) e ISO/IEC 15417 (CODE128 B/C).
 */

export const MODULO_MM = 0.25; // 2 puntos exactos a 203 dpi
export const STORAGE_KEY_FORMATO = "jmg.etiquetas.formato";
export const MAX_ETIQUETAS_IMPRESION = 500;

export const FORMATOS_ETIQUETA = {
  etiqueta_50x25: {
    id: "etiqueta_50x25",
    nombre: "Etiqueta 50 × 25 mm",
    descripcion: "Una etiqueta por página (50 × 25 mm)",
    anchoMm: 50,
    altoMm: 25,
    anchoImprimibleMm: 46,
  },
  rollo_58mm: {
    id: "rollo_58mm",
    nombre: "Rollo de ticket 58 mm",
    descripcion: "48 mm imprimibles continuos con línea de corte",
    anchoMm: 48,
    altoMm: null,
    anchoImprimibleMm: 44,
  },
};

export const OPCIONES_FORMATO_ETIQUETA = Object.values(FORMATOS_ETIQUETA).map((f) => ({
  value: f.id,
  label: f.nombre,
  description: f.descripcion,
}));

export function leerFormatoEtiquetaGuardado() {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY_FORMATO);
    if (guardado && FORMATOS_ETIQUETA[guardado]) {
      return guardado;
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  return "etiqueta_50x25";
}

export function normalizarTextoBusqueda(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function digitoVerificadorEan13(doceDigitos) {
  if (typeof doceDigitos !== "string" || !/^\d{12}$/.test(doceDigitos)) {
    return null;
  }
  let suma = 0;
  for (let i = 0; i < 12; i++) {
    suma += Number(doceDigitos[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (suma % 10)) % 10;
}

export function digitoVerificadorUpcA(onceDigitos) {
  if (typeof onceDigitos !== "string" || !/^\d{11}$/.test(onceDigitos)) {
    return null;
  }
  let suma = 0;
  for (let i = 0; i < 11; i++) {
    suma += Number(onceDigitos[i]) * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (suma % 10)) % 10;
}

/**
 * Decide el formato de barras para un código dado:
 * - EAN13 si son 13 dígitos con dígito verificador correcto
 * - UPC si son 12 dígitos con dígito verificador correcto
 * - CODE128 para lo demás
 */
export function detectarFormatoCodigo(codigoRaw) {
  const codigo = String(codigoRaw ?? "").trim();
  if (/^\d{13}$/.test(codigo)) {
    const esperado = digitoVerificadorEan13(codigo.slice(0, 12));
    if (Number(codigo[12]) === esperado) return "EAN13";
  }
  if (/^\d{12}$/.test(codigo)) {
    const esperado = digitoVerificadorUpcA(codigo.slice(0, 11));
    if (Number(codigo[11]) === esperado) return "UPC";
  }
  return "CODE128";
}

// --- Tablas EAN-13 / UPC-A (ISO/IEC 15420) ---
const EAN_L = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];

const EAN_R = EAN_L.map((bits) =>
  bits
    .split("")
    .map((b) => (b === "1" ? "0" : "1"))
    .join("")
);

const EAN_G = EAN_R.map((bits) => bits.split("").reverse().join(""));

const EAN13_PARIDAD = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];

function codificarEan13(codigo) {
  const primero = Number(codigo[0]);
  const paridad = EAN13_PARIDAD[primero];
  const quietLeft = 11;
  const quietRight = 9;

  const bits = [];
  const guardas = new Set();

  const pushBits = (str, esGuarda = false) => {
    for (let i = 0; i < str.length; i++) {
      const idx = bits.length;
      bits.push(str[i]);
      if (esGuarda && str[i] === "1") {
        guardas.add(idx);
      }
    }
  };

  pushBits("101", true);
  for (let i = 0; i < 6; i++) {
    const d = Number(codigo[i + 1]);
    pushBits(paridad[i] === "G" ? EAN_G[d] : EAN_L[d], false);
  }
  pushBits("01010", true);
  for (let i = 0; i < 6; i++) {
    const d = Number(codigo[i + 7]);
    pushBits(EAN_R[d], false);
  }
  pushBits("101", true);

  return { bits, guardas, quietLeft, quietRight };
}

function codificarUpcA(codigo) {
  const quietLeft = 10;
  const quietRight = 10;

  const bits = [];
  const guardas = new Set();

  const pushBits = (str, esGuarda = false) => {
    for (let i = 0; i < str.length; i++) {
      const idx = bits.length;
      bits.push(str[i]);
      if (esGuarda && str[i] === "1") {
        guardas.add(idx);
      }
    }
  };

  pushBits("101", true);
  for (let i = 0; i < 6; i++) {
    const d = Number(codigo[i]);
    pushBits(EAN_L[d], i === 0);
  }
  pushBits("01010", true);
  for (let i = 0; i < 6; i++) {
    const d = Number(codigo[i + 6]);
    pushBits(EAN_R[d], i === 5);
  }
  pushBits("101", true);

  return { bits, guardas, quietLeft, quietRight };
}

// --- Tabla CODE128 (ISO/IEC 15417) ---
const CODE128_PATRONES = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

const CODE128_CODE_C = 99;
const CODE128_CODE_B = 100;
const CODE128_START_B = 104;
const CODE128_START_C = 105;
const CODE128_STOP = 106;

function esAsciiImprimible(texto) {
  for (let i = 0; i < texto.length; i++) {
    const code = texto.charCodeAt(i);
    if (code < 32 || code > 126) return false;
  }
  return true;
}

function contarDigitosConsecutivos(texto, inicio) {
  let n = 0;
  while (inicio + n < texto.length && texto[inicio + n] >= "0" && texto[inicio + n] <= "9") {
    n++;
  }
  return n;
}

function codificarCode128(texto) {
  if (!texto || !esAsciiImprimible(texto)) {
    return null;
  }

  const valores = [];
  let modoC = contarDigitosConsecutivos(texto, 0) >= 4 || (texto.length >= 2 && /^\d+$/.test(texto) && texto.length % 2 === 0);
  valores.push(modoC ? CODE128_START_C : CODE128_START_B);

  let i = 0;
  while (i < texto.length) {
    if (modoC) {
      const digitos = contarDigitosConsecutivos(texto, i);
      if (digitos >= 2) {
        valores.push(Number(texto.slice(i, i + 2)));
        i += 2;
      } else {
        valores.push(CODE128_CODE_B);
        modoC = false;
      }
    } else {
      const digitos = contarDigitosConsecutivos(texto, i);
      const paresCompletos = digitos - (digitos % 2);
      if (paresCompletos >= 4) {
        valores.push(CODE128_CODE_C);
        modoC = true;
      } else {
        valores.push(texto.charCodeAt(i) - 32);
        i += 1;
      }
    }
  }

  let checksum = valores[0];
  for (let idx = 1; idx < valores.length; idx++) {
    checksum += valores[idx] * idx;
  }
  valores.push(checksum % 103);
  valores.push(CODE128_STOP);

  const bits = [];
  for (const val of valores) {
    const patron = CODE128_PATRONES[val];
    if (!patron) return null;
    for (let j = 0; j < patron.length; j++) {
      const esBarra = j % 2 === 0;
      const ancho = Number(patron[j]);
      for (let k = 0; k < ancho; k++) {
        bits.push(esBarra ? "1" : "0");
      }
    }
  }

  return {
    bits,
    guardas: new Set(),
    quietLeft: 10,
    quietRight: 10,
  };
}

function agruparBarras(bits, guardas, quietLeft) {
  const barras = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] !== "1") {
      i++;
      continue;
    }
    const inicio = i;
    let esGuarda = guardas.has(i);
    while (i < bits.length && bits[i] === "1") {
      if (guardas.has(i)) esGuarda = true;
      i++;
    }
    barras.push({
      x: quietLeft + inicio,
      width: i - inicio,
      esGuarda,
    });
  }
  return barras;
}

/**
 * Codifica un código de barras listo para renderizarse en SVG a tamaño físico exacto en mm.
 * Nunca lanza excepciones ante códigos malformados o largos.
 */
export function codificarCodigoBarras(codigoRaw, anchoDisponibleMm = 46, moduloMm = MODULO_MM) {
  const codigo = String(codigoRaw ?? "").trim();
  if (!codigo) {
    return {
      ok: false,
      motivo: "vacio",
      mensaje: "El producto no tiene código de barras.",
      formato: null,
      codigo: "",
    };
  }

  const formato = detectarFormatoCodigo(codigo);
  let codificado = null;

  try {
    if (formato === "EAN13") {
      codificado = codificarEan13(codigo);
    } else if (formato === "UPC") {
      codificado = codificarUpcA(codigo);
    } else {
      codificado = codificarCode128(codigo);
    }
  } catch {
    codificado = null;
  }

  if (!codificado || !Array.isArray(codificado.bits) || codificado.bits.length === 0) {
    return {
      ok: false,
      motivo: "invalido",
      mensaje: "No se puede dibujar este código de barras",
      formato,
      codigo,
    };
  }

  const totalModulos = codificado.quietLeft + codificado.bits.length + codificado.quietRight;
  const anchoMm = Number((totalModulos * moduloMm).toFixed(4));

  if (anchoMm > anchoDisponibleMm + 1e-6) {
    return {
      ok: false,
      motivo: "demasiado_largo",
      mensaje: "Código demasiado largo para esta etiqueta",
      formato,
      codigo,
      anchoMm,
      totalModulos,
    };
  }

  const barras = agruparBarras(codificado.bits, codificado.guardas, codificado.quietLeft);

  return {
    ok: true,
    motivo: null,
    mensaje: null,
    formato,
    codigo,
    totalModulos,
    anchoMm,
    barras,
  };
}
