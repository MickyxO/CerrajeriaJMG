const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const router = express.Router();
const CajaController = require("../../controllers/caja/caja.controller");

/**
 * @swagger
 * /getcajaestado:
 *   get:
 *     tags:
 *       - Caja
 *     summary: Obtener el estado actual de la caja (ABIERTA/CERRADA) sin abrirla automáticamente
 *     parameters:
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: 2026-01-16
 *         description: (Opcional) Fecha a consultar (YYYY-MM-DD). Si se envía, devuelve la caja registrada en esa fecha o `SIN_CAJA` si no existe.
 *     responses:
 *       200:
 *         description: >
 *           Estado de la caja del día. Sin parámetro `fecha`, cierra una caja de un día anterior si quedó abierta,
 *           no abre una nueva automáticamente y responde `estado: 'CERRADA'` con `data: null` si no hay caja abierta;
 *           además incluye `autoCloseNotice` cuando hubo un cierre automático reciente,
 *           con `message` indicando la fecha y el efectivo que el sistema esperaba.
 *           En un cierre automático (`CierreAutomatico: true`), `MontoFinal` y `Diferencia` se devuelven como `null`
 *           y `UsuarioCierreNombre` como `"Sistema"`.
 *       500:
 *         description: Error interno
 */
router.get("/getcajaestado", requireAuth, CajaController.getEstadoCaja);

/**
 * @swagger
 * /getcajasfechas:
 *   get:
 *     tags:
 *       - Caja
 *     summary: Obtener fechas con caja registrada
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 60
 *         description: (Opcional) Límite de fechas a devolver
 *     responses:
 *       200:
 *         description: Lista de fechas
 *       500:
 *         description: Error interno
 */
router.get("/getcajasfechas", requireAuth, CajaController.getFechasCaja);

/**
 * @swagger
 * /getcortescaja:
 *   get:
 *     tags:
 *       - Caja
 *     summary: Obtener historial de cortes de caja con desglose de efectivo
 *     description: >
 *       Devuelve los cortes ordenados del más reciente al más antiguo. En cortes cerrados automáticamente
 *       (`cierre_automatico: true`), `monto_final` y `diferencia` se devuelven como `null` y
 *       `usuario_cierre_nombre` como `"Sistema"`. Incluye `prestamos_efectivo`,
 *       `prestamos_devueltos_efectivo`, `gastos_efectivo`, `total_gastos`, `devoluciones_efectivo`
 *       y `total_devoluciones` (excluyendo préstamos devueltos y anulados de gastos operativos).
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 60
 *         description: (Opcional) Límite de cortes a devolver
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: 2026-12-11
 *         description: (Opcional) Filtrar por fecha de apertura (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Lista de cortes de caja con desglose de conciliación
 *       500:
 *         description: Error interno
 */
router.get("/getcortescaja", requireAuth, CajaController.getHistorialCortes);

/**
 * @swagger
 * /postabrircaja:
 *   post:
 *     tags:
 *       - Caja
 *     summary: Abrir caja del día
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - montoInicial
 *             properties:
 *               montoInicial:
 *                 type: number
 *                 minimum: 0
 *                 description: Fondo inicial en efectivo (número finito mayor o igual a 0; también se acepta texto numérico).
 *               idUsuario:
 *                 type: integer
 *             example:
 *               montoInicial: 500.00
 *               idUsuario: 1
 *     responses:
 *       201:
 *         description: Caja abierta exitosamente
 *       400:
 *         description: Monto inicial faltante o inválido (debe ser un número finito mayor o igual a 0)
 *       409:
 *         description: Ya existe una caja abierta
 *       500:
 *         description: Error interno
 */
router.post("/postabrircaja", requireAuth, CajaController.abrirCaja);

/**
 * @swagger
 * /postcerrarcaja:
 *   post:
 *     tags:
 *       - Caja
 *     summary: Cerrar la caja abierta
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               montoFinalFisico:
 *                 type: number
 *               idUsuario:
 *                 type: integer
 *             example:
 *               montoFinalFisico: 2450.00
 *               idUsuario: 1
 *     responses:
 *       200:
 *         description: Caja cerrada correctamente
 *       400:
 *         description: Error de validación
 *       500:
 *         description: Error interno
 */
router.post("/postcerrarcaja", requireAuth, CajaController.cerrarCaja);

