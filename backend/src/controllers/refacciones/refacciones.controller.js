const RefaccionesService = require("../../services/refacciones/refacciones.service");

function responderError(res, err) {
  const status = err.status || 500;
  return res.status(status).json({ error: err.message });
}

class RefaccionesController {
  async buscar(req, res) {
    try {
      const { q, idServicio, limit, marca, modelo, anio } = req.query;
      const resultado = await RefaccionesService.buscar({ q, idServicio, limit, marca, modelo, anio });
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }

  async getFrecuentes(req, res) {
    try {
      const resultado = await RefaccionesService.getFrecuentes({
        idServicio: req.params.idServicio,
        limit: req.query.limit,
      });
      return res.status(200).json(resultado);
    } catch (err) {
      return responderError(res, err);
    }
  }
}

module.exports = new RefaccionesController();
