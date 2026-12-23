const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const ReportesController = require("../../controllers/reportes/reportes.controller");

const router = express.Router();

/**
 * @swagger
 * /reportes/resumen-general:
 *   get:
 *     tags:
 *       - Reportes
 *     summary: Resumen financiero del periodo (ventas, gastos operativos, ventas menos gastos y ganancia estimada opcional)
 *     parameters:
 *       - in: query
 *         name: range
 *         schema:
 *           type: string
 *           enum: [today, 7d, 30d, 90d, 365d]
 *           default: 7d
 *         description: Periodo de consulta iniciado a las 00:00 en la zona horaria del negocio (BUSINESS_TZ).
 *     responses:
 *       200:
 *         description: Resumen general con ventasMenosGastos, gananciaEstimada, metodosPago, tendenciaDiaria y vendedores.
 *       400:
 *         description: Rango inválido.
 */
router.get("/reportes/resumen-general", requireAuth, ReportesController.resumenGeneral);

/**
 * @swagger
 * /reportes/comparar-meses:
 *   get:
 *     tags:
 *       - Reportes
 *     summary: Compara ventas, tickets, devoluciones y gastos de dos meses calendario
 *     parameters:
 *       - in: query
 *         name: mesA
 *         schema:
 *           type: string
 *           example: "2026-12"
 *         description: Mes AAAA-MM. Por defecto, el mes en curso.
 *       - in: query
 *         name: mesB
 *         schema:
 *           type: string
 *           example: "2026-11"
 *         description: Mes AAAA-MM. Por defecto, el anterior a mesA.
 *       - in: query
 *         name: mismosDias
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Si uno de los meses es el actual, cuenta ambos solo hasta el dia de hoy.
 *     responses:
 *       200:
 *         description: Totales de mesA y mesB, diaCorte y lista de meses con historial.
 *       400:
 *         description: Mes invalido o futuro.
 */
router.get("/reportes/comparar-meses", requireAuth, ReportesController.compararMeses);

/**
 * @swagger
 * /reportes/best-sellers:
 *   get:
 *     tags:
 *       - Reportes
 *     summary: Productos más vendidos del periodo ordenados en SQL por dinero o por unidades
 *     parameters:
 *       - in: query
 *         name: range
 *         schema:
 *           type: string
 *           enum: [today, 7d, 30d, 90d, 365d]
 *           default: 7d
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *       - in: query
 *         name: orden
 *         schema:
 *           type: string
 *           enum: [ingresos, unidades]
 *           default: ingresos
 *         description: Criterio de orden y corte en SQL (ingresos o unidades).
 *     responses:
 *       200:
 *         description: Lista agrupada por producto (id_item).
 *       400:
 *         description: Rango u orden inválido.
 */
router.get("/reportes/best-sellers", requireAuth, ReportesController.bestSellers);

// GET /reportes/worst-sellers?range=7d|30d|90d&limit=10&incluyeInactivos=true
router.get("/reportes/worst-sellers", requireAuth, ReportesController.worstSellers);

// GET /reportes/item/:id?range=7d|30d|90d
router.get("/reportes/item/:id", requireAuth, ReportesController.reporteItem);

/**
 * @swagger
 * /reportes/stock-estancado:
 *   get:
 *     tags:
 *       - Reportes
 *     summary: Inventario activo con existencias sin rotación reciente y totales globales sin límite
 *     parameters:
 *       - in: query
 *         name: minDias
 *         schema:
 *           type: number
 *           default: 90
 *           minimum: 0
 *         description: Días mínimos sin venta (por defecto 90). Usar 0 para incluir todos. Valores negativos o no numéricos responden 400.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 500
 *         description: Límite de filas devueltas en data (no afecta resumenFinanciero).
 *       - in: query
 *         name: idCategoria
 *         schema:
 *           type: integer
 *       - in: query
 *         name: soloConStock
 *         schema:
 *           type: boolean
 *           default: true
 *     responses:
 *       200:
 *         description: Lista de productos estancados y resumenFinanciero (totalCapitalEstancado, totalUnidadesEstancadas, totalProductos, productosSinCosto).
 *       400:
 *         description: Parámetro minDias o idCategoria inválido.
 */
router.get("/reportes/stock-estancado", requireAuth, ReportesController.stockEstancado);

module.exports = router;
