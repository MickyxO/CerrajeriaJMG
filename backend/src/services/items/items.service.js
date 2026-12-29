const pool = require("../../config/db");
const Items = require("../../models/items/items.model");
const { validateCreateItem, validateUpdateItem, normalizeText } = require("../../validators/items.validator");
const CodigosBarrasService = require("./codigosBarras.service");
const { idDeCodigoInterno } = require("../../utils/codigoInterno");

let ensureSchemaColumnsPromise = null;

async function ensureSchemaColumns() {
    if (!ensureSchemaColumnsPromise) {
        ensureSchemaColumnsPromise = pool.query(`
            ALTER TABLE items ADD COLUMN IF NOT EXISTS id_item_refaccion INT REFERENCES items(id_item) ON DELETE SET NULL;
            ALTER TABLE items ADD COLUMN IF NOT EXISTS cantidad_refaccion INT DEFAULT 1;
            ALTER TABLE categorias ADD COLUMN IF NOT EXISTS imagen_url TEXT;
            ALTER TABLE categorias ADD COLUMN IF NOT EXISTS icono VARCHAR(40);
            ALTER TABLE categorias ADD COLUMN IF NOT EXISTS color_icono VARCHAR(20);
        `).catch(err => {
            console.warn("⚠️ No se pudo auto-verificar columnas de items:", err.message);
        });
    }
    await ensureSchemaColumnsPromise;
}

class ItemsService {

    _toPositiveInt(value) {
        const n = Number(value);
        if (!Number.isInteger(n) || n <= 0) return null;
        return n;
    }

    /**
     * Protege códigos internos EAN-13 reservados:
     * - Los códigos de fabricante (idDeCodigoInterno === null) no se tocan.
     * - En alta (idItemPropio === null), cualquier código interno válido se rechaza con 409.
     * - En edición, un código interno que pertenece a otro artículo se rechaza con 409;
     *   reenviar el propio código del artículo está permitido.
     */
    _validarCodigoInternoManual(codigoBarras, idItemPropio = null) {
        if (!codigoBarras) return;
        const idReservado = idDeCodigoInterno(codigoBarras);
        if (idReservado === null) return;

        if (idItemPropio === null || idReservado !== Number(idItemPropio)) {
            const err = new Error(
                `El código de barras "${codigoBarras}" es un código interno reservado para el artículo #${idReservado}.`
            );
            err.status = 409;
            throw err;
        }
    }

    // Función auxiliar para mapear de BD (snake_case) a Modelo (PascalCase)
    _mapRowToModel(row) {
        const item = new Items(
            row.id_item,
            row.nombre,
            row.descripcion,
            row.id_categoria,
            row.precio_venta,
            row.costo_referencia,
            row.es_servicio,
            row.stock_actual,
            row.stock_minimo,
            row.compatibilidad_marca,
            row.tipo_chip,
            row.frecuencia,
            row.activo,
            row.imagen_url,
            row.codigo_ubicacion,
            row.alerta_stock,
            row.id_item_refaccion || null,
            row.cantidad_refaccion || 1,
            row.codigo_barras || null
        );
        if (row.nombre_refaccion_vinculada !== undefined) {
            item.NombreRefaccionVinculada = row.nombre_refaccion_vinculada;
        }
        if (row.stock_refaccion_vinculada !== undefined) {
            item.StockRefaccionVinculada = row.stock_refaccion_vinculada != null ? Number(row.stock_refaccion_vinculada) : null;
        }
        if (row.ubicacion_refaccion_vinculada !== undefined) {
            item.UbicacionRefaccionVinculada = row.ubicacion_refaccion_vinculada;
        }
        return item;
    }

