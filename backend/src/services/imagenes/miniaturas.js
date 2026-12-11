const fs = require("fs");
const path = require("path");

const LADO_MINIATURA = 320;
const LADO_MAXIMO_PRINCIPAL = 1400;
const SUFIJO_MINIATURA = ".thumb.webp";
const EXT_IMAGEN = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// Carga perezosa y tolerante de sharp: si el binario no está disponible
// (p. ej. empaquetado), se avisa una sola vez y la app sigue sin miniaturas.
let sharpCache;
let avisoMostrado = false;

function cargarSharp() {
  if (sharpCache !== undefined) return sharpCache;
  try {
    sharpCache = require("sharp");
  } catch (e) {
    sharpCache = null;
    if (!avisoMostrado) {
      avisoMostrado = true;
      console.warn("[miniaturas] sharp no está disponible; se continúa sin miniaturas:", e?.message);
    }
  }
  return sharpCache;
}

/** Solo para pruebas: reinicia la carga perezosa de sharp. */
function _reiniciarCargaSharp() {
  sharpCache = undefined;
  avisoMostrado = false;
}

function esMiniatura(nombreArchivo) {
  return String(nombreArchivo || "").toLowerCase().endsWith(SUFIJO_MINIATURA);
}

/** Ruta absoluta de la miniatura de un archivo: `<nombre>.thumb.webp` en la misma carpeta. */
function rutaMiniatura(rutaAbsoluta) {
  const { dir, name } = path.parse(rutaAbsoluta);
  return path.join(dir, `${name}${SUFIJO_MINIATURA}`);
}

/**
 * Genera la miniatura WEBP (~320 px, sin agrandar) y limita la principal a ~1400 px.
 * Nunca lanza: devuelve { miniatura, principalReducida }.
 */
async function procesarImagen(rutaAbsoluta) {
  const resultado = { miniatura: false, principalReducida: false };
  const sharp = cargarSharp();
  if (!sharp) return resultado;

  try {
    const ext = path.extname(rutaAbsoluta).toLowerCase();
    if (!EXT_IMAGEN.has(ext)) return resultado;

    // Leer a Buffer evita bloqueos de archivo en Windows al renombrar sobre la misma ruta.
    const entrada = await fs.promises.readFile(rutaAbsoluta);
    const meta = await sharp(entrada).metadata();
    const ancho = meta.width || 0;
    const alto = meta.height || 0;

    // Principal: solo se re-guarda si excede el límite.
    if (Math.max(ancho, alto) > LADO_MAXIMO_PRINCIPAL) {
      const temporal = `${rutaAbsoluta}.tmp`;
      let pipeline = sharp(entrada)
        .rotate()
        .resize({ width: LADO_MAXIMO_PRINCIPAL, height: LADO_MAXIMO_PRINCIPAL, fit: "inside", withoutEnlargement: true });
      if (ext === ".png") pipeline = pipeline.png();
      else if (ext === ".webp") pipeline = pipeline.webp({ quality: 85 });
      else pipeline = pipeline.jpeg({ quality: 85 });
      await pipeline.toFile(temporal);
      await fs.promises.rename(temporal, rutaAbsoluta);
      resultado.principalReducida = true;
    }

    await sharp(entrada)
      .rotate()
      .resize({ width: LADO_MINIATURA, height: LADO_MINIATURA, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(rutaMiniatura(rutaAbsoluta));
    resultado.miniatura = true;
  } catch (e) {
    console.warn("[miniaturas] No se pudo procesar la imagen:", rutaAbsoluta, e?.message);
    try {
      await fs.promises.unlink(`${rutaAbsoluta}.tmp`);
    } catch {
      /* no existe */
    }
  }
  return resultado;
}

/** Borra la miniatura asociada a una imagen (si existe). Nunca lanza. */
async function eliminarMiniatura(rutaAbsoluta) {
  if (!rutaAbsoluta) return false;
  try {
    await fs.promises.unlink(rutaMiniatura(rutaAbsoluta));
    return true;
  } catch (e) {
    if (e && e.code !== "ENOENT" && e.code !== "ENOTDIR") {
      console.warn("[miniaturas] No se pudo borrar la miniatura:", e.message);
    }
    return false;
  }
}

/**
 * Recorre las carpetas y genera las miniaturas que falten. Idempotente.
 * @returns {Promise<{revisadas:number, generadas:number, existentes:number, fallidas:number, sharpDisponible:boolean}>}
 */
async function regenerarFaltantes(carpetas) {
  const stats = { revisadas: 0, generadas: 0, existentes: 0, fallidas: 0, sharpDisponible: !!cargarSharp() };
  if (!stats.sharpDisponible) return stats;

  for (const carpeta of carpetas) {
    let archivos = [];
    try {
      archivos = await fs.promises.readdir(carpeta);
    } catch {
      continue;
    }
    for (const nombre of archivos) {
      if (esMiniatura(nombre) || nombre.endsWith(".tmp")) continue;
      if (!EXT_IMAGEN.has(path.extname(nombre).toLowerCase())) continue;
      const abs = path.join(carpeta, nombre);
      stats.revisadas += 1;
      if (fs.existsSync(rutaMiniatura(abs))) {
        stats.existentes += 1;
        continue;
      }
      const r = await procesarImagen(abs);
      if (r.miniatura) stats.generadas += 1;
      else stats.fallidas += 1;
    }
  }
  return stats;
}

module.exports = {
  procesarImagen,
  eliminarMiniatura,
  regenerarFaltantes,
  rutaMiniatura,
  esMiniatura,
  _reiniciarCargaSharp,
  SUFIJO_MINIATURA,
};
