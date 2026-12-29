const pool = require("../../config/db");
const Categoria = require("../../models/categoria/categoria.model");

let ensureCategoriaSchemaPromise = null;

const PATRON_CLAVE_SIMBOLO = /^[a-z0-9-]+$/;
const MAX_PG_INT = 2147483647;

function leerCampoOpcional(obj, claves) {
    if (!obj || typeof obj !== "object") return undefined;
    for (const clave of claves) {
        if (Object.prototype.hasOwnProperty.call(obj, clave) && obj[clave] !== undefined) {
            return obj[clave];
        }
    }
    return undefined;
}

function normalizarClave(valor, maxLen, mensajeError) {
    if (valor === null) return null;
    if (typeof valor !== "string") {
        const error = new Error(mensajeError);
        error.status = 400;
        throw error;
    }
    const limpio = valor.trim();
    if (limpio === "") return null;
    if (limpio.length > maxLen || !PATRON_CLAVE_SIMBOLO.test(limpio)) {
        const error = new Error(mensajeError);
        error.status = 400;
        throw error;
    }
    return limpio;
}

async function ensureCategoriaSchema() {
    if (!ensureCategoriaSchemaPromise) {
        ensureCategoriaSchemaPromise = pool.query(
            "ALTER TABLE categorias ADD COLUMN IF NOT EXISTS imagen_url TEXT, ADD COLUMN IF NOT EXISTS icono VARCHAR(40), ADD COLUMN IF NOT EXISTS color_icono VARCHAR(20)"
        );
    }
    await ensureCategoriaSchemaPromise;
}

class CategoriaService {

    _mapRowToModel(row) {
        return new Categoria(
            row.id_categoria,
            row.nombre,
            row.clasificacion,
            row.imagen_url ?? null,
            row.icono ?? null,
            row.color_icono ?? null
        );
    }

    async getAllCategoria() {
        try {
            await ensureCategoriaSchema();
            const { rows } = await pool.query("SELECT * FROM categorias ORDER BY id_categoria ASC");
            
            // Mapeamos snake_case (BD) a PascalCase (Modelo)
            return rows.map(row => this._mapRowToModel(row));
        } catch (err) {
            console.error("Error obteniendo categorias: ", err.message);
            throw err;
        }
    }

    async getCategoriaNombre(NombreC) {
        try {
            await ensureCategoriaSchema();

            const termino = (NombreC || '').toString().trim();
            if (!termino) return null;

            // Búsqueda parcial (case-insensitive)
            const { rows } = await pool.query(
                "SELECT * FROM categorias WHERE nombre ILIKE $1 ORDER BY id_categoria ASC",
                [`%${termino}%`]
            );
            
            if (rows.length === 0) return null;
            
            // Si hay resultados, los mapeamos
            return rows.map(row => this._mapRowToModel(row));
        } catch (err) {
            console.error("Error obteniendo categorias por nombre: ", err.message);
            throw err;
        }
    }

    async postCategoria(nombre, clasificacion, imagenUrl = undefined, opciones = {}) {
        if (!nombre) {
            const error = new Error("El nombre de la categoria es obligatorio.");
            error.status = 400;
            throw error;
        }

        const iconoRaw = leerCampoOpcional(opciones, ["Icono", "icono"]);
        const colorIconoRaw = leerCampoOpcional(opciones, ["ColorIcono", "colorIcono", "color_icono"]);

        const icono = iconoRaw === undefined
            ? undefined
            : normalizarClave(iconoRaw, 40, "El símbolo de la categoría no es válido.");
        const colorIcono = colorIconoRaw === undefined
            ? undefined
            : normalizarClave(colorIconoRaw, 20, "El color de la categoría no es válido.");

        try {
            await ensureCategoriaSchema();

            const columnas = ["nombre"];
            const values = [nombre];

            // `clasificacion` en BD es NOT NULL, pero tiene DEFAULT. Si no mandan nada, usamos DEFAULT.
            const hasClasificacion = clasificacion !== undefined && clasificacion !== null && String(clasificacion).trim() !== '';
            if (hasClasificacion) {
                columnas.push("clasificacion");
                values.push(clasificacion);
            }

            if (imagenUrl !== undefined) {
                columnas.push("imagen_url");
                values.push(imagenUrl ?? null);
            }

            if (icono !== undefined) {
                columnas.push("icono");
                values.push(icono);
            }

            if (colorIcono !== undefined) {
                columnas.push("color_icono");
                values.push(colorIcono);
            }

            const placeholders = values.map((_, i) => `$${i + 1}`).join(", ");
            const query = `INSERT INTO categorias (${columnas.join(", ")}) VALUES (${placeholders}) RETURNING id_categoria`;

            const { rows } = await pool.query(query, values);

            return rows[0].id_categoria;
        } catch (err) {
            if (err && err.code === "23505") {
                const dup = new Error("Ya existe una categoría con ese nombre.");
                dup.status = 409;
                throw dup;
            }
            console.error("Error al registrar una nueva categoria: ", err.message);
            throw err;
        }
    }

