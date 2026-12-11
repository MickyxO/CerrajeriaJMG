const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const MAX_BYTES = 10 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

const EXTENSIONES = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/pjpeg": ".jpg",
  "image/png": ".png",
  "image/x-png": ".png",
  "image/webp": ".webp",
};

function errorCliente(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

/**
 * Descarga una imagen desde una URL pública y la guarda en `destDir`.
 * Se guarda localmente para que la imagen siga visible aunque el local se quede sin internet.
 * @returns {Promise<string>} nombre del archivo guardado
 */
async function descargarImagen(url, destDir) {
  let parsed;
  try {
    parsed = new URL(String(url || "").trim());
  } catch {
    throw errorCliente("La URL de la imagen no es válida.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw errorCliente("La URL de la imagen debe empezar con http:// o https://.");
  }

  let resp;
  try {
    resp = await fetch(parsed, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    const motivo = e?.name === "TimeoutError" ? "tardó demasiado en responder" : "no se pudo conectar";
    throw errorCliente(`No se pudo descargar la imagen: ${motivo}. Revisa la conexión a internet o descarga la imagen y súbela como archivo.`);
  }
  if (!resp.ok) {
    throw errorCliente(`No se pudo descargar la imagen (el sitio respondió ${resp.status}).`);
  }

  const tipo = String(resp.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const ext = EXTENSIONES[tipo];
  if (!ext) {
    throw errorCliente("La URL no apunta a una imagen JPG, PNG o WEBP. Abre la imagen, cópiala con clic derecho → 'Copiar dirección de imagen' e inténtalo de nuevo.");
  }

  const declarado = Number(resp.headers.get("content-length"));
  if (Number.isFinite(declarado) && declarado > MAX_BYTES) {
    throw errorCliente("La imagen pesa más de 10 MB.");
  }

  const chunks = [];
  let total = 0;
  for await (const chunk of resp.body) {
    total += chunk.length;
    if (total > MAX_BYTES) throw errorCliente("La imagen pesa más de 10 MB.");
    chunks.push(chunk);
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await fs.promises.mkdir(destDir, { recursive: true });
  await fs.promises.writeFile(path.join(destDir, filename), Buffer.concat(chunks));
  return filename;
}

module.exports = { descargarImagen };
