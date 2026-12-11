const pool = require("../../config/db");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const {
    sqlTextoNormalizadoTrgm,
    sqlTextoNormalizadoSimple,
    sqlNombreNormalizadoTrgm,
    sqlNombreNormalizadoSimple,
    normalizarTextoBusqueda,
} = require("../../utils/busquedaRefacciones");
const { parsearAnioOpcional } = require("../items/itemCompatibilidad.service");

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
    i.codigo_barras,
    i.alerta_stock,
    i.id_item_refaccion,
    i.cantidad_refaccion,
    c.nombre AS nombre_categoria,
    c.clasificacion AS clasificacion_categoria,
    c.imagen_url AS imagen_categoria,
    COALESCE(cmp.compatibilidades, '[]'::json) AS compatibilidades`;

const JOIN_COMPATIBILIDADES = `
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
    ) cmp ON cmp.id_item = i.id_item`;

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
        Compatibilidades: Array.isArray(row.compatibilidades) ? row.compatibilidades : [],
        TipoChip: row.tipo_chip,
        Frecuencia: row.frecuencia,
        ImagenUrl: row.imagen_url,
        CodigoUbicacion: row.codigo_ubicacion,
        CodigoBarras: row.codigo_barras || null,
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
        EsKit: Boolean(row.es_componente_kit),
        CantidadKit: row.cantidad_kit != null ? Number(row.cantidad_kit) : null,
        CompatibleVehiculo: Boolean(row.es_compatible),
        CoincidenciaCodigoBarras: Boolean(row.es_codigo_exacto),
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
function construirBusqueda({
    estrategia,
    tokens,
    qCrudo,
    qNormalizado,
    idServicio,
    marca,
    modelo,
    anio,
    limit,
}) {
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

    // Puntos por palabra y condiciones de texto (cuando hay consulta textual)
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
    const puntosSql = puntosPalabras.length > 0 ? puntosPalabras.join(" + ") : "0";

    let similitudSql = "0";
    if (estrategia === ESTRATEGIA_TRIGRAM && qNormalizado) {
        const pQ = agregar(qNormalizado);
        similitudSql = `(GREATEST(similarity(${texto}, ${pQ}), word_similarity(${pQ}, ${texto})) * 3)`;
        // Umbral bajo para tolerar errores de dedo.
        condicionesTolerancia.push(`similarity(${texto}, ${pQ}) >= 0.15`, `word_similarity(${pQ}, ${texto}) >= 0.3`);
    }

    // Bonus por nombre que empieza con la búsqueda completa.
    let bonusInicio = "0";
    if (qNormalizado) {
        const pInicio = agregar(`${qNormalizado}%`);
        bonusInicio = `(CASE WHEN ${nombre} LIKE ${pInicio} THEN 1.0 ELSE 0 END)`;
    }

    // Coincidencia exacta por código de barras (siempre primera)
    let condicionCodigo = "";
    let bonusCodigo = "0";
    let colCodigoExacto = "FALSE AS es_codigo_exacto";
    if (qCrudo) {
        const pCodigo = agregar(qCrudo);
        condicionCodigo = `i.codigo_barras = ${pCodigo}`;
        bonusCodigo = `(CASE WHEN i.codigo_barras = ${pCodigo} THEN 100.0 ELSE 0 END)`;
        colCodigoExacto = `(i.codigo_barras = ${pCodigo}) AS es_codigo_exacto`;
    }

    // Frecuentes del servicio (pequeño bonus) y refacción vinculada / componente del kit.
    let joinFrecuentes = "";
    let bonusServicio = "0";
    let columnasServicio = ", FALSE AS es_frecuente, FALSE AS es_vinculada, 0 AS veces_juntos";
    if (idServicio) {
        const pServ = agregar(idServicio);
        const esParteKitSql = `EXISTS (SELECT 1 FROM item_componentes ic_kit WHERE ic_kit.id_item_padre = ${pServ} AND ic_kit.id_item_hijo = i.id_item)`;
        joinFrecuentes = `
            LEFT JOIN (${sqlCoocurrencia(pServ)}) fr ON fr.id_item = i.id_item
            LEFT JOIN items srv ON srv.id_item = ${pServ}`;
        bonusServicio = `(CASE WHEN fr.id_item IS NOT NULL THEN 0.6 ELSE 0 END) + (CASE WHEN (srv.id_item_refaccion = i.id_item OR ${esParteKitSql}) THEN 1.0 ELSE 0 END)`;
        columnasServicio = `, (fr.id_item IS NOT NULL) AS es_frecuente, (srv.id_item_refaccion = i.id_item OR ${esParteKitSql}) AS es_vinculada, COALESCE(fr.veces, 0) AS veces_juntos`;
    }

    // Una coincidencia por id exacto cuando la búsqueda es numérica.
    let condicionId = "";
    let bonusId = "0";
    if (qNormalizado && /^\d+$/.test(qNormalizado) && qNormalizado.length <= 9) {
        const pId = agregar(Number(qNormalizado));
        condicionId = `i.id_item = ${pId}`;
        bonusId = `(CASE WHEN i.id_item = ${pId} THEN 5.0 ELSE 0 END)`;
    }

    // Filtro y bonus por compatibilidad vehicular (marca / modelo / año opcionales)
    const criteriosVeh = [];
    if (marca) {
        const pMarca = agregar(marca);
        criteriosVeh.push(`lower(TRIM(ic_v.marca)) = lower(${pMarca})`);
    }
    if (modelo) {
        const pModelo = agregar(modelo);
        const pModeloLike = agregar(`%${modelo}%`);
        criteriosVeh.push(
            `(ic_v.modelo IS NULL OR TRIM(ic_v.modelo) = '' OR lower(TRIM(ic_v.modelo)) = lower(${pModelo}) OR lower(ic_v.modelo) LIKE lower(${pModeloLike}))`
        );
    }
    if (anio !== null && anio !== undefined) {
        const pAnio = agregar(anio);
        criteriosVeh.push(
            `((ic_v.anio_desde IS NULL OR ic_v.anio_desde <= ${pAnio}) AND (ic_v.anio_hasta IS NULL OR ic_v.anio_hasta >= ${pAnio}))`
        );
    }

    let filtroVehiculoSql = "";
    let bonusVehiculo = "0";
    let colCompatible = "FALSE AS es_compatible";
    if (criteriosVeh.length > 0) {
        const esCompatibleSql = `EXISTS (SELECT 1 FROM item_compatibilidad ic_v WHERE ic_v.id_item = i.id_item AND ${criteriosVeh.join(" AND ")})`;
        const tieneCompatibilidadSql = `EXISTS (SELECT 1 FROM item_compatibilidad ic_any WHERE ic_any.id_item = i.id_item)`;
        // Filtra a artículos compatibles O sin compatibilidad registrada (los compatibles aparecen primero y con bonus).
        filtroVehiculoSql = `AND (${esCompatibleSql} OR NOT ${tieneCompatibilidadSql})`;
        bonusVehiculo = `(CASE WHEN ${esCompatibleSql} THEN 4.0 ELSE 0 END)`;
        colCompatible = `(${esCompatibleSql}) AS es_compatible`;
    }

    const condiciones = [
        ...condicionesAny,
        ...condicionesTolerancia,
        ...(condicionCodigo ? [condicionCodigo] : []),
        ...(condicionId ? [condicionId] : []),
    ];
    const filtroTextoSql = condiciones.length > 0 ? `AND (${condiciones.join(" OR ")})` : "";
    const pLimit = agregar(limit);

    const sql = `
        SELECT ${COLUMNAS_ARTICULO},
               (${puntosSql} + ${similitudSql} + ${bonusInicio} + ${bonusServicio} + ${bonusId} + ${bonusCodigo} + ${bonusVehiculo}) AS relevancia,
               ${colCodigoExacto},
               ${colCompatible}
               ${columnasServicio}
        FROM items i
        INNER JOIN categorias c ON c.id_categoria = i.id_categoria
        ${JOIN_COMPATIBILIDADES}
        ${joinFrecuentes}
        WHERE i.activo = TRUE
          AND i.es_servicio = FALSE
          ${filtroTextoSql}
          ${filtroVehiculoSql}
        ORDER BY es_codigo_exacto DESC, es_compatible DESC, relevancia DESC, i.nombre ASC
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

    // Refacciones frecuentes de un servicio: primero los componentes del kit (o la vinculada legada),
    // luego las que más se venden junto con él.
    async getFrecuentes({ idServicio, limit } = {}) {
        const servicioId = parsearEnteroPositivo(idServicio, "idServicio");
        const limite = parsearLimite(limit);

        // 1) Componentes del kit (item_componentes) ordenados por `orden`
        const kitRes = await pool.query(
            `SELECT ${COLUMNAS_ARTICULO}, TRUE AS es_vinculada, TRUE AS es_componente_kit, ic.cantidad AS cantidad_kit, FALSE AS es_frecuente, 0 AS veces_juntos
             FROM item_componentes ic
             INNER JOIN items i ON i.id_item = ic.id_item_hijo
             INNER JOIN categorias c ON c.id_categoria = i.id_categoria
             ${JOIN_COMPATIBILIDADES}
             WHERE ic.id_item_padre = $1 AND i.activo = TRUE AND i.es_servicio = FALSE
             ORDER BY ic.orden ASC, ic.id_item_componente ASC`,
            [servicioId]
        );

        let resultado = (kitRes.rows || []).slice(0, limite).map(mapearArticulo);

        // 2) Respaldo legado: si no hay filas en item_componentes, revisar items.id_item_refaccion
        if (resultado.length === 0) {
            const vinculadaRes = await pool.query(
                `SELECT ${COLUMNAS_ARTICULO}, TRUE AS es_vinculada, FALSE AS es_frecuente, 0 AS veces_juntos
                 FROM items s
                 INNER JOIN items i ON i.id_item = s.id_item_refaccion
                 INNER JOIN categorias c ON c.id_categoria = i.id_categoria
                 ${JOIN_COMPATIBILIDADES}
                 WHERE s.id_item = $1 AND i.activo = TRUE AND i.es_servicio = FALSE`,
                [servicioId]
            );
            resultado = (vinculadaRes.rows || []).slice(0, 1).map(mapearArticulo);
        }

        // 3) Co-ocurrencia en ventas vigentes excluyendo los ya incluidos
        if (resultado.length < limite) {
            let coRes;
            if (resultado.length <= 1) {
                const idVinculada = resultado.length ? resultado[0].IdItem : null;
                coRes = await pool.query(
                    `SELECT ${COLUMNAS_ARTICULO}, FALSE AS es_vinculada, TRUE AS es_frecuente, fr.veces AS veces_juntos
                     FROM (${sqlCoocurrencia("$1")}) fr
                     INNER JOIN items i ON i.id_item = fr.id_item
                     INNER JOIN categorias c ON c.id_categoria = i.id_categoria
                     ${JOIN_COMPATIBILIDADES}
                     WHERE i.activo = TRUE AND i.es_servicio = FALSE AND i.id_item <> COALESCE($2, 0)
                     ORDER BY fr.veces DESC, i.nombre ASC
                     LIMIT $3`,
                    [servicioId, idVinculada, limite - resultado.length]
                );
            } else {
                const idsKit = resultado.map((r) => r.IdItem);
                coRes = await pool.query(
                    `SELECT ${COLUMNAS_ARTICULO}, FALSE AS es_vinculada, TRUE AS es_frecuente, fr.veces AS veces_juntos
                     FROM (${sqlCoocurrencia("$1")}) fr
                     INNER JOIN items i ON i.id_item = fr.id_item
                     INNER JOIN categorias c ON c.id_categoria = i.id_categoria
                     ${JOIN_COMPATIBILIDADES}
                     WHERE i.activo = TRUE AND i.es_servicio = FALSE AND NOT (i.id_item = ANY($2::int[]))
                     ORDER BY fr.veces DESC, i.nombre ASC
                     LIMIT $3`,
                    [servicioId, idsKit, limite - resultado.length]
                );
            }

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
    // Acepta filtro opcional por vehículo (marca, modelo, anio) y prioriza coincidencia exacta de código de barras.
    async buscar({ q, idServicio, limit, marca, modelo, anio } = {}) {
        const limite = parsearLimite(limit);
        const servicioId =
            idServicio === undefined || idServicio === null || idServicio === ""
                ? null
                : parsearEnteroPositivo(idServicio, "idServicio");

        const marcaClean = String(marca ?? "").trim().slice(0, 80);
        const modeloClean = String(modelo ?? "").trim().slice(0, 80);
        const anioNum = parsearAnioOpcional(anio, "anio");
        const hayFiltroVehiculo = Boolean(marcaClean || modeloClean || anioNum !== null);

        const qCrudo = String(q ?? "").trim().slice(0, MAX_LARGO_Q);
        const qNormalizado = normalizarTextoBusqueda(qCrudo);

        // Sin texto ni filtro de vehículo: si hay servicio se devuelven sus frecuentes.
        if (!qCrudo && !hayFiltroVehiculo) {
            return servicioId ? this.getFrecuentes({ idServicio: servicioId, limit: limite }) : [];
        }
        // Si escribió solo símbolos y no hay filtro de vehículo, no consultar la BD.
        if (qCrudo && !qNormalizado && !hayFiltroVehiculo) {
            return [];
        }

        const tokens = qNormalizado
            ? [...new Set(qNormalizado.split(" ").filter(Boolean))].slice(0, MAX_TOKENS)
            : [];
        const estrategia = tokens.length > 0 ? await detectarEstrategia() : ESTRATEGIA_SIMPLE;

        const ejecutar = async (est) => {
            const { sql, params } = construirBusqueda({
                estrategia: est,
                tokens,
                qCrudo,
                qNormalizado,
                idServicio: servicioId,
                marca: marcaClean || null,
                modelo: modeloClean || null,
                anio: anioNum,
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
