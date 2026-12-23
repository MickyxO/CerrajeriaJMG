const pool = require("../../config/db");
const { Caja } = require("../../models/caja/caja.model.js");
const { BUSINESS_TZ, toIsoDate } = require("./caja.comun");

// Apertura, cierre (manual y automático) y ajuste del monto inicial.
// Métodos que se mezclan en el prototipo de CajaService (conservan `this`).
module.exports = {
    async getBusinessNowInfo() {
        try {
            const query = `
                SELECT
                    now() AS now_local,
                    timezone($1, now())::date AS fecha_local,
                    EXTRACT(HOUR FROM timezone($1, now()))::int AS hora_local,
                    EXTRACT(MINUTE FROM timezone($1, now()))::int AS minuto_local
            `;
            const { rows } = await pool.query(query, [BUSINESS_TZ]);
            const row = rows[0] || {};
            return {
                nowLocal: row.now_local || null,
                fechaLocal: toIsoDate(row.fecha_local),
                horaLocal: Number(row.hora_local ?? 0),
                minutoLocal: Number(row.minuto_local ?? 0),
            };
        } catch (err) {
            console.error("Error obteniendo hora local de negocio: ", err.message);
            throw err;
        }
    },

    async cerrarCajaAutomatica(idCaja, motivo = 'SCHEDULE_2359') {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // 1. Fijamos primero estado y hora_cierre (en día previo: 23:59:59 en BUSINESS_TZ pasado a UTC,
            // nunca antes de hora_apertura) para que el cálculo del efectivo use exactamente ese periodo.
            const resCierre = await client.query(
                `
                    UPDATE caja
                    SET estado = 'CERRADA',
                        hora_cierre = CASE
                            WHEN $2 = 'STALE_PREVIOUS_DAY' THEN GREATEST(
                                hora_apertura,
                                timezone('UTC', (fecha_apertura + time '23:59:59') AT TIME ZONE $3)
                            )
                            ELSE timezone('UTC', now())
                        END,
                        id_usuario_cierre = NULL
                    WHERE id_caja = $1
                      AND estado = 'ABIERTA'
                    RETURNING id_caja
                `,
                [idCaja, motivo, BUSINESS_TZ]
            );

            if (resCierre.rows.length === 0) {
                await client.query('ROLLBACK');
                return null;
            }

            // 2. Calculamos el efectivo esperado usando la misma transacción (ya ve la hora_cierre fijada).
            const calculo = await this.calcularEfectivoEnCaja(idCaja, client);
            const efectivoCalculado = calculo ? calculo.efectivoEnCaja : null;

            // 3. Persistimos monto_actual y monto_final correspondientes a ese periodo.
            const { rows } = await client.query(
                `
                    UPDATE caja
                    SET monto_actual = COALESCE($2::numeric, monto_actual, monto_inicial),
                        monto_final = COALESCE($2::numeric, monto_actual, monto_inicial)
                    WHERE id_caja = $1
                    RETURNING id_caja, fecha_apertura, hora_apertura, hora_cierre, monto_inicial, monto_actual, monto_final
                `,
                [idCaja, efectivoCalculado]
            );

            await client.query('COMMIT');
            if (rows.length === 0) return null;
            return {
                ...rows[0],
                motivo,
            };
        } catch (err) {
            await client.query('ROLLBACK');
            console.error("Error cerrando caja automáticamente: ", err.message);
            throw err;
        } finally {
            client.release();
        }
    },

    async autoCloseOpenCajaIfNeeded() {
        const cajaAbierta = await this.getCajaAbierta();
        if (!cajaAbierta) return { closed: false };

        const biz = await this.getBusinessNowInfo();
        const fechaApertura = toIsoDate(cajaAbierta?.FechaApertura);
        const fechaLocal = biz?.fechaLocal;

        if (!fechaApertura || !fechaLocal) return { closed: false };

        const esCajaDeDiaPrevio = fechaApertura < fechaLocal;
        const esMomentoProgramado =
            fechaApertura === fechaLocal && biz.horaLocal === 23 && biz.minutoLocal >= 59;

        if (!esCajaDeDiaPrevio && !esMomentoProgramado) {
            return { closed: false };
        }

        const motivo = esCajaDeDiaPrevio ? 'STALE_PREVIOUS_DAY' : 'SCHEDULE_2359';
        const cierre = await this.cerrarCajaAutomatica(cajaAbierta.IdCaja, motivo);
        return {
            closed: Boolean(cierre),
            motivo,
            cierre,
        };
    },

    // Obtiene la caja abierta actual o crea una automáticamente (silenciosa / just-in-time)
    async getOrCreateCajaAbierta(idUsuario = null, montoInicialDefault = 0) {
        // 1. Cerrar caja anterior si quedó abierta de un día previo
        await this.autoCloseOpenCajaIfNeeded();

        // 2. Si ya hay una caja abierta, la devolvemos de inmediato
        let caja = await this.getCajaAbierta();
        if (caja) {
            return caja;
        }

        // 3. Si no hay caja abierta, la abrimos automáticamente para hoy
        let userId = idUsuario;
        if (!userId) {
            const uRes = await pool.query("SELECT id_usuario FROM usuarios WHERE activo = true ORDER BY id_usuario ASC LIMIT 1");
            userId = uRes.rows[0]?.id_usuario || null;
        }

        try {
            const query = `
                INSERT INTO caja (fecha_apertura, hora_apertura, monto_inicial, monto_actual, id_usuario_apertura, estado)
                VALUES (timezone($3, now())::date, timezone('UTC', now()), $1, $1, $2, 'ABIERTA')
                RETURNING id_caja, fecha_apertura, hora_apertura, monto_inicial, monto_actual, estado, id_usuario_apertura
            `;
            const { rows } = await pool.query(query, [montoInicialDefault, userId, BUSINESS_TZ]);
            const r = rows[0];
            return new Caja(
                r.id_caja,
                r.fecha_apertura,
                r.hora_apertura,
                r.monto_inicial,
                r.monto_actual,
                r.estado,
                r.id_usuario_apertura
            );
        } catch (err) {
            // Si hubo concurrencia y otra petición la abrió en el mismo instante
            if (err.code === '23505') {
                const cajaExistente = await this.getCajaAbierta();
                if (cajaExistente) return cajaExistente;
            }
            console.error("Error en getOrCreateCajaAbierta: ", err.message);
            throw err;
        }
    },

    // Consulta el estado actual de caja sin abrir una nueva automáticamente
    async getEstadoCajaActual() {
        await this.autoCloseOpenCajaIfNeeded();

        const cajaAbierta = await this.getCajaAbierta();

        const [bizNow, ultimoCierreAuto] = await Promise.all([
            this.getBusinessNowInfo(),
            this.getUltimoCierreAutomaticoReciente(),
        ]);

        return {
            cajaAbierta,
            bizNow,
            ultimoCierreAuto
        };
    },

    async abrirCaja(montoInicial, idUsuario) {
        const esCadenaNoVacia = typeof montoInicial === "string" && montoInicial.trim() !== "";
        const montoValidado = (typeof montoInicial === "number" || esCadenaNoVacia)
            ? Number(montoInicial)
            : NaN;

        if (!Number.isFinite(montoValidado) || montoValidado < 0) {
            const err = new Error("El monto inicial es obligatorio y debe ser un número mayor o igual a 0.");
            err.status = 400;
            throw err;
        }

        try {
            // Si una caja vieja quedó abierta, se intenta cerrar automáticamente.
            await this.autoCloseOpenCajaIfNeeded();

            const abierta = await this.getCajaAbierta();
            if (abierta) throw new Error("Ya existe una caja abierta. Debe cerrarla antes de abrir otra.");

            const query = `
                INSERT INTO caja (fecha_apertura, hora_apertura, monto_inicial, monto_actual, id_usuario_apertura, estado)
                VALUES (timezone($3, now())::date, timezone('UTC', now()), $1, $1, $2, 'ABIERTA')
                RETURNING id_caja
            `;
            const { rows } = await pool.query(query, [montoValidado, idUsuario, BUSINESS_TZ]);
            return rows[0].id_caja;

        } catch (err) {
            if (err.code === '23505') throw new Error("Ya existe una caja abierta en el sistema. Debe cerrarla antes de abrir una nueva.");
            console.error("Error abriendo caja: ", err.message);
            throw err;
        }
    },

    async cerrarCaja(idUsuario, montoFinalFisico) {
        const esCadenaNoVacia = typeof montoFinalFisico === "string" && montoFinalFisico.trim() !== "";
        const montoValidado = (typeof montoFinalFisico === "number" || esCadenaNoVacia)
            ? Number(montoFinalFisico)
            : NaN;

        if (!Number.isFinite(montoValidado) || montoValidado < 0) {
            const err = new Error("El monto final físico es obligatorio y debe ser un número mayor o igual a 0.");
            err.status = 400;
            throw err;
        }

        try {
            const caja = await this.getCajaAbierta();
            if (!caja) throw new Error("No hay caja abierta para cerrar.");

            const query = `
                UPDATE caja 
                SET estado = 'CERRADA', 
                    hora_cierre = timezone('UTC', now()), 
                    monto_final = $1,
                    monto_actual = $4,
                    id_usuario_cierre = $2
                WHERE id_caja = $3
                RETURNING *
            `;
            // Se persiste aquí el efectivo que el sistema esperaba (para calcular la diferencia del arqueo).
            const { rows } = await pool.query(query, [montoValidado, idUsuario, caja.IdCaja, caja.MontoActual]);
            return rows[0];

        } catch (err) {
            console.error("Error cerrando caja: ", err.message);
            throw err;
        }
    },

    async actualizarMontoInicialCaja(montoInicial, idUsuario) {
        const nuevoMontoInicial = Number(montoInicial);
        if (!Number.isFinite(nuevoMontoInicial) || nuevoMontoInicial < 0) {
            throw new Error("Monto inicial inválido.");
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const resCaja = await client.query(
                `
                    SELECT id_caja, monto_inicial, monto_actual
                    FROM caja
                    WHERE estado = 'ABIERTA'
                    ORDER BY fecha_apertura DESC, hora_apertura DESC
                    LIMIT 1
                    FOR UPDATE
                `
            );

            if (resCaja.rows.length === 0) {
                // Si no hay caja abierta, la creamos directamente con este monto inicial
                let userId = idUsuario;
                if (!userId) {
                    const uRes = await client.query("SELECT id_usuario FROM usuarios WHERE activo = true ORDER BY id_usuario ASC LIMIT 1");
                    userId = uRes.rows[0]?.id_usuario || null;
                }
                const query = `
                    INSERT INTO caja (fecha_apertura, hora_apertura, monto_inicial, monto_actual, id_usuario_apertura, estado)
                    VALUES (timezone($3, now())::date, timezone('UTC', now()), $1, $1, $2, 'ABIERTA')
                    RETURNING *, 0::numeric as diferencia_aplicada
                `;
                const { rows } = await client.query(query, [nuevoMontoInicial, userId, BUSINESS_TZ]);
                await client.query('COMMIT');
                return rows[0];
            }

            const caja = resCaja.rows[0];
            const montoInicialActual = Number(caja.monto_inicial ?? 0);
            const calculoCaja = await this.calcularEfectivoEnCaja(caja.id_caja, client);
            const montoActualCaja = calculoCaja ? calculoCaja.efectivoEnCaja : Number(caja.monto_actual ?? 0);
            const diferencia = nuevoMontoInicial - montoInicialActual;
            const nuevoMontoActual = montoActualCaja + diferencia;

            if (nuevoMontoActual < 0) {
                throw new Error("El ajuste deja el efectivo en caja por debajo de 0.");
            }

            const resUpdate = await client.query(
                `
                    UPDATE caja
                    SET monto_inicial = $1,
                        monto_actual = $2,
                        id_usuario_apertura = COALESCE($3, id_usuario_apertura)
                    WHERE id_caja = $4
                    RETURNING *
                `,
                [nuevoMontoInicial, nuevoMontoActual, idUsuario ?? null, caja.id_caja]
            );

            await client.query('COMMIT');

            return {
                ...resUpdate.rows[0],
                diferencia_aplicada: diferencia,
            };
        } catch (err) {
            await client.query('ROLLBACK');
            console.error("Error actualizando monto inicial de caja: ", err.message);
            throw err;
        } finally {
            client.release();
        }
    },
};
