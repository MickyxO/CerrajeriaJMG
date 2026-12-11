const pool = require("../../config/db");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const {
    sqlTextoNormalizadoTrgm,
    sqlTextoNormalizadoSimple,
    sqlNombreNormalizadoTrgm,
    sqlNombreNormalizadoSimple,
    normalizarTextoBusqueda,
} = require("../../utils/busquedaRefacciones");

const LIMITE_DEFECTO = 30;
const LIMITE_MAXIMO = 100;
const MAX_LARGO_Q = 100;
const MAX_TOKENS = 8;
const DIAS_FRECUENTES = 365;

// Estrategias de búsqueda según las extensiones disponibles en la BD.
const ESTRATEGIA_TRIGRAM = "trigram";
const ESTRATEGIA_SIMPLE = "simple";

// Columnas con el mismo formato que usa getPosCatalogo (items.service.js) para el catálogo del POS.
const COLUMNAS_ARTICULO = `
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
    i.alerta_stock,
    i.id_item_refaccion,
    i.cantidad_refaccion,
    c.nombre AS nombre_categoria,
    c.clasificacion AS clasificacion_categoria,
    c.imagen_url AS imagen_categoria`;

let estrategiaCache = null;

function crearError(mensaje, status = 400) {
    const err = new Error(mensaje);
    err.status = status;
    return err;
}

function mapearArticulo(row) {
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
        AlertaStock: row.alerta_stock,
        IdItemRefaccion: row.id_item_refaccion,
        CantidadRefaccion: row.cantidad_refaccion || 1,
        NombreRefaccionVinculada: null,
        StockRefaccionVinculada: null,
        UbicacionRefaccionVinculada: null,
        // Campos propios de la búsqueda de refacciones
        Relevancia: row.relevancia != null ? Number(row.relevancia) : null,
        VecesJuntos: row.veces_juntos != null ? Number(row.veces_juntos) : 0,
        Frecuente: Boolean(row.es_frecuente),
        Vinculada: Boolean(row.es_vinculada),
    };
}

function parsearEnteroPositivo(valor, nombre) {
    const n = Number(valor);
    if (!Number.isInteger(n) || n <= 0) {
        throw crearError(`${nombre} debe ser un entero positivo`);
    }
    return n;
}

function parsearLimite(valor) {
    if (valor === undefined || valor === null || valor === "") return LIMITE_DEFECTO;
    const n = Number(valor);
    if (!Number.isInteger(n) || n <= 0) {
        throw crearError("limit debe ser un entero positivo");
    }
    return Math.min(n, LIMITE_MAXIMO);
}

// Detecta (y cachea) qué extensiones hay. Si la detección falla se usa el respaldo sin cachearlo.
async function detectarEstrategia() {
    if (estrategiaCache) return estrategiaCache;
    try {
        const res = await pool.query(
            `SELECT extname AS nombre FROM pg_extension WHERE extname IN ('pg_trgm', 'unaccent')
             UNION ALL
             SELECT 'f_unaccent' AS nombre FROM pg_proc WHERE proname = 'f_unaccent'`
        );
        const nombres = new Set((res.rows || []).map((r) => r.nombre));
        estrategiaCache =
            nombres.has("pg_trgm") && nombres.has("unaccent") && nombres.has("f_unaccent")
                ? ESTRATEGIA_TRIGRAM
                : ESTRATEGIA_SIMPLE;
        return estrategiaCache;
    } catch (err) {
        console.warn("⚠️ No se pudo detectar pg_trgm/unaccent, se usa búsqueda simple:", err.message);
        return ESTRATEGIA_SIMPLE;
    }
}

// Subconsulta de co-ocurrencia: artículos físicos vendidos en las mismas ventas vigentes que el servicio.
function sqlCoocurrencia(paramServicio) {
    return `
        SELECT d2.id_item, COUNT(DISTINCT v.id_venta) AS veces
        FROM detalle_ventas d1
        INNER JOIN ventas v ON v.id_venta = d1.id_venta
        INNER JOIN detalle_ventas d2 ON d2.id_venta = d1.id_venta AND d2.id_item <> d1.id_item
        INNER JOIN items ri ON ri.id_item = d2.id_item AND ri.es_servicio = FALSE
        WHERE d1.id_item = ${paramServicio}
          AND ${sqlVentaVigente("v")}
          AND v.fecha_venta >= timezone('UTC', now()) - INTERVAL '${DIAS_FRECUENTES} days'
        GROUP BY d2.id_item`;
}

