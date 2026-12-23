const CajaService = require("../../services/caja/caja.service");

function toIsoDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    const raw = String(value);
    const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
}

const MESES_CORTOS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const formatoPesos = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

function formatPesos(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "$0.00";
    return formatoPesos.format(n);
}

function formatFechaCortaEs(value) {
    const iso = toIsoDate(value);
    if (!iso) return "";
    const [yyyy, mm, dd] = iso.split("-");
    const mes = MESES_CORTOS_ES[Number(mm) - 1] || mm;
    return `${Number(dd)} ${mes} ${yyyy}`;
}

class CajaController {

    // GET: Obtener el estado actual de la caja (si está abierta o cerrada)
    async getEstadoCaja(req, res) {
        try {
            const { fecha } = req.query || {};

            if (fecha) {
                const caja = await CajaService.getCajaPorFecha(fecha);
                if (!caja) {
                    return res.status(200).json({
                        success: true,
                        estado: 'SIN_CAJA',
                        data: null,
                        message: "No hay caja registrada para la fecha indicada."
                    });
                }
                return res.status(200).json({
                    success: true,
                    estado: caja.Estado || 'CERRADA',
                    data: caja
                });
            }

            const { cajaAbierta, bizNow, ultimoCierreAuto } = await CajaService.getEstadoCajaActual();

            let autoCloseNotice = null;
            if (ultimoCierreAuto) {
                const fechaTexto = formatFechaCortaEs(ultimoCierreAuto.fechaApertura);
                const montoEsperado = ultimoCierreAuto.montoActual ?? ultimoCierreAuto.montoFinal ?? 0;
                const desc = `La caja del ${fechaTexto} se cerró sola al terminar el día. Nadie contó el efectivo: el sistema esperaba ${formatPesos(montoEsperado)}.`;

                autoCloseNotice = {
                    ...ultimoCierreAuto,
                    message: desc,
                };
            }

            if (!cajaAbierta) {
                return res.status(200).json({ 
                    success: true, 
                    estado: 'CERRADA', 
                    data: null,
                    autoCloseNotice,
                    message: "No hay caja abierta actualmente." 
                });
            }

            const fechaApertura = toIsoDate(cajaAbierta?.FechaApertura);
            const fechaLocal = bizNow?.fechaLocal;
            const esOtroDia = Boolean(fechaApertura && fechaLocal && fechaApertura !== fechaLocal);

            const warningMessage = esOtroDia
                ? `Ya existe una caja abierta del ${fechaApertura}. Debes cerrarla antes de abrir una nueva.`
                : "Caja abierta actualmente.";

            return res.status(200).json({ 
                success: true, 
                estado: 'ABIERTA', 
                data: cajaAbierta,
                autoCloseNotice,
                alertType: esOtroDia ? 'OPEN_OTHER_DAY' : 'OPEN',
                message: warningMessage
            });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // GET: Obtener lista de fechas con caja registrada
    async getFechasCaja(req, res) {
        try {
            const limit = req.query?.limit;
            const fechas = await CajaService.getFechasCaja(limit);
            return res.status(200).json({ success: true, data: fechas });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // GET: Obtener historial completo de cortes de caja realizados
    async getHistorialCortes(req, res) {
        try {
            const { limit, fecha } = req.query || {};
            const cortes = await CajaService.getHistorialCortes({ limit, fecha });
            return res.status(200).json({ success: true, data: cortes });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // POST: Abrir caja
    async abrirCaja(req, res) {
        try {
            const { montoInicial, idUsuario } = req.body || {};

            const esCadenaNoVacia = typeof montoInicial === "string" && montoInicial.trim() !== "";
            const montoValidado = (typeof montoInicial === "number" || esCadenaNoVacia)
                ? Number(montoInicial)
                : NaN;

            if (!Number.isFinite(montoValidado) || montoValidado < 0) {
                return res.status(400).json({
                    success: false,
                    message: "El monto inicial es obligatorio y debe ser un número mayor o igual a 0.",
                });
            }

            const idCaja = await CajaService.abrirCaja(montoValidado, idUsuario);
            
            return res.status(201).json({ 
                success: true, 
                message: "Caja abierta exitosamente.", 
                id_caja: idCaja 
            });

        } catch (err) {
            if (err.status) {
                return res.status(err.status).json({ success: false, message: err.message });
            }
            // Manejo de errores específicos del servicio
            if (err.message.includes("Ya existe una caja abierta") || err.message.includes("Ya se abrió una caja")) {
                return res.status(409).json({ success: false, message: err.message }); // 409 Conflict
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // POST: Cerrar caja
    async cerrarCaja(req, res) {
        try {
            const { montoFinalFisico, idUsuario } = req.body || {};

            const esCadenaNoVacia = typeof montoFinalFisico === "string" && montoFinalFisico.trim() !== "";
            const montoValidado = (typeof montoFinalFisico === "number" || esCadenaNoVacia)
                ? Number(montoFinalFisico)
                : NaN;

            if (!Number.isFinite(montoValidado) || montoValidado < 0) {
                return res.status(400).json({
                    success: false,
                    message: "El monto final físico es obligatorio y debe ser un número mayor o igual a 0.",
                });
            }

            const cajaCerrada = await CajaService.cerrarCaja(idUsuario, montoValidado);

            return res.status(200).json({ 
                success: true, 
                message: "Caja cerrada correctamente.", 
                data: cajaCerrada 
            });

        } catch (err) {
            if (err.status) {
                return res.status(err.status).json({ success: false, message: err.message });
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // PUT: Actualizar monto inicial de la caja abierta de hoy
    async actualizarMontoInicialCaja(req, res) {
        try {
            const { montoInicial, idUsuario } = req.body || {};

            if (montoInicial === undefined) {
                return res.status(400).json({ success: false, message: "El monto inicial es requerido." });
            }

            const data = await CajaService.actualizarMontoInicialCaja(montoInicial, idUsuario);

            return res.status(200).json({
                success: true,
                message: "Monto inicial actualizado correctamente.",
                data,
            });
        } catch (err) {
            return res.status(400).json({ success: false, error: err.message });
        }
    }

    // POST: Registrar un gasto (Salida de dinero)
    async registrarGasto(req, res) {
        try {
            // Esperamos: { Monto, Concepto, IdUsuario, MetodoPago }
            const datosGasto = req.body; 

            const idMovimiento = await CajaService.registrarGasto(datosGasto);

            return res.status(201).json({ 
                success: true, 
                message: "Gasto registrado correctamente.", 
                id_movimiento: idMovimiento 
            });

        } catch (err) {
            if (err.codigo === "CAJA_CERRADA") {
                return res.status(err.status).json({ success: false, message: err.message, codigo: err.codigo });
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // POST: Registrar préstamo o devolución de cambio (Entrada / Salida)
    async registrarPrestamoCambio(req, res) {
        try {
            const { Monto, Tipo, Trabajador, IdUsuario, Nota } = req.body || {};

            if (!Monto || Number(Monto) <= 0) {
                return res.status(400).json({ success: false, message: "El monto debe ser mayor a 0." });
            }

            const result = await CajaService.registrarPrestamoCambio({
                Monto: Number(Monto),
                Tipo: Tipo || 'ENTRADA',
                Trabajador: Trabajador || 'Trabajador',
                IdUsuario: IdUsuario || req.user?.id_usuario || 1,
                Nota,
            });

            return res.status(201).json({
                success: true,
                message: result.tipo_movimiento === 'ENTRADA'
                    ? "Préstamo de cambio ingresado a caja correctamente."
                    : "Devolución de préstamo registrada correctamente.",
                data: result,
            });

        } catch (err) {
            if (err.codigo === "CAJA_CERRADA") {
                return res.status(err.status).json({ success: false, message: err.message, codigo: err.codigo });
            }
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // PUT: Actualizar un gasto (concepto/monto/metodo)
    async actualizarGasto(req, res) {
        try {
            const id = req.params.id;
            const result = await CajaService.actualizarGasto(id, req.body);
            return res.status(200).json({ success: true, message: "Gasto actualizado correctamente.", data: result });
        } catch (err) {
            return res.status(400).json({ success: false, error: err.message });
        }
    }

    // POST: Anular un gasto (pone monto=0 y revierte caja si fue efectivo)
    async anularGasto(req, res) {
        try {
            const id = req.params.id;
            const result = await CajaService.anularGasto(id, req.body || {});
            return res.status(200).json({
                success: true,
                message: result.yaAnulado ? "Gasto ya estaba anulado." : "Gasto anulado correctamente.",
                result
            });
        } catch (err) {
            return res.status(400).json({ success: false, error: err.message });
        }
    }

    // GET: Obtener lista de movimientos del día
    async getMovimientos(req, res) {
        try {
            const { fecha } = req.query || {};
            const movimientos = await CajaService.getMovimientosDelDia(fecha || null);
            return res.status(200).json({ success: true, data: movimientos });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }

    // GET: Obtener el resumen financiero (Ventas, Gastos, Balance)
    async getResumenFinanciero(req, res) {
        try {
            const { fecha } = req.query || {};
            const resumen = await CajaService.getResumenFinancieroDia(fecha || null);
            return res.status(200).json({ success: true, data: resumen });
        } catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }
}

module.exports = new CajaController();