    async getAllItems({ incluyeInactivos = false } = {}) {
        try {
            await ensureSchemaColumns();
            const query = `
                SELECT i.*, c.nombre as nombre_categoria, c.clasificacion as clasificacion_categoria, c.imagen_url as imagen_categoria,
                       r.nombre as nombre_refaccion_vinculada, r.stock_actual as stock_refaccion_vinculada, r.codigo_ubicacion as ubicacion_refaccion_vinculada
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                LEFT JOIN items r ON i.id_item_refaccion = r.id_item
                ${incluyeInactivos ? "" : "WHERE i.activo = TRUE"}
                ORDER BY i.id_item ASC
            `;
            
            const { rows } = await pool.query(query);
            
            return rows.map(row => {
                const item = this._mapRowToModel(row);
                item.NombreCategoria = row.nombre_categoria; 
                item.ClasificacionCategoria = row.clasificacion_categoria;
                item.ImagenCategoria = row.imagen_categoria || null;
                return item;
            });

        } catch (err) {
            console.error("Error obteniendo items: ", err.message);
            throw err;
        }
    }

    async getItemById(idItem, { incluyeInactivos = false } = {}) {
        try {
            await ensureSchemaColumns();
            const query = `
                SELECT i.*, c.nombre as nombre_categoria,
                       r.nombre as nombre_refaccion_vinculada, r.stock_actual as stock_refaccion_vinculada, r.codigo_ubicacion as ubicacion_refaccion_vinculada
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                LEFT JOIN items r ON i.id_item_refaccion = r.id_item
                WHERE i.id_item = $1 ${incluyeInactivos ? "" : "AND i.activo = TRUE"}
                LIMIT 1
            `;

            const { rows } = await pool.query(query, [idItem]);
            if (!rows || rows.length === 0) return null;

            const item = this._mapRowToModel(rows[0]);
            item.NombreCategoria = rows[0].nombre_categoria;
            return item;
        } catch (err) {
            console.error("Error obteniendo item por ID: ", err.message);
            throw err;
        }
    }

    async getItemsPorCategoria(idCategoria, { incluyeInactivos = false } = {}) {
        try {
            await ensureSchemaColumns();
            const query = `
                SELECT i.*, c.nombre as nombre_categoria,
                       r.nombre as nombre_refaccion_vinculada, r.stock_actual as stock_refaccion_vinculada, r.codigo_ubicacion as ubicacion_refaccion_vinculada
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                LEFT JOIN items r ON i.id_item_refaccion = r.id_item
                WHERE i.id_categoria = $1 ${incluyeInactivos ? "" : "AND i.activo = TRUE"}
            `; // <--- MODIFICADO: Agregado filtro activo
            
            const { rows } = await pool.query(query, [idCategoria]);
            
            return rows.map(row => {
                const item = this._mapRowToModel(row);
                item.NombreCategoria = row.nombre_categoria;
                return item;
            });
        } catch (err) {
            console.error("Error obteniendo items por categoría: ", err.message);
            throw err;
        }
    }

    async getItemsPorMarca(nombreMarca, { incluyeInactivos = false } = {}) {
        try {
            const query = `
                SELECT i.*, c.nombre as nombre_categoria 
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                WHERE i.compatibilidad_marca ILIKE $1 ${incluyeInactivos ? "" : "AND i.activo = TRUE"}
            `; // <--- MODIFICADO: Agregado filtro activo
            
            const { rows } = await pool.query(query, [`%${nombreMarca}%`]); 
            
            return rows.map(row => {
                const item = this._mapRowToModel(row);
                item.NombreCategoria = row.nombre_categoria;
                return item;
            });
        } catch (err) {
            console.error("Error obteniendo items por marca: ", err.message);
            throw err;
        }
    }

    async getItemsPorNombreParcial(parcial, { incluyeInactivos = false } = {}) {
        try {
            const query = `
                SELECT i.*, c.nombre as nombre_categoria 
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                WHERE i.nombre ILIKE $1 ${incluyeInactivos ? "" : "AND i.activo = TRUE"}
            `; // <--- MODIFICADO: Agregado filtro activo

            const { rows } = await pool.query(query, [`%${parcial}%`]);
            
            return rows.map(row => {
                const item = this._mapRowToModel(row);
                item.NombreCategoria = row.nombre_categoria;
                return item;
            });
        } catch (err) {
            console.error("Error buscando items: ", err.message);
            throw err;
        }
    }

