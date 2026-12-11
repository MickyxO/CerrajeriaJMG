const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const ReportesController = require("../../controllers/reportes/reportes.controller");

const router = express.Router();

// GET /reportes/resumen-general?range=today|7d|30d|90d|365d
router.get("/reportes/resumen-general", requireAuth, ReportesController.resumenGeneral);

// GET /reportes/best-sellers?range=7d|30d|90d&limit=10
router.get("/reportes/best-sellers", requireAuth, ReportesController.bestSellers);

// GET /reportes/worst-sellers?range=7d|30d|90d&limit=10&incluyeInactivos=true
router.get("/reportes/worst-sellers", requireAuth, ReportesController.worstSellers);

// GET /reportes/item/:id?range=7d|30d|90d
router.get("/reportes/item/:id", requireAuth, ReportesController.reporteItem);

// GET /reportes/stock-estancado?minDias=30&limit=50&idCategoria=2&soloConStock=true
router.get("/reportes/stock-estancado", requireAuth, ReportesController.stockEstancado);

module.exports = router;
