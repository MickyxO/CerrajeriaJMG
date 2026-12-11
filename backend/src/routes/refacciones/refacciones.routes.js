const express = require("express");
const { requireAuth } = require("../../middlewares/auth");
const router = express.Router();
const RefaccionesController = require("../../controllers/refacciones/refacciones.controller");

/**
 * @swagger
 * /buscarrefacciones:
 *   get:
 *     tags:
 *       - Refacciones
 *     summary: "Búsqueda tolerante de refacciones (ignora acentos, tolera errores y coincide por cualquier palabra)"
 *     description: "Devuelve artículos activos que no son servicio, ordenados por relevancia. Con q vacío e idServicio devuelve las refacciones frecuentes del servicio."
 *     parameters:
 *       - in: query
 *         name: q
 *         required: false
 *         schema:
 *           type: string
 *       - in: query
 *         name: idServicio
 *         required: false
 *         schema:
 *           type: integer
 *         description: "Servicio al que se vincula la refacción (da bonus a sus frecuentes y kit)"
 *       - in: query
 *         name: marca
 *         required: false
 *         schema:
 *           type: string
 *         description: "Marca vehicular opcional para filtrar/priorizar artículos compatibles"
 *       - in: query
 *         name: modelo
 *         required: false
 *         schema:
 *           type: string
 *         description: "Modelo vehicular opcional para filtrar/priorizar artículos compatibles"
 *       - in: query
 *         name: anio
 *         required: false
 *         schema:
 *           type: integer
 *         description: "Año del vehículo opcional (1950..año actual+2)"
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 30
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Lista de refacciones ordenada por código de barras exacto, compatibilidad y relevancia
 *       400:
 *         description: Parámetros inválidos
 */
router.get("/buscarrefacciones", requireAuth, RefaccionesController.buscar);

/**
 * @swagger
 * /refaccionesfrecuentes/{idServicio}:
 *   get:
 *     tags:
 *       - Refacciones
 *     summary: "Refacciones frecuentes de un servicio (componentes del kit primero, luego vinculada legada y co-ocurrencia en ventas vigentes de los últimos 365 días)"
 *     parameters:
 *       - in: path
 *         name: idServicio
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 30
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Lista de refacciones (con VecesJuntos, Frecuente y Vinculada)
 *       400:
 *         description: Parámetros inválidos
 */
router.get("/refaccionesfrecuentes/:idServicio", requireAuth, RefaccionesController.getFrecuentes);

module.exports = router;