    async getItemsPorClasificacion(parcial, { incluyeInactivos = false } = {}) {
        try {
            const query = `
                SELECT i.*, c.nombre as nombre_categoria
                FROM items i
                INNER JOIN categorias c ON i.id_categoria = c.id_categoria
                WHERE c.clasificacion ILIKE $1 ${incluyeInactivos ? "" : "AND i.activo = TRUE"}
            `; // <--- MODIFICADO: Agregado filtro activo

            const { rows } = await pool.query(query, [`%${parcial}%`]);
            return rows.map(row => {
                const item = this._mapRowToModel(row);
                item.NombreCategoria = row.nombre_categoria;
                return item;
            });
        }
        catch (err) {
            console.error("Error buscando items por clasificación: ", err.message);
            throw err;
        }
    }

    _mapPosCatalogoRow(row) {
        return {
            IdItem: row.id_item,
            Nombre: row.nombre,
            Descripcion: row.descripcion,
            IdCategoria: row.id_categoria,
            NombreCategoria: row.nombre_categoria,
            ClasificacionCategoria: row.clasificacion_categoria,
            ImagenCategoria: row.imagen_categoria || null,
            PrecioVenta: row.precio_venta,
            EsServicio: row.es_servicio,
            StockActual: row.stock_actual,
            StockMinimo: row.stock_minimo,
            CompatibilidadMarca: row.compatibilidad_marca,
            TipoChip: row.tipo_chip,
            Frecuencia: row.frecuencia,
            ImagenUrl: row.imagen_url,
            CodigoUbicacion: row.codigo_ubicacion,
            CodigoBarras: row.codigo_barras || null,
            AlertaStock: row.alerta_stock,
            IdItemRefaccion: row.id_item_refaccion,
            CantidadRefaccion: row.cantidad_refaccion || 1,
            NombreRefaccionVinculada: row.nombre_refaccion_vinculada || null,
            StockRefaccionVinculada: row.stock_refaccion_vinculada != null ? Number(row.stock_refaccion_vinculada) : null,
            UbicacionRefaccionVinculada: row.ubicacion_refaccion_vinculada || null,
            Componentes: Array.isArray(row.componentes) ? row.componentes : [],
            Compatibilidades: Array.isArray(row.compatibilidades) ? row.compatibilidades : [],
        };
    }

    _sqlSelectPosCatalogo() {
        return `
            SELECT
                i.id_item,
                i.nombre,
                i.descripcion,
                i.id_categoria,
                i.precio_venta,
                i.es_servicio,
                i.stock_actual,
                i.stock_minimo,
                i.compatibilidad_marca,
                i.tipo_chip,
                i.frecuencia,
                i.imagen_url,
                i.codigo_ubicacion,
                i.codigo_barras,
                i.alerta_stock,
                i.id_item_refaccion,
                i.cantidad_refaccion,
                r.nombre AS nombre_refaccion_vinculada,
                r.stock_actual AS stock_refaccion_vinculada,
                r.codigo_ubicacion AS ubicacion_refaccion_vinculada,
                c.nombre AS nombre_categoria,
                c.clasificacion AS clasificacion_categoria,
                c.imagen_url AS imagen_categoria,
                COALESCE(kit.componentes, '[]'::json) AS componentes,
                COALESCE(cmp.compatibilidades, '[]'::json) AS compatibilidades
            FROM items i
            INNER JOIN categorias c ON c.id_categoria = i.id_categoria
            LEFT JOIN items r ON i.id_item_refaccion = r.id_item
            LEFT JOIN (
                SELECT
                    ic.id_item_padre,
                    json_agg(
                        json_build_object(
                            'IdItem', h.id_item,
                            'Nombre', h.nombre,
                            'Cantidad', ic.cantidad,
                            'StockActual', h.stock_actual,
                            'CodigoUbicacion', h.codigo_ubicacion,
                            'Orden', ic.orden
                        ) ORDER BY ic.orden ASC, ic.id_item_componente ASC
                    ) AS componentes
                FROM item_componentes ic
                INNER JOIN items h ON h.id_item = ic.id_item_hijo AND h.activo = TRUE
                GROUP BY ic.id_item_padre
            ) kit ON kit.id_item_padre = i.id_item
            LEFT JOIN (
                SELECT
                    comp.id_item,
                    json_agg(
                        json_build_object(
                            'Id', comp.id,
                            'Marca', comp.marca,
                            'Modelo', comp.modelo,
                            'AnioDesde', comp.anio_desde,
                            'AnioHasta', comp.anio_hasta
                        ) ORDER BY comp.marca ASC, comp.modelo ASC NULLS FIRST, comp.anio_desde ASC NULLS FIRST, comp.id ASC
                    ) AS compatibilidades
                FROM item_compatibilidad comp
                GROUP BY comp.id_item
            ) cmp ON cmp.id_item = i.id_item
        `;
    }