/**
 * @swagger
 * /putmontoinicialcaja:
 *   put:
 *     tags:
 *       - Caja
 *     summary: Actualizar monto inicial de la caja abierta de hoy
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               montoInicial:
 *                 type: number
 *               idUsuario:
 *                 type: integer
 *             example:
 *               montoInicial: 650.00
 *               idUsuario: 1
 *     responses:
 *       200:
 *         description: Monto inicial actualizado
 *       400:
 *         description: Error de validación
 */
router.put("/putmontoinicialcaja", requireAuth, CajaController.actualizarMontoInicialCaja);

/**
 * @swagger
 * /postgasto:
 *   post:
 *     tags:
 *       - Caja
 *     summary: Registrar un gasto (salida de dinero)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Monto:
 *                 type: number
 *               Concepto:
 *                 type: string
 *               IdUsuario:
 *                 type: integer
 *               MetodoPago:
 *                 type: string
 *             example:
 *               Monto: 120.00
 *               Concepto: "Compra de thiner"
 *               IdUsuario: 1
 *               MetodoPago: "Efectivo"
 *     responses:
 *       201:
 *         description: Gasto registrado correctamente
 *       400:
 *         description: Error de validación
 *       409:
 *         description: La caja está cerrada (codigo CAJA_CERRADA)
 *       500:
 *         description: Error interno
 */
router.post("/postgasto", requireAuth, CajaController.registrarGasto);

/**
 * @swagger
 * /postprestamocambio:
 *   post:
 *     tags:
 *       - Caja
 *     summary: Registrar préstamo o devolución de cambio (Entrada / Salida de efectivo)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Monto:
 *                 type: number
 *               Tipo:
 *                 type: string
 *                 enum: [ENTRADA, SALIDA]
 *               Trabajador:
 *                 type: string
 *               IdUsuario:
 *                 type: integer
 *               Nota:
 *                 type: string
 *     responses:
 *       201:
 *         description: Movimiento registrado correctamente
 *       400:
 *         description: Error de validación
 *       409:
 *         description: La caja está cerrada (codigo CAJA_CERRADA)
 *       500:
 *         description: Error interno
 */
router.post("/postprestamocambio", requireAuth, CajaController.registrarPrestamoCambio);

/**
 * @swagger
 * /putgasto/{id}:
 *   put:
 *     tags:
 *       - Caja
 *     summary: Actualizar un gasto (concepto/monto/metodo)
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
 *               Monto:
 *                 type: number
 *               Concepto:
 *                 type: string
 *               MetodoPago:
 *                 type: string
 *               IdUsuario:
 *                 type: integer
 *           example:
 *             Monto: 150.00
 *             Concepto: "Compra de thinner (corregido)"
 *             MetodoPago: "Efectivo"
 *             IdUsuario: 1
 *     responses:
 *       200:
 *         description: Gasto actualizado
 *       400:
 *         description: Error de validación
 *       500:
 *         description: Error interno
 */
router.put("/putgasto/:id", requireAuth, CajaController.actualizarGasto);

/**
 * @swagger
 * /anulargasto/{id}:
 *   post:
 *     tags:
 *       - Caja
 *     summary: Anular un gasto (pone monto=0 y revierte caja si fue efectivo)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               IdUsuario:
 *                 type: integer
 *               Motivo:
 *                 type: string
 *           example:
 *             IdUsuario: 1
 *             Motivo: "Registrado por error"
 *     responses:
 *       200:
 *         description: Gasto anulado
 *       400:
 *         description: Error de validación
 */
router.post("/anulargasto/:id", requireAuth, CajaController.anularGasto);

/**
 * @swagger
 * /getmovimientoscaja:
 *   get:
 *     tags:
 *       - Caja
 *     summary: Obtener lista de movimientos del día (ventas + salidas)
 *     parameters:
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: 2026-01-16
 *         description: (Opcional) Fecha a consultar (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Lista de movimientos
 *       500:
 *         description: Error interno
 */
router.get("/getmovimientoscaja", requireAuth, CajaController.getMovimientos);

/**
 * @swagger
 * /getresumencaja:
 *   get:
 *     tags:
 *       - Caja
 *     summary: Obtener el resumen financiero del día (ventas, gastos, balance)
 *     parameters:
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           example: 2026-01-16
 *         description: (Opcional) Fecha a consultar (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Resumen financiero
 *       500:
 *         description: Error interno
 */
router.get("/getresumencaja", requireAuth, CajaController.getResumenFinanciero);

module.exports = router;