// Arma la consulta de búsqueda. `tokens` ya viene normalizado (minúsculas, sin acentos).
function construirBusqueda({ estrategia, tokens, qNormalizado, idServicio, limit }) {
    const params = [];
    const agregar = (v) => {
        params.push(v);
        return `$${params.length}`;
    };

    const texto = estrategia === ESTRATEGIA_TRIGRAM ? sqlTextoNormalizadoTrgm("i") : sqlTextoNormalizadoSimple("i");
    const nombre =
        estrategia === ESTRATEGIA_TRIGRAM
            ? sqlNombreNormalizadoTrgm("i")
            : sqlNombreNormalizadoSimple("i");

    // Puntos por palabra: contiene la palabra, empieza una palabra con ella, es palabra completa.
    const puntosPalabras = [];
    const condicionesAny = [];
    const condicionesTolerancia = [];
    for (const token of tokens) {
        const pTexto = agregar(token);
        const pPrefijo = agregar(`\\m${token}`);
        const pCompleta = agregar(`\\m${token}\\M`);
        puntosPalabras.push(
            `(CASE WHEN position(${pTexto} in ${texto}) > 0 THEN 1.0 ELSE 0 END)`,
            `(CASE WHEN ${texto} ~ ${pPrefijo} THEN 0.5 ELSE 0 END)`,
            `(CASE WHEN ${texto} ~ ${pCompleta} THEN 0.5 ELSE 0 END)`
        );
        condicionesAny.push(`position(${pTexto} in ${texto}) > 0`);
        if (estrategia === ESTRATEGIA_TRIGRAM && token.length >= 3) {
            condicionesTolerancia.push(`word_similarity(${pTexto}, ${texto}) >= 0.35`);
        }
    }
    const puntosSql = puntosPalabras.join(" + ");

    let similitudSql = "0";
    if (estrategia === ESTRATEGIA_TRIGRAM) {
        const pQ = agregar(qNormalizado);
        similitudSql = `(GREATEST(similarity(${texto}, ${pQ}), word_similarity(${pQ}, ${texto})) * 3)`;
        // Umbral bajo para tolerar errores de dedo.
        condicionesTolerancia.push(`similarity(${texto}, ${pQ}) >= 0.15`, `word_similarity(${pQ}, ${texto}) >= 0.3`);
    }

    // Bonus por nombre que empieza con la búsqueda completa.
    const pInicio = agregar(`${qNormalizado}%`);
    const bonusInicio = `(CASE WHEN ${nombre} LIKE ${pInicio} THEN 1.0 ELSE 0 END)`;

    // Frecuentes del servicio (pequeño bonus) y refacción vinculada.
    let joinFrecuentes = "";
    let bonusServicio = "0";
    let columnasServicio = ", FALSE AS es_frecuente, FALSE AS es_vinculada, 0 AS veces_juntos";
    if (idServicio) {
        const pServ = agregar(idServicio);
        joinFrecuentes = `
            LEFT JOIN (${sqlCoocurrencia(pServ)}) fr ON fr.id_item = i.id_item
            LEFT JOIN items srv ON srv.id_item = ${pServ}`;
        bonusServicio = `(CASE WHEN fr.id_item IS NOT NULL THEN 0.6 ELSE 0 END) + (CASE WHEN srv.id_item_refaccion = i.id_item THEN 1.0 ELSE 0 END)`;
        columnasServicio = `, (fr.id_item IS NOT NULL) AS es_frecuente, (srv.id_item_refaccion = i.id_item) AS es_vinculada, COALESCE(fr.veces, 0) AS veces_juntos`;
    }

    // Una coincidencia por id exacto cuando la búsqueda es numérica.
    let condicionId = "";
    let bonusId = "0";
    if (/^\d+$/.test(qNormalizado) && qNormalizado.length <= 9) {
        const pId = agregar(Number(qNormalizado));
        condicionId = `i.id_item = ${pId}`;
        bonusId = `(CASE WHEN i.id_item = ${pId} THEN 5.0 ELSE 0 END)`;
    }

    const condiciones = [...condicionesAny, ...condicionesTolerancia, ...(condicionId ? [condicionId] : [])];
    const pLimit = agregar(limit);

    const sql = `
        SELECT ${COLUMNAS_ARTICULO},
               (${puntosSql} + ${similitudSql} + ${bonusInicio} + ${bonusServicio} + ${bonusId}) AS relevancia
               ${columnasServicio}
        FROM items i
        INNER JOIN categorias c ON c.id_categoria = i.id_categoria
        ${joinFrecuentes}
        WHERE i.activo = TRUE
          AND i.es_servicio = FALSE
          AND (${condiciones.join(" OR ")})
        ORDER BY relevancia DESC, i.nombre ASC
        LIMIT ${pLimit}`;

    return { sql, params };
}