    async getItemPorCodigo(codigoRaw) {
        const codigo = String(codigoRaw ?? "").trim();
        if (!codigo) {
            const err = new Error("El código de barras es obligatorio.");
            err.status = 400;
            throw err;
        }
        await ensureSchemaColumns();
        const query = `
            ${this._sqlSelectPosCatalogo()}
            WHERE i.activo = TRUE AND i.codigo_barras = $1
            LIMIT 1
        `;
        const { rows } = await pool.query(query, [codigo]);
        if (!rows || rows.length === 0) return null;
        return this._mapPosCatalogoRow(rows[0]);
    }

    async getPosCatalogo({
        q = "",
        idCategoria = null,
        incluyeItems = true,
        incluyeServicios = true,
        soloConStock = false,
        limit = null,
    } = {}) {
        try {
            await ensureSchemaColumns();

            if (!incluyeItems && !incluyeServicios) {
                return { categorias: [], articulos: [] };
            }

            // Sin `limit` (o inválido) se devuelve el catálogo completo de artículos activos:
            // el POS necesita todos para buscar y vincular refacciones sin cortes silenciosos.
            const parsedLimit = Math.floor(Number(limit));
            const normalizedLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : null;
            const qClean = String(q || "").trim();
            const qAsId = this._toPositiveInt(qClean);

            const baseParams = [];
            let idx = 1;
            const baseWhere = ["i.activo = TRUE"];

            if (soloConStock) {
                baseWhere.push("(i.es_servicio = TRUE OR i.stock_actual > 0)");
            }

            if (incluyeItems && !incluyeServicios) {
                baseWhere.push("i.es_servicio = FALSE");
            } else if (!incluyeItems && incluyeServicios) {
                baseWhere.push("i.es_servicio = TRUE");
            }

            if (qClean) {
                if (qAsId) {
                    baseWhere.push(`(
                        i.id_item = $${idx}
                        OR COALESCE(i.codigo_barras, '') = $${idx + 2}
                        OR i.nombre ILIKE $${idx + 1}
                        OR COALESCE(i.codigo_ubicacion, '') ILIKE $${idx + 1}
                        OR COALESCE(i.codigo_barras, '') ILIKE $${idx + 1}
                        OR COALESCE(i.compatibilidad_marca, '') ILIKE $${idx + 1}
                        OR COALESCE(i.tipo_chip, '') ILIKE $${idx + 1}
                        OR COALESCE(i.frecuencia, '') ILIKE $${idx + 1}
                    )`);
                    baseParams.push(qAsId, `%${qClean}%`, qClean);
                    idx += 3;
                } else {
                    const tokens = qClean.split(/\s+/).filter(Boolean);
                    if (tokens.length <= 1) {
                        baseWhere.push(`(
                            COALESCE(i.codigo_barras, '') = $${idx + 1}
                            OR i.nombre ILIKE $${idx}
                            OR COALESCE(i.codigo_ubicacion, '') ILIKE $${idx}
                            OR COALESCE(i.codigo_barras, '') ILIKE $${idx}
                            OR COALESCE(i.compatibilidad_marca, '') ILIKE $${idx}
                            OR COALESCE(i.tipo_chip, '') ILIKE $${idx}
                            OR COALESCE(i.frecuencia, '') ILIKE $${idx}
                            OR c.nombre ILIKE $${idx}
                        )`);
                        baseParams.push(`%${qClean}%`, qClean);
                        idx += 2;
                    } else {
                        // Multi-token: Cada palabra debe coincidir en algún atributo del item
                        for (const token of tokens) {
                            baseWhere.push(`(
                                i.nombre ILIKE $${idx}
                                OR COALESCE(i.codigo_ubicacion, '') ILIKE $${idx}
                                OR COALESCE(i.codigo_barras, '') ILIKE $${idx}
                                OR COALESCE(i.compatibilidad_marca, '') ILIKE $${idx}
                                OR COALESCE(i.tipo_chip, '') ILIKE $${idx}
                                OR COALESCE(i.frecuencia, '') ILIKE $${idx}
                                OR c.nombre ILIKE $${idx}
                            )`);
                            baseParams.push(`%${token}%`);
                            idx += 1;
                        }
                    }
                }
            }

            const baseWhereSql = baseWhere.length > 0 ? `WHERE ${baseWhere.join(" AND ")}` : "";

            const categoriasQuery = `
                SELECT
                    c.id_categoria,
                    c.nombre,
                    c.imagen_url,
                    c.clasificacion,
                    c.icono,
                    c.color_icono,
                    COUNT(i.id_item) AS total_items,
                    COUNT(i.id_item) FILTER (WHERE i.es_servicio = TRUE) AS total_servicios
                FROM categorias c
                LEFT JOIN items i ON i.id_categoria = c.id_categoria
                    AND i.activo = TRUE
                    ${soloConStock ? "AND (i.es_servicio = TRUE OR i.stock_actual > 0)" : ""}
                    ${incluyeItems && !incluyeServicios ? "AND i.es_servicio = FALSE" : ""}
                    ${!incluyeItems && incluyeServicios ? "AND i.es_servicio = TRUE" : ""}
                GROUP BY c.id_categoria, c.nombre, c.imagen_url, c.clasificacion, c.icono, c.color_icono
                HAVING COUNT(i.id_item) > 0
                ORDER BY c.nombre ASC
            `;

            const categoriasRes = await pool.query(categoriasQuery);

            const articleParams = [...baseParams];
            let articleWhereSql = baseWhereSql;

            if (idCategoria) {
                const parsedCategoria = this._toPositiveInt(idCategoria);
                if (parsedCategoria) {
                    articleParams.push(parsedCategoria);
                    articleWhereSql = articleWhereSql
                        ? `${articleWhereSql} AND i.id_categoria = $${articleParams.length}`
                        : `WHERE i.id_categoria = $${articleParams.length}`;
                }
            }

            let orderBySql = "ORDER BY i.id_categoria ASC, i.es_servicio ASC, i.nombre ASC";
            if (qClean) {
                articleParams.push(qClean);
                orderBySql = `ORDER BY (COALESCE(i.codigo_barras, '') = $${articleParams.length}) DESC, i.id_categoria ASC, i.es_servicio ASC, i.nombre ASC`;
            }

            let limitSql = "";
            if (normalizedLimit) {
                articleParams.push(normalizedLimit);
                limitSql = `LIMIT $${articleParams.length}`;
            }

            const articulosQuery = `
                ${this._sqlSelectPosCatalogo()}
                ${articleWhereSql}
                ${orderBySql}
                ${limitSql}
            `;

            const articulosRes = await pool.query(articulosQuery, articleParams);

            const categorias = categoriasRes.rows.map((row) => ({
                IdCategoria: row.id_categoria,
                NombreCategoria: row.nombre,
                ImagenUrl: row.imagen_url,
                Clasificacion: row.clasificacion,
                Icono: row.icono ?? null,
                ColorIcono: row.color_icono ?? null,
                TotalItems: Number(row.total_items) || 0,
                TotalServicios: Number(row.total_servicios) || 0,
            }));

            const articulos = articulosRes.rows.map((row) => this._mapPosCatalogoRow(row));

            return { categorias, articulos };
        } catch (err) {
            console.error("Error obteniendo catálogo POS: ", err.message);
            throw err;
        }
    }

