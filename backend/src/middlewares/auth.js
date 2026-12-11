const SesionService = require("../services/auth/sesion.service");

// Autenticación por token de sesión (Authorization: Bearer <token>).
// El token se emite en POST /login y se guarda en la tabla `sesiones`.

function extraerToken(req) {
  const header = req.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

// El autor de cada operación es el usuario de la sesión, no el que mande el cliente.
// Se sobrescriben los campos de identidad que leen los controladores para que
// ventas, caja e inventario queden firmados por quien realmente inició sesión.
function vincularAutor(req, idUsuario) {
  if (req.method === "GET" || req.method === "HEAD") return;
  if (req.body === undefined || req.body === null) req.body = {};
  if (typeof req.body !== "object" || Array.isArray(req.body)) return;

  req.body.idUsuario = idUsuario;
  req.body.IdUsuario = idUsuario;
  if (req.body.datosVenta && typeof req.body.datosVenta === "object") {
    req.body.datosVenta.idUsuario = idUsuario;
  }
}

async function requireAuth(req, res, next) {
  const token = extraerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Sesión requerida. Inicia sesión.", code: "NO_SESSION" });
  }

  let usuario;
  try {
    usuario = await SesionService.validar(token);
  } catch (err) {
    console.error("[auth] Error verificando sesión:", err.message);
    return res.status(500).json({ error: "No se pudo verificar la sesión." });
  }

  if (!usuario) {
    return res.status(401).json({
      error: "Tu sesión expiró o fue cerrada. Inicia sesión de nuevo.",
      code: "SESSION_EXPIRED",
    });
  }

  req.user = usuario;
  req.sessionToken = token;
  vincularAutor(req, usuario.id_usuario);
  return next();
}

// Usar siempre después de requireAuth.
function requireAdmin(req, res, next) {
  if (!SesionService.esAdmin(req.user)) {
    return res.status(403).json({
      error: "Esta acción requiere un usuario administrador.",
      code: "FORBIDDEN",
    });
  }
  return next();
}

module.exports = {
  requireAuth,
  requireAdmin,
};
