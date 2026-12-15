const pool = require("../../config/db");
const { generarCodigoInterno } = require("../../utils/codigoInterno");

class CodigosBarrasService {
    /**
     * Asigna códigos de barras internos EAN-13 solo a productos físicos activos
     * que aún no tienen código. Nunca reemplaza uno existente.
     *
     * @param {{ idsItems?: number[] | null, todos?: boolean }} opciones
     * @returns {Promise<{ generados: Array<{ IdItem: number, CodigoBarras: string }>, omitidos: Array<{ IdItem: number, Motivo: string }> }>}
     */
    async generarCodigosBarras({ idsItems = null, todos = false } = {}) {
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const omitidos = [];
            const candidatos = [];

            if (Array.isArray(idsItems)) {
                const { rows } = await client.query(
                    `SELECT id_item, activo, es_servicio, codigo_barras
                     FROM items
                     WHERE id_item = ANY($1::int[])`,
                    [idsItems]
                );

                const porId = new Map();
                for (const row of rows) {
                    porId.set(Number(row.id_item), row);
                }

                for (const idRaw of idsItems) {
                    const id = Number(idRaw);
                    const row = porId.get(id);

                    if (!row) {
                        omitidos.push({ IdItem: id, Motivo: "no existe" });
                        continue;
                    }
                    if (!row.activo) {
                        omitidos.push({ IdItem: id, Motivo: "inactivo" });
                        continue;
                    }
                    if (Boolean(row.es_servicio)) {
                        omitidos.push({ IdItem: id, Motivo: "es servicio" });
                        continue;
                    }
                    if (row.codigo_barras && String(row.codigo_barras).trim() !== "") {
                        omitidos.push({ IdItem: id, Motivo: "ya tiene código" });
                        continue;
                    }

                    candidatos.push({
                        idItem: id,
                        codigo: generarCodigoInterno(id),
                    });
                }
            } else if (todos === true) {
                const { rows } = await client.query(
                    `SELECT id_item
                     FROM items
                     WHERE activo = TRUE
                       AND COALESCE(es_servicio, FALSE) = FALSE
                       AND (codigo_barras IS NULL OR TRIM(codigo_barras) = '')
                     ORDER BY id_item ASC`
                );

                for (const row of rows) {
                    const id = Number(row.id_item);
                    candidatos.push({
                        idItem: id,
                        codigo: generarCodigoInterno(id),
                    });
                }
            }

            let paraActualizar = candidatos;

            if (candidatos.length > 0) {
                const codigosBuscados = candidatos.map((c) => c.codigo);
                const { rows: ocupadosRows } = await client.query(
                    `SELECT id_item, codigo_barras
                     FROM items
                     WHERE codigo_barras = ANY($1::text[])`,
                    [codigosBuscados]
                );

                const codigosOcupados = new Set(
                    (ocupadosRows || [])
                        .map((r) => (r.codigo_barras ? String(r.codigo_barras).trim() : ""))
                        .filter(Boolean)
                );

                if (codigosOcupados.size > 0) {
                    paraActualizar = [];
                    for (const c of candidatos) {
                        if (codigosOcupados.has(c.codigo)) {
                            omitidos.push({ IdItem: c.idItem, Motivo: "código ocupado por otro artículo" });
                        } else {
                            paraActualizar.push(c);
                        }
                    }
                }
            }

            let generados = [];
            if (paraActualizar.length > 0) {
                const idsParaUpdate = paraActualizar.map((c) => c.idItem);
                const codigosParaUpdate = paraActualizar.map((c) => c.codigo);

                const { rows: updatedRows } = await client.query(
                    `UPDATE items AS i
                     SET codigo_barras = v.codigo
                     FROM unnest($1::int[], $2::text[]) AS v(id_item, codigo)
                     WHERE i.id_item = v.id_item
                       AND i.activo = TRUE
                       AND COALESCE(i.es_servicio, FALSE) = FALSE
                       AND (i.codigo_barras IS NULL OR TRIM(i.codigo_barras) = '')
                     RETURNING i.id_item, i.codigo_barras`,
                    [idsParaUpdate, codigosParaUpdate]
                );

                const actualizadosSet = new Set();
                generados = (updatedRows || []).map((r) => {
                    const idActualizado = Number(r.id_item);
                    actualizadosSet.add(idActualizado);
                    return {
                        IdItem: idActualizado,
                        CodigoBarras: r.codigo_barras,
                    };
                });

                if (Array.isArray(idsItems)) {
                    for (const c of paraActualizar) {
                        if (!actualizadosSet.has(c.idItem)) {
                            omitidos.push({ IdItem: c.idItem, Motivo: "ya tiene código" });
                        }
                    }
                }
            }

            await client.query("COMMIT");
            return { generados, omitidos };
        } catch (err) {
            try {
                await client.query("ROLLBACK");
            } catch {
                // Ignorar error secundario de ROLLBACK
            }
            if (err?.code === "23505") {
                const dupErr = new Error(
                    "Uno de los códigos generados ya fue asignado a otro artículo al mismo tiempo. Intenta de nuevo."
                );
                dupErr.status = 409;
                throw dupErr;
            }
            throw err;
        } finally {
            client.release();
        }
    }
}

module.exports = new CodigosBarrasService();