    async checkDuplicateNombre(nombre, excludeIdItem = null) {
        const clean = normalizeText(nombre);
        if (!clean) return { existe: false, item: null };

        let query = `
            SELECT i.id_item, i.nombre, i.codigo_ubicacion, i.stock_actual, i.precio_venta, i.es_servicio, i.activo, c.nombre as nombre_categoria
            FROM items i
            LEFT JOIN categorias c ON c.id_categoria = i.id_categoria
            WHERE LOWER(TRIM(REGEXP_REPLACE(i.nombre, '\\s+', ' ', 'g'))) = LOWER(TRIM(REGEXP_REPLACE($1, '\\s+', ' ', 'g')))
              AND i.activo = TRUE
        `;
        const params = [clean];

        if (excludeIdItem) {
            query += ` AND i.id_item != $2`;
            params.push(Number(excludeIdItem));
        }

        query += ` LIMIT 1`;

        try {
            const { rows } = await pool.query(query, params);
            if (rows && rows.length > 0) {
                return {
                    existe: true,
                    item: {
                        IdItem: rows[0].id_item,
                        Nombre: rows[0].nombre,
                        NombreCategoria: rows[0].nombre_categoria,
                        CodigoUbicacion: rows[0].codigo_ubicacion,
                        StockActual: Number(rows[0].stock_actual) || 0,
                        PrecioVenta: Number(rows[0].precio_venta) || 0,
                        EsServicio: Boolean(rows[0].es_servicio),
                        Activo: Boolean(rows[0].activo)
                    }
                };
            }
            return { existe: false, item: null };
        } catch (err) {
            console.error("Error verificando duplicado de item: ", err.message);
            throw err;
        }
    }

