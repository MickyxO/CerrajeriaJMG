const AgendaService = require("../../services/agenda/agenda.service");

function responderError(res, err) {
  if (err && err.status && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error("[Agenda] Error inesperado:", err);
  return res.status(500).json({ error: "No se pudo completar la operación." });
}

class AgendaController {
  async listar(req, res) {
    try {
      const resultado = await AgendaService.listarActivos();
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async historial(req, res) {
    try {
      const { buscar, pagina } = req.query;
      const resultado = await AgendaService.listarHistorial({ buscar, pagina });
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async citasAtendidas(req, res) {
    try {
      const { desde, hasta } = req.query;
      const resultado = await AgendaService.listarCitasAtendidas({ desde, hasta });
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async crear(req, res) {
    try {
      const registro = await AgendaService.crear(req.body, req.user.id_usuario);
      return res.status(201).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async actualizar(req, res) {
    try {
      const registro = await AgendaService.actualizar(req.params.id, req.body);
      return res.status(200).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async cerrar(req, res) {
    try {
      const estado = req.body ? req.body.estado : undefined;
      const registro = await AgendaService.cerrar(req.params.id, estado, req.user.id_usuario);
      return res.status(200).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async reabrir(req, res) {
    try {
      const registro = await AgendaService.reabrir(req.params.id);
      return res.status(200).json(registro);
    } catch (err) {
      return responderError(res, err);
    }
  }
}

module.exports = new AgendaController();
