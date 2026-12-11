const multer = require("multer");

const MAX_MB = 10;

/**
 * 404 en JSON para peticiones a la API que no coinciden con ninguna ruta.
 * Las peticiones GET de navegación ya las atiende el fallback del SPA antes de llegar aquí.
 */
function notFoundHandler(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}` });
}

/**
 * Manejador global de errores: siempre responde JSON (nunca la página HTML de Express),
 * para que el frontend pueda mostrar un mensaje legible.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof multer.MulterError) {
    const mensajes = {
      LIMIT_FILE_SIZE: `La imagen pesa más de ${MAX_MB} MB. Usa una foto más ligera.`,
      LIMIT_UNEXPECTED_FILE: "Campo de archivo inesperado. El archivo debe enviarse como 'imagen'.",
      LIMIT_FILE_COUNT: "Solo se permite una imagen a la vez.",
    };
    return res.status(400).json({ error: mensajes[err.code] || `Error al subir el archivo: ${err.message}`, code: err.code });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la petición no es JSON válido." });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "La petición es demasiado grande." });
  }

  const status = Number(err?.status || err?.statusCode) || 500;
  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.path}:`, err);
  }
  return res.status(status).json({
    error: status >= 500 ? "Error interno del servidor." : err.message,
    ...(err?.code ? { code: err.code } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