    async getCategoryByClassification(clasificacion) {
        try {
            await ensureCategoriaSchema();
            const termino = (clasificacion || '').toString().trim();
            if (!termino) return null;

            const { rows } = await pool.query(
                "SELECT * FROM categorias WHERE clasificacion ILIKE $1 ORDER BY id_categoria ASC",
                [`%${termino}%`]
            );
            return rows.map(row => this._mapRowToModel(row));
        } catch (err) {
            console.error("Error obteniendo categorias por clasificación: ", err.message);
            throw err;
        }
    }

    async updateCategoria(id, cuerpo) {
        const idNum = Number(id);
        if (!Number.isInteger(idNum) || idNum <= 0 || idNum > MAX_PG_INT) {
            const error = new Error("ID de categoría inválido.");
            error.status = 400;
            throw error;
        }

        const nombre = leerCampoOpcional(cuerpo, ["NombreCategoria", "nombreCategoria", "Nombre", "nombre"]);
        const clasificacion = leerCampoOpcional(cuerpo, ["Clasificacion", "clasificacion"]);
        const imagenUrl = leerCampoOpcional(cuerpo, ["ImagenUrl", "imagenUrl", "imagen_url"]);
        const iconoRaw = leerCampoOpcional(cuerpo, ["Icono", "icono"]);
        const colorIconoRaw = leerCampoOpcional(cuerpo, ["ColorIcono", "colorIcono", "color_icono"]);

        const icono = iconoRaw === undefined
            ? undefined
            : normalizarClave(iconoRaw, 40, "El símbolo de la categoría no es válido.");
        const colorIcono = colorIconoRaw === undefined
            ? undefined
            : normalizarClave(colorIconoRaw, 20, "El color de la categoría no es válido.");

        const sets = [];
        const values = [];
        let idx = 1;

        if (nombre !== undefined) {
            if (nombre === null || String(nombre).trim() === '') {
                const error = new Error("El nombre es obligatorio para actualizar.");
                error.status = 400;
                throw error;
            }
            sets.push(`nombre = $${idx++}`);
            values.push(nombre);
        }

        if (clasificacion !== undefined) {
            if (clasificacion === null || String(clasificacion).trim() === '') {
                const error = new Error("La clasificación no puede ser vacía.");
                error.status = 400;
                throw error;
            }
            sets.push(`clasificacion = $${idx++}`);
            values.push(clasificacion);
        }

        if (imagenUrl !== undefined) {
            sets.push(`imagen_url = $${idx++}`);
            values.push(imagenUrl === null ? null : String(imagenUrl).trim() || null);
        }

        if (icono !== undefined) {
            sets.push(`icono = $${idx++}`);
            values.push(icono);
        }

        if (colorIcono !== undefined) {
            sets.push(`color_icono = $${idx++}`);
            values.push(colorIcono);
        }

        if (sets.length === 0) {
            const error = new Error("No hay campos válidos para actualizar.");
            error.status = 400;
            throw error;
        }

        await ensureCategoriaSchema();

        try {
            const query = `UPDATE categorias SET ${sets.join(", ")} WHERE id_categoria = $${idx} RETURNING *`;
            values.push(idNum);

            const { rowCount, rows } = await pool.query(query, values);

            if (rowCount === 0) return null;

            return this._mapRowToModel(rows[0]);
        } catch (err) {
            if (err && err.code === "23505") {
                const dup = new Error("Ya existe una categoría con ese nombre.");
                dup.status = 409;
                throw dup;
            }
            console.error("Error al actualizar la categoria: ", err.message);
            throw err;
        }
    }

    async deleteCategoria(id) {
        try {
            await ensureCategoriaSchema();
            // VALIDACIÓN: Verificamos en la tabla 'items' (antes producto)
            const queryCheck = "SELECT 1 FROM items WHERE id_categoria = $1 LIMIT 1";
            const { rowCount: hayItems } = await pool.query(queryCheck, [id]);

            if (hayItems > 0) {
                const error = new Error("Imposible borrar la categoria, hay items/productos relacionados.");
                error.status = 400;
                throw error;
            } 
            
            // Si está libre, borramos
            const { rowCount } = await pool.query("DELETE FROM categorias WHERE id_categoria = $1", [id]);
            return { affectedRows: rowCount };
            
        } catch (err) {
            console.error("Error al eliminar la categoria: ", err.message);
            throw err;
        }
    }

    async getCategoriaById(id) {
        await ensureCategoriaSchema();
        const { rows } = await pool.query("SELECT * FROM categorias WHERE id_categoria = $1 LIMIT 1", [id]);
        if (rows.length === 0) return null;
        return this._mapRowToModel(rows[0]);
    }

    async setImagenUrl(idCategoria, imagenUrl) {
        await ensureCategoriaSchema();
        const { rowCount, rows } = await pool.query(
            "UPDATE categorias SET imagen_url = $1 WHERE id_categoria = $2 RETURNING *",
            [imagenUrl, idCategoria]
        );
        if (rowCount === 0) throw new Error("Categoría no encontrada.");
        return this._mapRowToModel(rows[0]);
    }
}

module.exports = new CategoriaService();