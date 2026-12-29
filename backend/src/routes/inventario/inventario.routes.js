const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const router = express.Router();
const InventarioController = require("../../controllers/inventario/inventario.controller");

/**
 * @swagger
 * /getmovimientosinventario:
 *   get:
 *     tags:
 *       - Inventario
 *     summary: "Obtener movimientos de inventario (opcional: por item y rango de fechas)"
 *     parameters:
 *       - in: query
 *         name: idItem
 *         required: false
 *         schema:
 *           type: integer
 *       - in: query
 *         name: fechaInicio
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: fechaFin
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de movimientos
 */
router.get("/getmovimientosinventario", requireAuth, InventarioController.getMovimientos);

/**
 * @swagger
 * /postajustestock:
 *   post:
 *     tags:
 *       - Inventario
 *     summary: Ajustar stock absoluto de un item y registrar movimiento
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               idItem:
 *                 type: integer
 *               nuevoStockActual:
 *                 type: integer
 *               idUsuario:
 *                 type: integer
 *               comentario:
 *                 type: string
 *             required:
 *               - idItem
 *               - nuevoStockActual
 *               - idUsuario
 *     responses:
 *       200:
 *         description: Stock ajustado
 */
router.post("/postajustestock", requireAuth, InventarioController.ajustarStock);

/**
 * @swagger
 * /postdesperdicio:
 *   post:
 *     tags:
 *       - Inventario
 *     summary: Registrar material desperdiciado (llaves mordidas, errores de corte o garantías)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               idItem:
 *                 type: integer
 *               cantidad:
 *                 type: integer
 *               idUsuario:
 *                 type: integer
 *               motivo:
 *                 type: string
 *             required:
 *               - idItem
 *               - idUsuario
 *     responses:
 *       200:
 *         description: Material desperdiciado registrado exitosamente
 */
router.post("/postdesperdicio", requireAuth, InventarioController.registrarDesperdicio);
router.post("/postconsumorefaccion", requireAuth, InventarioController.registrarConsumoRefaccion);

/**
 * @swagger
 * /postentradamercancia:
 *   post:
 *     tags:
 *       - Inventario
 *     summary: Registrar entrada de mercancía de uno o varios productos
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lineas:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     idItem:
 *                       type: integer
 *                     cantidad:
 *                       type: integer
 *                     costo:
 *                       type: number
 *                   required:
 *                     - idItem
 *                     - cantidad
 *               nota:
 *                 type: string
 *               compras:
 *                 type: array
 *                 description: Identificadores de compras en estado COMPRADO que se reciben con esta entrada
 *                 items:
 *                   type: integer
 *             required:
 *               - lineas
 *     responses:
 *       200:
 *         description: Entrada de mercancía registrada
 *       400:
 *         description: Datos inválidos, producto no elegible o compra sin correspondencia en la entrada
 *       404:
 *         description: Alguna compra indicada no existe
 *       409:
 *         description: Alguna compra ya fue recibida o ya no está marcada como comprada
 */
router.post("/postentradamercancia", requireAuth, InventarioController.registrarEntrada);

module.exports = router;
