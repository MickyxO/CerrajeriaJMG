const pool = require("../../config/db");
const { Venta, DetalleVenta } = require("../../models/venta/venta.model"); 
const CajaService = require("../caja/caja.service");
const { calcularAjusteVenta, round2 } = require("../../utils/ajusteVenta");

const BUSINESS_TZ = process.env.DB_TIMEZONE || process.env.APP_TIMEZONE || 'America/Mexico_City';

class VentaService {

    _isAnuladaVentaRow(row) {
        const estado = (row?.estado ?? "").toString().toUpperCase();
        if (estado === "ANULADA") return true;
        // Anulaciones nuevas: siempre traen fecha_anulacion y conservan el total original.
        if (row?.fecha_anulacion) return true;
        // Legado: nota [ANULADA] o total en 0 (las anulaciones antiguas ponían los montos en 0).
        const notas = (row?.notas ?? "").toString();
        return notas.includes("[ANULADA]") || Number(row?.total ?? 0) === 0;
    }

    _errorHttp(status, mensaje) {
        const err = new Error(mensaje);
        err.status = status;
        return err;
    }

    // =========================================================================
    // 0. HELPER: MAPEO DE BASE DE DATOS A MODELO
    // =========================================================================
    _mapRowToModel(row) {
        return new Venta(
            row.id_venta,
            row.fecha_venta,
            row.id_usuario,
            row.nombre_cliente,
            row.total,
            row.metodo_pago,
            row.notas,
            row.subtotal,
            row.monto_iva,
            row.estado ?? 'COMPLETADA',
            row.fecha_anulacion ?? null,
            row.motivo_anulacion ?? null,
            row.id_usuario_anulacion ?? null,
            row.ajuste ?? 0,
            row.motivo_ajuste ?? null
        );
    }

