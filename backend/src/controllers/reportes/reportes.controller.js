const ReportesService = require("../../services/reportes/reportes.service");

class ReportesController {
  async resumenGeneral(req, res) {
    try {
      const { range } = req.query || {};
      const result = await ReportesService.getResumenGeneral({ range });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  async compararMeses(req, res) {
    try {
      const { mesA, mesB, mismosDias } = req.query || {};
      const result = await ReportesService.compararMeses({ mesA, mesB, mismosDias: mismosDias !== "false" });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(err.status || 500).json({ success: false, error: err.message });
    }
  }

  async bestSellers(req, res) {
    try {
      const { range, limit, orden } = req.query || {};
      const result = await ReportesService.getBestSellers({ range, limit, orden });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  async worstSellers(req, res) {
    try {
      const { range, limit, incluyeInactivos } = req.query || {};
      const result = await ReportesService.getWorstSellers({ range, limit, incluyeInactivos });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  async reporteItem(req, res) {
    try {
      const { id } = req.params;
      const { range } = req.query || {};
      const result = await ReportesService.getReporteItem(id, { range });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  async stockEstancado(req, res) {
    try {
      const { minDias, limit, idCategoria, soloConStock } = req.query || {};
      const result = await ReportesService.getStockEstancado({
        minDias,
        limit,
        idCategoria,
        soloConStock,
      });
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
}

module.exports = new ReportesController();
