const express = require("express");
const { requireAuth } = require("../../middlewares/auth");
const AgendaController = require("../../controllers/agenda/agenda.controller");

const router = express.Router();

/**
 * @swagger
 * /getagenda:
 *   get:
 *     tags:
 *       - Agenda
 *     summary: "Obtiene los registros abiertos y las citas atendidas del día de hoy"
 *     responses:
 *       200:
 *         description: Fecha local actual del negocio y lista de registros de la agenda
 *       401:
 *         description: Sesión requerida
 */
router.get("/getagenda", requireAuth, AgendaController.listar);

/**
 * @swagger
 * /getagendahistorial:
 *   get:
 *     tags:
 *       - Agenda
 *     summary: "Historial paginado de registros cerrados (hechos o cancelados)"
 *     parameters:
 *       - in: query
 *         name: buscar
 *         required: false
 *         schema:
 *           type: string
 *         description: "Filtra por cliente, asunto o teléfono"
 *       - in: query
 *         name: pagina
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       200:
 *         description: Página de registros cerrados e indicador hayMas
 *       400:
 *         description: Parámetros inválidos
 *       401:
 *         description: Sesión requerida
 */
router.get("/getagendahistorial", requireAuth, AgendaController.historial);

/**
 * @swagger
 * /getcitasatendidas:
 *   get:
 *     tags:
 *       - Agenda
 *     summary: "Obtiene las citas atendidas (HECHO) dentro de un rango de fechas locales"
 *     parameters:
 *       - in: query
 *         name: desde
 *         required: true
 *         schema:
 *           type: string
 *           example: "2026-12-01"
 *         description: "Fecha inicial local (AAAA-MM-DD), incluida"
 *       - in: query
 *         name: hasta
 *         required: true
 *         schema:
 *           type: string
 *           example: "2026-12-31"
 *         description: "Fecha final local (AAAA-MM-DD), incluida (rango máximo de 62 días)"
 *     responses:
 *       200:
 *         description: Lista de citas atendidas en el rango
 *       400:
 *         description: Fechas faltantes, inválidas o rango mayor a 62 días
 *       401:
 *         description: Sesión requerida
 */
router.get("/getcitasatendidas", requireAuth, AgendaController.citasAtendidas);

/**
 * @swagger
 * /postagenda:
 *   post:
 *     tags:
 *       - Agenda
 *     summary: "Crea una cita, cotización o pendiente en la agenda"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tipo, fecha, hora, cliente, asunto]
 *             properties:
 *               tipo:
 *                 type: string
 *                 enum: [CITA, COTIZACION, PENDIENTE]
 *               fecha:
 *                 type: string
 *                 example: "2026-12-29"
 *               hora:
 *                 type: string
 *                 example: "16:40"
 *               cliente:
 *                 type: string
 *               telefono:
 *                 type: string
 *               asunto:
 *                 type: string
 *               monto:
 *                 type: number
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Registro creado
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: Sesión requerida
 */
router.post("/postagenda", requireAuth, AgendaController.crear);

/**
 * @swagger
 * /putagenda/{id}:
 *   put:
 *     tags:
 *       - Agenda
 *     summary: "Edita parcialmente un registro abierto de la agenda"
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
 *               fecha:
 *                 type: string
 *               hora:
 *                 type: string
 *               cliente:
 *                 type: string
 *               telefono:
 *                 type: string
 *                 nullable: true
 *               asunto:
 *                 type: string
 *               monto:
 *                 type: number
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
 *         description: El registro ya estaba cerrado
 */
router.put("/putagenda/:id", requireAuth, AgendaController.actualizar);

/**
 * @swagger
 * /cerraragenda/{id}:
 *   post:
 *     tags:
 *       - Agenda
 *     summary: "Marca un registro abierto como HECHO o CANCELADO"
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
 *                 enum: [HECHO, CANCELADO]
 *     responses:
 *       200:
 *         description: Registro cerrado
 *       400:
 *         description: Estado inválido o cotización sin monto
 *       401:
 *         description: Sesión requerida
 *       404:
 *         description: Registro no encontrado
 *       409:
 *         description: El registro ya estaba cerrado
 */
router.post("/cerraragenda/:id", requireAuth, AgendaController.cerrar);

/**
 * @swagger
 * /reabriragenda/{id}:
 *   post:
 *     tags:
 *       - Agenda
 *     summary: "Reabre un registro cerrado y limpia los datos de cierre"
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Registro reabierto
 *       400:
 *         description: Identificador inválido
 *       401:
 *         description: Sesión requerida
 *       404:
 *         description: Registro no encontrado
 *       409:
 *         description: El registro ya estaba abierto
 */
router.post("/reabriragenda/:id", requireAuth, AgendaController.reabrir);

module.exports = router;
