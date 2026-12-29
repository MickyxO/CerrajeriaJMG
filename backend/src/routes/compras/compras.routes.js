const express = require("express");
const { requireAuth } = require("../../middlewares/auth");
const ComprasController = require("../../controllers/compras/compras.controller");

const router = express.Router();

/**
 * @swagger
 * /getcompras:
 *   get:
 *     tags:
 *       - Compras
 *     summary: "Obtiene la lista de compras pendientes y compradas"
 *     responses:
 *       200:
 *         description: Lista de compras ordenadas (pendientes primero, luego compradas)
 *       401:
 *         description: Sesión requerida
 */
router.get("/getcompras", requireAuth, ComprasController.listar);

/**
 * @swagger
 * /getsugerenciascompras:
 *   get:
 *     tags:
 *       - Compras
 *     summary: "Obtiene sugerencias de piezas con existencias bajas ordenadas por ventas de los últimos 90 días"
 *     responses:
 *       200:
 *         description: Lista de sugerencias con existencias bajas
 *       401:
 *         description: Sesión requerida
 */
router.get("/getsugerenciascompras", requireAuth, ComprasController.sugerencias);

/**
 * @swagger
 * /postcompra:
 *   post:
 *     tags:
 *       - Compras
 *     summary: "Anota una pieza del catálogo o un texto libre en la lista de compras"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               idItem:
 *                 type: integer
 *                 nullable: true
 *               descripcion:
 *                 type: string
 *                 nullable: true
 *               cantidad:
 *                 type: integer
 *                 default: 1
 *               nota:
 *                 type: string
 *                 nullable: true
 *               cliente:
 *                 type: string
 *                 nullable: true
 *               telefono:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Registro de compra creado
 *       400:
 *         description: Datos inválidos o artículo de tipo servicio
 *       401:
 *         description: Sesión requerida
 *       404:
 *         description: Artículo no encontrado o inactivo
 *       409:
 *         description: La pieza ya está anotada en la lista
 */
router.post("/postcompra", requireAuth, ComprasController.crear);

/**
 * @swagger
 * /putcompra/{id}:
 *   put:
 *     tags:
 *       - Compras
 *     summary: "Edita parcialmente un registro pendiente de la lista de compras"
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               descripcion:
 *                 type: string
 *               cantidad:
 *                 type: integer
 *               nota:
 *                 type: string
 *                 nullable: true
 *               cliente:
 *                 type: string
 *                 nullable: true
 *               telefono:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Registro actualizado
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: Sesión requerida
 *       404:
 *         description: Registro no encontrado
 *       409:
 *         description: El registro ya no está pendiente o la pieza ya está anotada
 */
router.put("/putcompra/:id", requireAuth, ComprasController.actualizar);

/**
 * @swagger
 * /estadocompra/{id}:
 *   post:
 *     tags:
 *       - Compras
 *     summary: "Cambia el estado de un registro de compra (PENDIENTE, COMPRADO, RECIBIDO o CANCELADO)"
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [estado]
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [PENDIENTE, COMPRADO, RECIBIDO, CANCELADO]
 *     responses:
 *       200:
 *         description: Estado actualizado (incluye avisos si el estado es RECIBIDO)
 *       400:
 *         description: Estado o identificador inválido
 *       401:
 *         description: Sesión requerida
 *       404:
 *         description: Registro no encontrado
 *       409:
 *         description: Transición no permitida desde el estado actual, artículo activo en catálogo o pieza duplicada
 */
router.post("/estadocompra/:id", requireAuth, ComprasController.cambiarEstado);

module.exports = router;