    async createItem(datos) {
        const sanitized = validateCreateItem(datos);
        this._validarCodigoInternoManual(sanitized.CodigoBarras, null);

        // Validar que no exista un duplicado activo con el mismo nombre normalizado
        const duplicado = await this.checkDuplicateNombre(sanitized.Nombre);
        if (duplicado.existe) {
            const locInfo = duplicado.item.CodigoUbicacion ? `, Ubicación: ${duplicado.item.CodigoUbicacion}` : "";
            throw new Error(
                `Ya existe un producto o servicio activo con el nombre "${duplicado.item.Nombre}" (ID: #${duplicado.item.IdItem}${locInfo}, Stock: ${duplicado.item.StockActual}).`
            );
        }

        try {
            await ensureSchemaColumns();
            const catCheck = await pool.query('SELECT 1 FROM categorias WHERE id_categoria = $1', [sanitized.IdCategoria]);
            if (catCheck.rowCount === 0) throw new Error("La categoría especificada no existe.");

            const query = `
                INSERT INTO items (
                    nombre, descripcion, id_categoria, precio_venta, costo_referencia,
                    es_servicio, stock_actual, stock_minimo, compatibilidad_marca, tipo_chip, frecuencia,
                    imagen_url, codigo_ubicacion, alerta_stock, id_item_refaccion, cantidad_refaccion, codigo_barras
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
                RETURNING id_item
            `;
            
            const values = [
                sanitized.Nombre,
                sanitized.Descripcion,
                sanitized.IdCategoria,
                sanitized.PrecioVenta,
                sanitized.CostoReferencia,
                sanitized.EsServicio,
                sanitized.StockActual,
                sanitized.StockMinimo,
                sanitized.CompatibilidadMarca,
                sanitized.TipoChip,
                sanitized.Frecuencia,
                sanitized.ImagenUrl,
                sanitized.CodigoUbicacion,
                sanitized.AlertaStock,
                sanitized.IdItemRefaccion || null,
                sanitized.CantidadRefaccion || 1,
                sanitized.CodigoBarras || null
            ];

            const { rows } = await pool.query(query, values);
            const newId = rows[0].id_item;

            // Si es producto físico y llega sin código, asignar su código interno EAN-13.
            // Si la asignación falla, se registra en consola pero el alta no falla.
            if (!sanitized.EsServicio && !sanitized.CodigoBarras) {
                try {
                    await CodigosBarrasService.generarCodigosBarras({ idsItems: [Number(newId)] });
                } catch (barcodeErr) {
                    console.error("Error asignando código de barras interno al crear item:", barcodeErr.message);
                }
            }

            return newId;

        } catch (err) {
            if (err?.code === "23505") {
                const dupErr = new Error(
                    sanitized.CodigoBarras
                        ? `Ya existe otro artículo con el código de barras "${sanitized.CodigoBarras}".`
                        : "Ya existe otro artículo con ese código de barras."
                );
                dupErr.status = 409;
                throw dupErr;
            }
            console.error("Error creando item: ", err.message);
            throw err;
        }
    }

