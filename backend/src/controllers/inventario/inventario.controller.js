const InventarioService = require("../../services/inventario/inventario.service");

class InventarioController {
  async getMovimientos(req, res) {
    try {
      const { idItem, fechaInicio, fechaFin, limit } = req.query;
      const movimientos = await InventarioService.getMovimientos({
        idItem,
        fechaInicio,
        fechaFin,
        limit,
      });
      return res.status(200).json(movimientos);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async ajustarStock(req, res) {
    try {
      const result = await InventarioService.ajustarStock(req.body);
      return res.status(200).json({ message: "Stock ajustado", result });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async registrarDesperdicio(req, res) {
    try {
      const result = await InventarioService.registrarDesperdicio(req.body);
      return res.status(200).json({ message: "Material desperdiciado registrado", result });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async registrarConsumoRefaccion(req, res) {
    try {
      const result = await InventarioService.registrarConsumoRefaccion(req.body);
      return res.status(200).json({ message: "Consumo de refacción registrado exitosamente", result });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async registrarEntrada(req, res) {
    try {
      const result = await InventarioService.registrarEntrada(req.body);
      return res.status(200).json({ message: "Entrada de mercancía registrada", result });
    } catch (err) {
      if (err && err.status && err.status >= 400 && err.status < 600) {
        return res.status(err.status).json({ error: err.message });
      }
      if (err && err.code) {
        console.error("[Inventario] Error de BD en registrarEntrada:", err);
        return res.status(500).json({ error: "No se pudo completar la operación." });
      }
      return res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new InventarioController();
