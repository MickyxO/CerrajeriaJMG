const ComprasService = require("../../services/compras/compras.service");

function responderError(res, err) {
  if (err && err.status && err.status >= 400 && err.status < 500) {
    const body = { error: err.message };
    if (err.extra && typeof err.extra === "object") {
      Object.assign(body, err.extra);
    }
    return res.status(err.status).json(body);
  }
  console.error("[Compras] Error inesperado:", err);
  return res.status(500).json({ error: "No se pudo completar la operación." });
}

class ComprasController {
  async listar(req, res) {
    try {
      const resultado = await ComprasService.listar();
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async sugerencias(req, res) {
    try {
      const resultado = await ComprasService.sugerencias();
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async crear(req, res) {
    try {
      const registro = await ComprasService.crear(req.body, req.user.id_usuario);
      return res.status(201).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async actualizar(req, res) {
    try {
      const registro = await ComprasService.actualizar(req.params.id, req.body);
      return res.status(200).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async cambiarEstado(req, res) {
    try {
      const estado = req.body ? req.body.estado : undefined;
      const registro = await ComprasService.cambiarEstado(
        req.params.id,
        estado,
        req.user.id_usuario
      );
      return res.status(200).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }
}

module.exports = new ComprasController();