class RefaccionesService {
    // Solo para pruebas: olvida la estrategia detectada.
    _reiniciarCache() {
        estrategiaCache = null;
    }

    async getEstrategia() {
        return detectarEstrategia();
    }

    // Refacciones frecuentes de un servicio: primero la vinculada, luego las que más se venden junto con él.
    async getFrecuentes({ idServicio, limit } = {}) {
        const servicioId = parsearEnteroPositivo(idServicio, "idServicio");
        const limite = parsearLimite(limit);

        const vinculadaRes = await pool.query(
            `SELECT ${COLUMNAS_ARTICULO}, TRUE AS es_vinculada, FALSE AS es_frecuente, 0 AS veces_juntos
             FROM items s
             INNER JOIN items i ON i.id_item = s.id_item_refaccion
             INNER JOIN categorias c ON c.id_categoria = i.id_categoria
             WHERE s.id_item = $1 AND i.activo = TRUE AND i.es_servicio = FALSE`,
            [servicioId]
        );
        const resultado = (vinculadaRes.rows || []).slice(0, 1).map(mapearArticulo);
        const idVinculada = resultado.length ? resultado[0].IdItem : null;

        if (resultado.length < limite) {
            const coRes = await pool.query(
                `SELECT ${COLUMNAS_ARTICULO}, FALSE AS es_vinculada, TRUE AS es_frecuente, fr.veces AS veces_juntos
                 FROM (${sqlCoocurrencia("$1")}) fr
                 INNER JOIN items i ON i.id_item = fr.id_item
                 INNER JOIN categorias c ON c.id_categoria = i.id_categoria
                 WHERE i.activo = TRUE AND i.es_servicio = FALSE AND i.id_item <> COALESCE($2, 0)
                 ORDER BY fr.veces DESC, i.nombre ASC
                 LIMIT $3`,
                [servicioId, idVinculada, limite - resultado.length]
            );
            const vistos = new Set(resultado.map((r) => r.IdItem));
            for (const row of coRes.rows || []) {
                const art = mapearArticulo(row);
                if (!vistos.has(art.IdItem)) {
                    vistos.add(art.IdItem);
                    resultado.push(art);
                }
            }
        }

        return resultado.slice(0, limite);
    }

    // Búsqueda tolerante de refacciones (artículos activos que no son servicio).
    async buscar({ q, idServicio, limit } = {}) {
        const limite = parsearLimite(limit);
        const servicioId =
            idServicio === undefined || idServicio === null || idServicio === ""
                ? null
                : parsearEnteroPositivo(idServicio, "idServicio");

        const qCrudo = String(q ?? "").trim().slice(0, MAX_LARGO_Q);
        const qNormalizado = normalizarTextoBusqueda(qCrudo);

        // Sin texto: si hay servicio se devuelven sus frecuentes.
        if (!qCrudo) {
            return servicioId ? this.getFrecuentes({ idServicio: servicioId, limit: limite }) : [];
        }
        if (!qNormalizado) {
            return [];
        }

        const tokens = [...new Set(qNormalizado.split(" ").filter(Boolean))].slice(0, MAX_TOKENS);
        const estrategia = await detectarEstrategia();

        const ejecutar = async (est) => {
            const { sql, params } = construirBusqueda({
                estrategia: est,
                tokens,
                qNormalizado,
                idServicio: servicioId,
                limit: limite,
            });
            const res = await pool.query(sql, params);
            return (res.rows || []).map(mapearArticulo);
        };

        try {
            return await ejecutar(estrategia);
        } catch (err) {
            if (estrategia === ESTRATEGIA_TRIGRAM) {
                // Las extensiones/función ya no responden: se degrada al respaldo.
                console.warn("⚠️ Búsqueda trigram falló, se usa búsqueda simple:", err.message);
                estrategiaCache = ESTRATEGIA_SIMPLE;
                return ejecutar(ESTRATEGIA_SIMPLE);
            }
            throw err;
        }
    }
}

module.exports = new RefaccionesService();
module.exports.ESTRATEGIA_TRIGRAM = ESTRATEGIA_TRIGRAM;
module.exports.ESTRATEGIA_SIMPLE = ESTRATEGIA_SIMPLE;
