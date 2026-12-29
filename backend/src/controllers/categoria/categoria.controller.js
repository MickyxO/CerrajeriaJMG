const CategoriaService = require("../../services/categoria/categoria.service");
const path = require("path");
const fs = require("fs");
const { CATEGORIES_UPLOAD_DIR } = require("../../middlewares/upload");
const { descargarImagen } = require("../../services/imagenes/descargarImagen");
const { procesarImagen, eliminarMiniatura } = require("../../services/imagenes/miniaturas");

async function safeUnlink(absPath) {
    try {
        await fs.promises.unlink(absPath);
        return true;
    } catch (e) {
        if (e && (e.code === "ENOENT" || e.code === "ENOTDIR")) return false;
        throw e;
    }
}

/** Borra del disco la imagen anterior de una categoría y su miniatura. Nunca lanza. */
async function borrarImagenAnterior(url) {
    if (!url || !String(url).startsWith("/uploads/categorias/")) return;
    const filename = String(url).split("/uploads/categorias/")[1] || "";
    const abs = path.resolve(CATEGORIES_UPLOAD_DIR, filename);
    if (!abs.startsWith(CATEGORIES_UPLOAD_DIR)) return;
    try {
        await eliminarMiniatura(abs);
        await safeUnlink(abs);
    } catch (e) {
        console.warn("[upload] No se pudo borrar la imagen anterior de la categoría:", e?.message);
    }
}

class CategoriaController {
    
    async getAll(req, res) {
        try {
            const categorias = await CategoriaService.getAllCategoria();
            res.status(200).json(categorias);
        } catch (err) {
             res.status(500).json({ error: err.message });
        }
    }

    async getByName(req, res) {
        try {
            const categorias = await CategoriaService.getCategoriaNombre(req.params.nombre);
            if (!categorias) {
                return res.status(404).json({ mensaje: "Categoría no encontrada" });
            }
            res.status(200).json(categorias);
        } catch (err) {
             res.status(500).json({ error: err.message });
        }
    }

    async create(req, res) {
        try {
            const body = req.body && typeof req.body === "object" ? req.body : {};
            const leer = (claves) => {
                for (const clave of claves) {
                    if (Object.prototype.hasOwnProperty.call(body, clave) && body[clave] !== undefined) {
                        return body[clave];
                    }
                }
                return undefined;
            };
            const nombreCategoria = leer(["nombreCategoria", "NombreCategoria", "Nombre", "nombre"]);
            const clasificacion = leer(["clasificacion", "Clasificacion"]);
            const imagenUrl = leer(["imagenUrl", "ImagenUrl", "imagen_url"]);
            const icono = leer(["Icono", "icono"]);
            const colorIcono = leer(["ColorIcono", "colorIcono", "color_icono"]);

            const id = await CategoriaService.postCategoria(nombreCategoria, clasificacion, imagenUrl, {
                icono,
                colorIcono,
            });
            res.status(201).json({ mensaje: "Categoría creada", id });
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }

    async getByClassification(req, res) {
        try {
            const clasificacion = req.params.clasificacion;
            const categorias = await CategoriaService.getCategoryByClassification(clasificacion);
            if (!categorias) {
                return res.status(404).json({ mensaje: "Categoría no encontrada" });
            }
            res.status(200).json(categorias);
        } catch (err) {
             res.status(500).json({ error: err.message });
        }   
    }

    async update(req, res) {
        try {
            const id = req.params.id;
            const result = await CategoriaService.updateCategoria(id, req.body);
            res.status(200).json({ mensaje: "Categoría actualizada", result });
        } catch (err) {
            const status = err.status || 500;
            res.status(status).json({ error: err.message });
        }
    }

    async delete(req, res) {
        try {
            const id = req.params.id;
            const result = await CategoriaService.deleteCategoria(id);
            res.status(200).json({ mensaje: "Categoría eliminada", result });
        } catch (err) {
            const status = err.status || 500;
            res.status(status).json({ error: err.message });
        }
    }

    async uploadImagen(req, res) {
        try {
            const id = req.params.id;
            if (!req.file) {
                return res.status(400).json({ error: "No se recibió archivo de imagen." });
            }

            const anterior = await CategoriaService.getCategoriaById(id).catch(() => null);
            await procesarImagen(req.file.path);
            await borrarImagenAnterior(anterior?.ImagenUrl);
            const imagenUrl = `/uploads/categorias/${req.file.filename}`;
            const result = await CategoriaService.setImagenUrl(id, imagenUrl);
            return res.status(200).json({ message: "Imagen de categoría actualizada correctamente", result });
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }

    async uploadImagenDesdeUrl(req, res) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }
            const categoria = await CategoriaService.getCategoriaById(id);
            if (!categoria) {
                return res.status(404).json({ error: "Categoría no encontrada." });
            }

            const filename = await descargarImagen(req.body?.url, CATEGORIES_UPLOAD_DIR);
            await procesarImagen(path.join(CATEGORIES_UPLOAD_DIR, filename));
            await borrarImagenAnterior(categoria.ImagenUrl);
            const result = await CategoriaService.setImagenUrl(id, `/uploads/categorias/${filename}`);
            return res.status(200).json({ message: "Imagen de categoría actualizada correctamente", result });
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async deleteImagen(req, res) {
        try {
            const raw = req.params.id;
            const id = Number(raw);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }

            const categoria = await CategoriaService.getCategoriaById(id);
            if (!categoria) {
                return res.status(404).json({ error: "Categoría no encontrada." });
            }

            const currentUrl = categoria?.ImagenUrl || null;
            let storageDeleted = false;
            let storageWarning = null;

            if (currentUrl && String(currentUrl).startsWith("/uploads/categorias/")) {
                const filename = String(currentUrl).split("/uploads/categorias/")[1] || "";
                const abs = path.resolve(CATEGORIES_UPLOAD_DIR, filename);
                if (abs.startsWith(CATEGORIES_UPLOAD_DIR)) {
                    try {
                        await eliminarMiniatura(abs);
                        storageDeleted = await safeUnlink(abs);
                    } catch (e) {
                        storageWarning = e?.message || "No se pudo eliminar el archivo local.";
                    }
                }
            }

            const result = await CategoriaService.setImagenUrl(id, null);
            return res.status(200).json({ message: "Imagen de categoría eliminada", result, storageDeleted, storageWarning });
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }
}

module.exports = new CategoriaController();