    async updateItem(id, cuerpo) {
        const idItem = Number(id);
        if (!Number.isInteger(idItem) || idItem <= 0) {
            throw new Error("ID de item inválido.");
        }

        const sanitized = validateUpdateItem(cuerpo);
        if (sanitized.CodigoBarras) {
            this._validarCodigoInternoManual(sanitized.CodigoBarras, idItem);
        }

        // Si se actualiza el nombre, verificar que no colisione con otro item activo
        if (sanitized.Nombre) {
            const duplicado = await this.checkDuplicateNombre(sanitized.Nombre, idItem);
            if (duplicado.existe) {
                throw new Error(
                    `Ya existe otro producto o servicio activo con el nombre "${duplicado.item.Nombre}" (ID: #${duplicado.item.IdItem}).`
                );
            }
        }

        // Si se actualiza la categoría, verificar que exista
        if (sanitized.IdCategoria) {
            const catCheck = await pool.query('SELECT 1 FROM categorias WHERE id_categoria = $1', [sanitized.IdCategoria]);
            if (catCheck.rowCount === 0) throw new Error("La categoría especificada no existe.");
        }

        const mapaCampos = {
            'Nombre': 'nombre',
            'Descripcion': 'descripcion',
            'IdCategoria': 'id_categoria',
            'PrecioVenta': 'precio_venta',
            'CostoReferencia': 'costo_referencia',
            'EsServicio': 'es_servicio',
            'StockActual': 'stock_actual',
            'StockMinimo': 'stock_minimo',
            'CompatibilidadMarca': 'compatibilidad_marca',
            'TipoChip': 'tipo_chip',
            'Frecuencia': 'frecuencia',
            'ImagenUrl': 'imagen_url',
            'CodigoUbicacion': 'codigo_ubicacion',
            'AlertaStock': 'alerta_stock',
            'Activo': 'activo',
            'IdItemRefaccion': 'id_item_refaccion',
            'CantidadRefaccion': 'cantidad_refaccion',
            'CodigoBarras': 'codigo_barras'
        };

        const columnas = [];
        const valores = [];
        let contador = 1;

        for (const [campoFront, campoBD] of Object.entries(mapaCampos)) {
            if (sanitized[campoFront] !== undefined) {
                columnas.push(`${campoBD} = $${contador}`);
                valores.push(sanitized[campoFront]);
                contador++;
            }
        }

        if (columnas.length === 0) {
            throw new Error("No hay campos válidos para actualizar.");
        }

        valores.push(idItem); 

        try {
            await ensureSchemaColumns();
            const query = `UPDATE items SET ${columnas.join(", ")} WHERE id_item = $${contador} RETURNING *`;
            const { rowCount, rows } = await pool.query(query, valores);

            if (rowCount === 0) throw new Error("Item no encontrado.");

            return this._mapRowToModel(rows[0]);

        } catch (err) {
            if (err?.code === "23505") {
                const dupErr = new Error(
                    sanitized.CodigoBarras
                        ? `Ya existe otro artículo con el código de barras "${sanitized.CodigoBarras}".`
                        : "Ya existe otro artículo con ese código de barras."
                );
                dupErr.status = 409;
                throw dupErr;
            }
            console.error("Error actualizando item: ", err.message);
            throw err;
        }
    }

    async deleteItem(id) {
        try {
            
            const query = "UPDATE items SET activo = FALSE WHERE id_item = $1 RETURNING id_item";
            
            const { rowCount } = await pool.query(query, [id]);
            
            if (rowCount === 0) throw new Error("Item no encontrado.");
            
            return { message: "Item desactivado correctamente (Borrado lógico)" };

        } catch (err) {
            console.error("Error desactivando item: ", err.message);
            throw err;
        }
    }

    async setImagenUrl(idItem, imagenUrl) {
        try {
            const query = `UPDATE items SET imagen_url = $1 WHERE id_item = $2 RETURNING *`;
            const { rowCount, rows } = await pool.query(query, [imagenUrl, idItem]);
            if (rowCount === 0) throw new Error("Item no encontrado.");
            return this._mapRowToModel(rows[0]);
        } catch (err) {
            console.error("Error actualizando imagen del item: ", err.message);
            throw err;
        }
    }

}

module.exports = new ItemsService();