    // =========================================================================
    // 1. CREAR VENTA (Con Cálculo de IVA y Seguridad de Montos)
    // =========================================================================
    async crearVenta(datosVenta, carrito) {
        // datosVenta: { idUsuario, metodoPago, nombreCliente, notas, requiereFactura, subtotal?, motivoAjuste?, claveIdempotencia? }
        // carrito: Array [{ id: 1, cantidad: 1, precio: 1600 }]
        // Devuelve { idVenta, duplicada } (duplicada = true si la clave de idempotencia ya existía).

        // ---------------------------------------------------------
        // VALIDACIÓN DE MONTOS (antes de abrir transacción)
        // El subtotal editable se conserva como AJUSTE explícito: ajuste = subtotal recibido − Σ líneas.
        // ---------------------------------------------------------
        const importesLineas = carrito.map((el) => round2(Number(el.cantidad) * Number(el.precio)));
        if (importesLineas.some((n) => !Number.isFinite(n))) {
            throw this._errorHttp(400, "El carrito contiene cantidades o precios inválidos.");
        }
        const totalRecibido = Number(datosVenta.total);
        if (!Number.isFinite(totalRecibido)) {
            throw this._errorHttp(400, "El total de la venta es inválido.");
        }
        if (datosVenta.subtotal !== undefined && datosVenta.subtotal !== null && datosVenta.subtotal !== "" &&
            !Number.isFinite(Number(datosVenta.subtotal))) {
            throw this._errorHttp(400, "El subtotal de la venta es inválido.");
        }

        const sumaLineasCalc = round2(importesLineas.reduce((a, b) => a + b, 0));
        const subtotalFinal = (datosVenta.subtotal !== undefined && datosVenta.subtotal !== null && datosVenta.subtotal !== "")
            ? round2(datosVenta.subtotal)
            : sumaLineasCalc;
        if (subtotalFinal < 0) {
            throw this._errorHttp(400, "El subtotal final de la venta no puede ser negativo.");
        }

        // IVA: 16% sobre el subtotal solo si requiere factura (misma regla que el POS).
        const montoIVA = datosVenta.requiereFactura ? round2(subtotalFinal * 0.16) : 0;
        if (datosVenta.montoIva !== undefined && datosVenta.montoIva !== null && datosVenta.montoIva !== "" &&
            Math.abs(Number(datosVenta.montoIva) - montoIVA) > 0.01) {
            throw this._errorHttp(400, `El IVA recibido (${round2(datosVenta.montoIva)}) no coincide con el calculado (${montoIVA}).`);
        }
        if (Math.abs(totalRecibido - round2(subtotalFinal + montoIVA)) > 0.01) {
            throw this._errorHttp(
                400,
                `El total (${round2(totalRecibido)}) no coincide con subtotal + IVA (${round2(subtotalFinal + montoIVA)}).`
            );
        }
        const totalVenta = round2(totalRecibido);
        const motivoAjuste = (datosVenta.motivoAjuste ?? "").toString().trim() || null;
        const claveIdempotencia = (datosVenta.claveIdempotencia ?? "").toString().trim() || null;

        const client = await pool.connect();

        try {
            // ---------------------------------------------------------
            // IDEMPOTENCIA: si la clave ya generó una venta, se devuelve esa sin tocar nada.
            // ---------------------------------------------------------
            if (claveIdempotencia) {
                const previa = await this._buscarVentaPorClave(client, claveIdempotencia);
                if (previa) return { idVenta: previa, duplicada: true };
            }

            // ---------------------------------------------------------
            // PASO A: ASEGURAR CAJA ABIERTA (Solo si es Efectivo)
            // Se asegura ANTES de BEGIN porque getOrCreateCajaAbierta usa otra conexión
            // y en PostgreSQL now() toma la hora del BEGIN; si se abriera después, fecha_venta
            // quedaría antes de hora_apertura y la primera venta no contaría en el corte.
            // ---------------------------------------------------------
            let idCajaActual = null;
            if (datosVenta.metodoPago === 'Efectivo') {
                for (let intento = 0; intento < 2; intento++) {
                    const cajaActual = await CajaService.getOrCreateCajaAbierta(datosVenta.idUsuario);
                    idCajaActual = cajaActual.IdCaja;

                    await client.query('BEGIN');
                    const resCaja = await client.query(
                        "SELECT id_caja FROM caja WHERE id_caja = $1 AND estado = 'ABIERTA' FOR UPDATE",
                        [idCajaActual]
                    );
                    if (resCaja.rows.length > 0) {
                        break;
                    }

                    // La caja se cerró entre getOrCreateCajaAbierta y el bloqueo: reintentamos una vez.
                    if (intento === 0) {
                        await client.query('ROLLBACK');
                    } else {
                        throw this._errorHttp(409, "La caja se cerró durante el registro de la venta. Intenta nuevamente.");
                    }
                }
            } else {
                await client.query('BEGIN');
            }

            // ---------------------------------------------------------
            // PASO A.1: NOTAS 
            // ---------------------------------------------------------
            const notasOriginal = (datosVenta.notas ?? "").toString().trim();
            const partesNotas = [];

            // Agregamos nota automática si pide factura
            if (datosVenta.requiereFactura) {
                partesNotas.push("**REQUIERE FACTURA**");
            }

            // ---------------------------------------------------------
            // PASO A.2: SNAPSHOT DE ITEMS Y REPARTO DEL AJUSTE ENTRE LÍNEAS
            // ---------------------------------------------------------
            const infoItems = [];
            for (const elemento of carrito) {
                const resItem = await client.query(
                    "SELECT nombre, es_servicio, costo_referencia FROM items WHERE id_item = $1",
                    [elemento.id]
                );
                if (resItem.rows.length === 0) throw this._errorHttp(400, `Item ID ${elemento.id} no encontrado.`);
                infoItems.push(resItem.rows[0]);
            }

            const { ajuste, subtotalesNetos } = calcularAjusteVenta(
                importesLineas.map((importe, i) => ({ importe, esServicio: Boolean(infoItems[i].es_servicio) })),
                subtotalFinal
            );

            // ---------------------------------------------------------
            // PASO B: INSERTAR CABECERA DE VENTA (Con Subtotal, IVA, Ajuste y Estado)
            // ---------------------------------------------------------
            const insertVentaQuery = `
                INSERT INTO ventas (fecha_venta, id_usuario, nombre_cliente, subtotal, monto_iva, total, metodo_pago, notas, estado, ajuste, motivo_ajuste, clave_idempotencia)
                VALUES (timezone('UTC', now()), $1, $2, $3, $4, $5, $6, $7, 'COMPLETADA', $8, $9, $10)
                RETURNING id_venta, fecha_venta, estado
            `;
            const resVenta = await client.query(insertVentaQuery, [
                datosVenta.idUsuario,
                datosVenta.nombreCliente || 'Mostrador',
                subtotalFinal,   // $ Valor neto
                montoIVA,        // $ Impuesto
                totalVenta,      // $ Total a pagar
                datosVenta.metodoPago,
                notasOriginal || null,
                ajuste,
                ajuste !== 0 ? motivoAjuste : null,
                claveIdempotencia
            ]);
            
            const idVenta = resVenta.rows[0].id_venta;

            if (idCajaActual) {
                await client.query(
                    "UPDATE caja SET monto_actual = monto_actual + $1 WHERE id_caja = $2",
                    [totalVenta, idCajaActual] 
                );
            }

            // ---------------------------------------------------------
            // PASO D: PROCESAR EL CARRITO (Items y Servicios)
            // ---------------------------------------------------------
            for (let i = 0; i < carrito.length; i++) {
                const elemento = carrito[i];
                const subtotalItem = importesLineas[i];
                const { nombre: nombreItemSnapshot, es_servicio: esServicio, costo_referencia: costoReferenciaRaw } = infoItems[i];
                const costoNum = Number(costoReferenciaRaw);
                const costoUnitarioSnapshot = !esServicio && Number.isFinite(costoNum) && costoNum > 0
                    ? round2(costoNum)
                    : null;

                const notaItem = String(elemento.nota || elemento.descripcion || "").trim();
                const nombreFinalSnapshot = notaItem
                    ? `${nombreItemSnapshot}: ${notaItem}`
                    : nombreItemSnapshot;

                partesNotas.push(`${elemento.cantidad}x ${nombreFinalSnapshot}`);
                
                // Insertar Detalle
                await client.query(
                    `INSERT INTO detalle_ventas (id_venta, id_item, cantidad, precio_unitario, subtotal, nombre_item_snapshot, subtotal_neto, costo_unitario_snapshot)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [idVenta, elemento.id, elemento.cantidad, elemento.precio, subtotalItem, nombreFinalSnapshot, subtotalesNetos[i], costoUnitarioSnapshot]
                );

                // Descontar Inventario
                if (!esServicio) {
                    await client.query(
                        "UPDATE items SET stock_actual = stock_actual - $1 WHERE id_item = $2",
                        [elemento.cantidad, elemento.id]
                    );
                    // Kardex
                    await client.query(
                        `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
                         VALUES ($1, 'VENTA', $2, $3, 'Venta #' || $4)`,
                        [elemento.id, elemento.cantidad, datosVenta.idUsuario, idVenta]
                    );
                }
            }

            // Actualizar notas generadas
            const notasGeneradas = partesNotas.length > 0 ? partesNotas.join(", ") : "";
            const notasFinal = notasGeneradas
                ? (notasOriginal ? `${notasGeneradas} | ${notasOriginal}` : notasGeneradas)
                : (notasOriginal || "");

            if (notasFinal) {
                await client.query("UPDATE ventas SET notas = $1 WHERE id_venta = $2", [notasFinal, idVenta]);
            }

            await client.query('COMMIT');
            return { idVenta, duplicada: false };

        } catch (err) {
            await client.query('ROLLBACK');

            // Carrera de idempotencia: otro intento con la misma clave ganó el índice único.
            if (err?.code === '23505' && claveIdempotencia) {
                const previa = await this._buscarVentaPorClave(client, claveIdempotencia);
                if (previa) return { idVenta: previa, duplicada: true };
            }

            console.error("Error creando venta: ", err.message);
            throw err;
        } finally {
            client.release();
        }
    }

    async _buscarVentaPorClave(client, clave) {
        const res = await client.query(
            "SELECT id_venta FROM ventas WHERE clave_idempotencia = $1 LIMIT 1",
            [clave]
        );
        return res.rows.length > 0 ? res.rows[0].id_venta : null;
    }

    // =========================================================================
    // 2. OBTENER LISTA DE VENTAS (Read) - Actualizado para mostrar Subtotal e IVA
    // =========================================================================
    async getVentas(fechaInicio, fechaFin) {
        try {
            // Nota: fecha_venta se guarda como TIMESTAMP (sin TZ) en UTC.
            // Para filtros por día (hoy/rango), comparamos usando la zona horaria del negocio.
            let filtro = "WHERE DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) = timezone($1, now())::date";
            const params = [BUSINESS_TZ];

            if (fechaInicio && fechaFin) {
                filtro = "WHERE DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) BETWEEN $2::date AND $3::date";
                params.push(fechaInicio, fechaFin);
            }

            // Agregamos subtotal, monto_iva, estado y concepto de productos a la consulta
            const query = `
                SELECT v.id_venta, v.fecha_venta, v.nombre_cliente, 
                       v.subtotal, v.monto_iva, v.total, 
                       v.metodo_pago, v.notas, v.estado,
                       v.fecha_anulacion, v.motivo_anulacion,
                       u.nombre_completo as vendedor,
                       COALESCE(
                           NULLIF(
                               STRING_AGG(
                                   CASE 
                                       WHEN dv.cantidad = 1 THEN COALESCE(dv.nombre_item_snapshot, i.nombre)
                                       ELSE CONCAT(dv.cantidad, 'x ', COALESCE(dv.nombre_item_snapshot, i.nombre))
                                   END, 
                                   ', ' ORDER BY dv.id_detalle
                               ),
                               ''
                           ),
                           NULLIF(REGEXP_REPLACE(COALESCE(v.notas, ''), '^\\[ANULADA[^\\]]*\\]\\s*', ''), ''),
                           NULLIF(v.notas, ''),
                           'Venta en mostrador'
                       ) as concepto
                FROM ventas v
                JOIN usuarios u ON v.id_usuario = u.id_usuario
                LEFT JOIN detalle_ventas dv ON v.id_venta = dv.id_venta
                LEFT JOIN items i ON dv.id_item = i.id_item
                ${filtro}
                GROUP BY v.id_venta, u.nombre_completo
                ORDER BY v.fecha_venta DESC
            `;
            
            const res = await pool.query(query, params);
            return res.rows; 
        } catch (err) {
            console.error("Error obteniendo ventas: ", err.message);
            throw err;
        }
    }

    // =========================================================================
    // 3. OBTENER DETALLE DE UNA VENTA (Read By Id)
    // =========================================================================
    async getDetalleVenta(idVenta) {
        try {
            // 1. Datos Generales (Ya trae subtotal/iva porque usamos v.*)
            const ventaQuery = `
                SELECT v.*, u.nombre_completo as vendedor 
                FROM ventas v
                JOIN usuarios u ON v.id_usuario = u.id_usuario
                WHERE v.id_venta = $1
            `;
            const resVenta = await pool.query(ventaQuery, [idVenta]);
            
            if (resVenta.rows.length === 0) return null;

            // 2. Lista de Productos
            const itemsQuery = `
                SELECT 
                    dv.cantidad,
                    dv.precio_unitario,
                    dv.subtotal,
                    dv.subtotal_neto,
                    COALESCE(dv.nombre_item_snapshot, i.nombre) as nombre_producto
                FROM detalle_ventas dv
                LEFT JOIN items i ON dv.id_item = i.id_item
                WHERE dv.id_venta = $1
            `;
            const resItems = await pool.query(itemsQuery, [idVenta]);

            const ventaModel = this._mapRowToModel(resVenta.rows[0]);
            const conceptoGenerado = (resItems.rows || []).map(it => 
                Number(it.cantidad) === 1 ? it.nombre_producto : `${it.cantidad}x ${it.nombre_producto}`
            ).join(', ') || resVenta.rows[0].notas || "Venta en mostrador";
            
            return {
                ...ventaModel,
                Vendedor: resVenta.rows[0].vendedor,
                Items: resItems.rows,
                Concepto: conceptoGenerado,
                concepto: conceptoGenerado
            };

        } catch (err) {
            console.error("Error obteniendo detalle venta: ", err.message);
            throw err;
        }
    }

    // =========================================================================
    // 4. REPORTE DETALLADO DEL DÍA - Actualizado con Subtotal/IVA
    // =========================================================================
    async getVentasDetalladasDia() {
        try {
            const query = `
                SELECT 
                    v.id_venta, 
                    v.fecha_venta, 
                    v.nombre_cliente, 
                    v.subtotal,
                    v.monto_iva,
                    v.total, 
                    v.metodo_pago,
                    v.notas,
                    v.estado,
                    v.fecha_anulacion,
                    v.motivo_anulacion,
                    u.nombre_completo as vendedor,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'nombre_producto', COALESCE(dv.nombre_item_snapshot, i.nombre),
                                'cantidad', dv.cantidad,
                                'precio_unitario', dv.precio_unitario,
                                'subtotal', dv.subtotal
                            )
                        ) FILTER (WHERE dv.id_detalle IS NOT NULL), 
                        '[]'
                    ) as items
                FROM ventas v
                JOIN usuarios u ON v.id_usuario = u.id_usuario
                LEFT JOIN detalle_ventas dv ON v.id_venta = dv.id_venta
                LEFT JOIN items i ON dv.id_item = i.id_item
                WHERE DATE(timezone($1, v.fecha_venta AT TIME ZONE 'UTC')) = timezone($1, now())::date
                GROUP BY v.id_venta, u.nombre_completo
                ORDER BY v.fecha_venta DESC
            `;

            const res = await pool.query(query, [BUSINESS_TZ]);
            return res.rows;
            
        } catch (err) {
            console.error("Error obteniendo ventas detalladas: ", err.message);
            throw err;
        }
    }

    // =========================================================================
    // 5. ACTUALIZAR VENTA (Update Metadatos)
    // =========================================================================
    async updateVenta(id, cuerpo) {
        const mapaCampos = {
            'NombreCliente': 'nombre_cliente',
            'Notas': 'notas'
        };

        const columnas = [];
        const valores = [];
        let contador = 1;

        for (const [campoFront, campoBD] of Object.entries(mapaCampos)) {
            if (cuerpo[campoFront] !== undefined) {
                columnas.push(`${campoBD} = $${contador}`);
                valores.push(cuerpo[campoFront]);
                contador++;
            }
        }

        if (columnas.length === 0) {
            throw new Error("No hay campos válidos para actualizar (Solo NombreCliente o Notas).");
        }

        valores.push(id);

        try {
            const query = `UPDATE ventas SET ${columnas.join(", ")} WHERE id_venta = $${contador} RETURNING *`;
            const { rowCount, rows } = await pool.query(query, valores);

            if (rowCount === 0) throw new Error("Venta no encontrada.");

            return this._mapRowToModel(rows[0]);

        } catch (err) {
            console.error("Error actualizando venta: ", err.message);
            throw err;
        }
    }

    // =========================================================================
    // 6. ANULAR VENTA
    //    - Siempre regresa el stock HOY (con kardex).
    //    - Un corte de caja cerrado no se modifica. Hay dos rutas:
    //      a) SIN devolución: la venta pertenece al periodo de la caja ABIERTA actual. No se registra
    //         movimiento de caja; la venta sale de las ventas y el efectivo calculado baja una sola vez.
    //      b) CON devolución: la venta es de un corte ya cerrado (día anterior, o su caja ya cerró, o no
    //         hay caja abierta). Se registra hoy un movimiento DEVOLUCION y la venta queda con
    //         anulada_con_devolucion = TRUE (sigue contando en su día).
    //    Los montos de la venta NO se ponen en 0; se guarda fecha/usuario/motivo de anulación.
    // =========================================================================
    _validarIdVenta(idVenta) {
        const id = Number(idVenta);
        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            throw this._errorHttp(400, "ID de venta inválido.");
        }
        return id;
    }

    async _evaluarAnulacion(db, venta, { bloquear = false } = {}) {
        const idVenta = Number(venta.id_venta);
        const total = Number(venta.total ?? 0);
        const metodoPago = (venta.metodo_pago ?? '').toString();
        const esEfectivo = metodoPago === 'Efectivo';

        if (this._isAnuladaVentaRow(venta)) {
            return {
                idVenta,
                total,
                metodoPago,
                esEfectivo,
                conDevolucion: false,
                puedeAnular: false,
                motivoBloqueo: "La venta ya se encuentra anulada.",
                idCajaDevolucion: null,
                yaAnulada: true,
            };
        }

        // Caja abierta actual y si la venta cae dentro de su periodo (fecha_venta >= hora_apertura,
        // mismo criterio que calcularEfectivoEnCaja).
        const sqlCaja = `SELECT c.id_caja, (v.fecha_venta >= c.hora_apertura) AS en_periodo
                 FROM caja c, ventas v
                 WHERE v.id_venta = $1 AND c.estado = 'ABIERTA'
                 ORDER BY c.fecha_apertura DESC, c.hora_apertura DESC
                 LIMIT 1${bloquear ? '\n                 FOR UPDATE OF c' : ''}`;
        const resCaja = await db.query(sqlCaja, [idVenta]);
        const cajaAbierta = resCaja.rows[0] ?? null;
        const sinDevolucion = Boolean(cajaAbierta && cajaAbierta.en_periodo);
        const conDevolucion = !sinDevolucion;

        // Devolución: se asienta en la caja de HOY (la abierta). Efectivo exige caja abierta.
        const idCajaDevolucion = conDevolucion ? (cajaAbierta?.id_caja ?? null) : null;
        if (conDevolucion && esEfectivo && idCajaDevolucion === null) {
            return {
                idVenta,
                total,
                metodoPago,
                esEfectivo,
                conDevolucion,
                puedeAnular: false,
                motivoBloqueo: "No hay caja abierta en el sistema. No se puede devolver una venta en efectivo de un corte cerrado.",
                idCajaDevolucion: null,
                yaAnulada: false,
            };
        }

        return {
            idVenta,
            total,
            metodoPago,
            esEfectivo,
            conDevolucion,
            puedeAnular: true,
            motivoBloqueo: null,
            idCajaDevolucion,
            yaAnulada: false,
        };
    }

    async getAnulacionPrevia(idVenta) {
        const id = this._validarIdVenta(idVenta);

        const resVenta = await pool.query(
            "SELECT id_venta, fecha_venta, total, subtotal, monto_iva, metodo_pago, notas, estado, fecha_anulacion FROM ventas WHERE id_venta = $1",
            [id]
        );
        if (resVenta.rows.length === 0) throw this._errorHttp(404, "Venta no encontrada.");

        const evaluacion = await this._evaluarAnulacion(pool, resVenta.rows[0], { bloquear: false });
        return {
            idVenta: evaluacion.idVenta,
            total: evaluacion.total,
            metodoPago: evaluacion.metodoPago,
            esEfectivo: evaluacion.esEfectivo,
            conDevolucion: evaluacion.conDevolucion,
            puedeAnular: evaluacion.puedeAnular,
            motivoBloqueo: evaluacion.motivoBloqueo,
        };
    }

    async anularVenta(idVenta, { idUsuario, motivo, conDevolucionEsperada } = {}) {
        const id = this._validarIdVenta(idVenta);

        if (conDevolucionEsperada !== undefined && typeof conDevolucionEsperada !== 'boolean') {
            throw this._errorHttp(400, "El campo conDevolucionEsperada debe ser un valor booleano.");
        }

        const motivoTxt = (motivo ?? '').toString().trim();
        if (motivoTxt.length < 3) {
            throw this._errorHttp(400, "El motivo de la anulación es obligatorio (mínimo 3 caracteres).");
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const resVenta = await client.query(
                "SELECT id_venta, fecha_venta, total, subtotal, monto_iva, metodo_pago, notas, estado, fecha_anulacion FROM ventas WHERE id_venta = $1 FOR UPDATE",
                [id]
            );
            if (resVenta.rows.length === 0) throw this._errorHttp(404, "Venta no encontrada.");

            const venta = resVenta.rows[0];
            const evaluacion = await this._evaluarAnulacion(client, venta, { bloquear: true });

            if (evaluacion.yaAnulada) {
                throw this._errorHttp(400, evaluacion.motivoBloqueo);
            }
            if (conDevolucionEsperada !== undefined && evaluacion.conDevolucion !== conDevolucionEsperada) {
                throw this._errorHttp(409, "La caja cambió mientras revisabas. Vuelve a leer qué pasará y confirma de nuevo.");
            }
            if (!evaluacion.puedeAnular) {
                throw this._errorHttp(400, evaluacion.motivoBloqueo);
            }

            const { total, metodoPago, conDevolucion, idCajaDevolucion } = evaluacion;

            // 1) Revertir inventario (solo items físicos)
            // Sumamos cantidades por item vendido, excluyendo servicios.
            const stockUpdateQuery = `
                WITH sumas AS (
                    SELECT dv.id_item, SUM(dv.cantidad) AS qty
                    FROM detalle_ventas dv
                    WHERE dv.id_venta = $1
                    GROUP BY dv.id_item
                )
                UPDATE items i
                SET stock_actual = stock_actual + s.qty
                FROM sumas s
                WHERE i.id_item = s.id_item
                  AND COALESCE(i.es_servicio, FALSE) = FALSE
                RETURNING i.id_item, s.qty
            `;
            const resStock = await client.query(stockUpdateQuery, [id]);

            // Kardex por cada item revertido
            for (const r of resStock.rows) {
                await client.query(
                    `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
                     VALUES ($1, 'ANULACION_VENTA', $2, $3, 'Anulación venta #' || $4)`,
                    [r.id_item, Number(r.qty), idUsuario ?? null, id]
                );
            }

            // 2) Devolución en la caja de hoy (solo si la venta es de un corte ya cerrado)
            if (conDevolucion && Number.isFinite(total) && total !== 0) {
                await client.query(
                    `INSERT INTO movimientos_caja (id_caja, monto, concepto, id_usuario, metodo_pago, tipo_movimiento, fecha_hora, id_venta)
                     VALUES ($1, $2, $3, $4, $5, 'DEVOLUCION', timezone('UTC', now()), $6)`,
                    [idCajaDevolucion, total, `Devolución venta #${id}`, idUsuario ?? null, metodoPago || 'Efectivo', id]
                );
            }

            // 3) Marcar la venta como anulada (conserva total/subtotal/IVA) y agregar la nota por compatibilidad.
            const sello = `[ANULADA] ${new Date().toISOString()}${idUsuario ? ` por usuario ${idUsuario}` : ''} · Motivo: ${motivoTxt}`;
            const notasPrevias = (venta.notas ?? "").toString();
            const notasFinal = notasPrevias ? `${notasPrevias}\n${sello}` : sello;

            await client.query(
                `UPDATE ventas
                 SET estado = 'ANULADA',
                     fecha_anulacion = timezone('UTC', now()),
                     id_usuario_anulacion = $1,
                     motivo_anulacion = $2,
                     notas = $3,
                     anulada_con_devolucion = $5
                 WHERE id_venta = $4`,
                [idUsuario ?? null, motivoTxt, notasFinal, id, conDevolucion]
            );

            await client.query('COMMIT');
            return { idVenta: id, yaAnulada: false, devolucionRegistrada: conDevolucion };
        } catch (err) {
            await client.query('ROLLBACK');
            console.error("Error anulando venta: ", err.message);
            throw err;
        } finally {
            client.release();
        }
    }

    // =========================================================================
    // 7. ELIMINAR VENTA
    // =========================================================================
    async deleteVenta(id) {
        try {
            const query = "DELETE FROM ventas WHERE id_venta = $1 RETURNING id_venta";
            const { rowCount } = await pool.query(query, [id]);

            if (rowCount === 0) throw new Error("Venta no encontrada.");

            return { message: "Venta eliminada correctamente. (Nota: El inventario no se restauró automáticamente)" };

        } catch (err) {
            console.error("Error eliminando venta: ", err.message);
            throw err;
        }
    }
}

module.exports = new VentaService();