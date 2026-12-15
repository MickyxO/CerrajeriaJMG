const ItemsService = require("../../services/items/items.service");
const CodigosBarrasService = require("../../services/items/codigosBarras.service");
const SesionService = require("../../services/auth/sesion.service");
const { MAX_ID_ITEM } = require("../../utils/codigoInterno");
const MAX_PG_INT = 2147483647;
const ItemComponentesService = require("../../services/items/itemComponentes.service");
const ItemCompatibilidadService = require("../../services/items/itemCompatibilidad.service");
const path = require("path");
const fs = require("fs");
const { ITEMS_UPLOAD_DIR, CATEGORIES_UPLOAD_DIR } = require("../../middlewares/upload");
const { descargarImagen } = require("../../services/imagenes/descargarImagen");
const { procesarImagen, eliminarMiniatura, regenerarFaltantes } = require("../../services/imagenes/miniaturas");

function parseBool(value) {
    if (value === true || value === false) return value;
    const s = String(value ?? "").trim().toLowerCase();
    return s === "1" || s === "true" || s === "yes" || s === "y";
}

async function safeUnlink(absPath) {
    try {
        await fs.promises.unlink(absPath);
        return true;
    } catch (e) {
        if (e && (e.code === "ENOENT" || e.code === "ENOTDIR")) return false;
        throw e;
    }
}

async function removeLocalImageFile(url) {
    if (!url || typeof url !== "string") return false;
    if (url.startsWith("/uploads/items/")) {
        const filename = url.split("/uploads/items/")[1] || "";
        const abs = path.resolve(ITEMS_UPLOAD_DIR, filename);
        if (abs.startsWith(ITEMS_UPLOAD_DIR)) {
            try {
                await eliminarMiniatura(abs);
                return await safeUnlink(abs);
            } catch (e) {
                console.warn("[upload] No se pudo borrar archivo de imagen física:", abs, e?.message);
            }
        }
    }
    return false;
}

class ItemsController {
    async getPosCatalog(req, res) {
        try {
            const includeItemsRaw = req.query?.incluyeItems;
            const includeServiciosRaw = req.query?.incluyeServicios;

            const incluyeItems = includeItemsRaw === undefined ? true : parseBool(includeItemsRaw);
            const incluyeServicios = includeServiciosRaw === undefined ? true : parseBool(includeServiciosRaw);

            const data = await ItemsService.getPosCatalogo({
                q: req.query?.q || "",
                idCategoria: req.query?.idCategoria || null,
                incluyeItems,
                incluyeServicios,
                soloConStock: parseBool(req.query?.soloConStock),
                limit: req.query?.limit,
            });

            return res.status(200).json(data);
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }

    async getAll(req, res) {
        try {
            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const items = await ItemsService.getAllItems({ incluyeInactivos });
            res.status(200).json(items);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async getByCategoria(req, res) {
        try {
            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const items = await ItemsService.getItemsPorCategoria(req.params.idCategoria, { incluyeInactivos });
            res.status(200).json(items);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async getByMarca(req, res) {
        try {
            const marca = req.params.marca ?? req.params.nombreMarca ?? req.params.idMarca;
            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const items = await ItemsService.getItemsPorMarca(marca, { incluyeInactivos });
            res.status(200).json(items);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async searchByNombre(req, res) {
        try {
            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const items = await ItemsService.getItemsPorNombreParcial(req.query.q || "", { incluyeInactivos });
            res.status(200).json(items);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async getByClasificacion(req, res) {
        try {
            const clasificacion = req.params.clasificacion ?? req.query.clasificacion ?? "";
            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const items = await ItemsService.getItemsPorClasificacion(clasificacion, { incluyeInactivos });
            res.status(200).json(items);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async getById(req, res) {
        try {
            const raw = req.params.id;
            const id = Number(raw);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }

            const incluyeInactivos = parseBool(req.query?.incluyeInactivos);
            const item = await ItemsService.getItemById(id, { incluyeInactivos });

            if (!item) {
                return res.status(404).json({ error: "Item no encontrado." });
            }

            return res.status(200).json(item);
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }

    async checkDuplicateNombre(req, res) {
        try {
            const nombre = req.query?.nombre;
            const excludeId = req.query?.excludeId;
            const result = await ItemsService.checkDuplicateNombre(nombre, excludeId);
            return res.status(200).json(result);
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }

    async create(req, res) {
        try {
            const insertId = await ItemsService.createItem(req.body);
            res.status(201).json({ message: "Item creado exitosamente", insertId });
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }

    async update(req, res) {
        try {
            const raw = req.params.id;
            const id = Number(raw);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }

            // Si se está cambiando o eliminando la imagen explícitamente (ej: ImagenUrl es null o diferente)
            if (req.body.ImagenUrl !== undefined) {
                const oldItem = await ItemsService.getItemById(id, { incluyeInactivos: true });
                if (oldItem && oldItem.ImagenUrl && oldItem.ImagenUrl !== req.body.ImagenUrl) {
                    await removeLocalImageFile(oldItem.ImagenUrl);
                }
            }

            const result = await ItemsService.updateItem(id, req.body);
            res.status(200).json({ message: "Item actualizado exitosamente", result });
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }

    async getPorCodigo(req, res) {
        try {
            const item = await ItemsService.getItemPorCodigo(req.params.codigo);
            if (!item) {
                return res.status(404).json({ error: "Código de barras no encontrado." });
            }
            return res.status(200).json(item);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async generarCodigosBarras(req, res) {
        try {
            const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : null;
            if (!body) {
                return res.status(400).json({ error: "El cuerpo de la solicitud debe ser un objeto JSON." });
            }

            const tieneIds = body.idsItems !== undefined;
            const tieneTodos = body.todos !== undefined;

            if (tieneIds === tieneTodos) {
                return res.status(400).json({
                    error: "Debes enviar exactamente una de las dos opciones: idsItems o todos: true.",
                });
            }

            if (tieneTodos) {
                if (body.todos !== true) {
                    return res.status(400).json({ error: "El campo todos debe ser true." });
                }
                if (!SesionService.esAdmin(req.user)) {
                    return res.status(403).json({
                        error: "Solo un administrador puede generar códigos para todos los productos.",
                        code: "FORBIDDEN",
                    });
                }
                const resultado = await CodigosBarrasService.generarCodigosBarras({ todos: true });
                return res.status(200).json(resultado);
            }

            const { idsItems } = body;
            if (!Array.isArray(idsItems) || idsItems.length < 1 || idsItems.length > 1000) {
                return res.status(400).json({
                    error: "idsItems debe ser un arreglo con entre 1 y 1000 identificadores.",
                });
            }

            const maxIdPermitido = Math.min(MAX_ID_ITEM, MAX_PG_INT);
            for (const id of idsItems) {
                if (typeof id !== "number" || !Number.isInteger(id) || id <= 0 || id > maxIdPermitido) {
                    return res.status(400).json({
                        error: `Todos los elementos de idsItems deben ser enteros positivos válidos (hasta ${maxIdPermitido}).`,
                    });
                }
            }

            if (new Set(idsItems).size !== idsItems.length) {
                return res.status(400).json({ error: "idsItems no debe contener identificadores repetidos." });
            }

            const resultado = await CodigosBarrasService.generarCodigosBarras({ idsItems });
            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async getComponentes(req, res) {
        try {
            const lista = await ItemComponentesService.getComponentes(req.params.id);
            return res.status(200).json(lista);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async putComponentes(req, res) {
        try {
            const lista = await ItemComponentesService.reemplazarComponentes(req.params.id, req.body);
            return res.status(200).json(lista);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async getCompatibilidad(req, res) {
        try {
            const lista = await ItemCompatibilidadService.getCompatibilidad(req.params.id);
            return res.status(200).json(lista);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async putCompatibilidad(req, res) {
        try {
            const lista = await ItemCompatibilidadService.reemplazarCompatibilidad(req.params.id, req.body);
            return res.status(200).json(lista);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async getMarcasVehiculos(req, res) {
        try {
            const marcas = await ItemCompatibilidadService.getMarcas();
            return res.status(200).json(marcas);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async getModelosVehiculos(req, res) {
        try {
            const modelos = await ItemCompatibilidadService.getModelos(req.query?.marca);
            return res.status(200).json(modelos);
        } catch (err) {
            return res.status(err.status || 500).json({ error: err.message });
        }
    }

    async delete(req, res) {
        try {
            const id = req.params.id;
            const result = await ItemsService.deleteItem(id);
            res.status(200).json({ message: "Item eliminado exitosamente", result });
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    }

    async uploadImagen(req, res) {
        try {
            const raw = req.params.id;
            const id = Number(raw);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }
            if (!req.file) {
                return res.status(400).json({ error: "No se recibió archivo de imagen." });
            }

            // Borrar imagen previa física si existía
            const oldItem = await ItemsService.getItemById(id, { incluyeInactivos: true });
            if (oldItem && oldItem.ImagenUrl) {
                await removeLocalImageFile(oldItem.ImagenUrl);
            }

            await procesarImagen(req.file.path);
            const imagenUrl = `/uploads/items/${req.file.filename}`;
            const result = await ItemsService.setImagenUrl(id, imagenUrl);

            res.status(200).json({ message: "Imagen actualizada correctamente", result });
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    }

    async uploadImagenDesdeUrl(req, res) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ error: "ID inválido." });
            }
            const oldItem = await ItemsService.getItemById(id, { incluyeInactivos: true });
            if (!oldItem) {
                return res.status(404).json({ error: "Item no encontrado." });
            }

            const filename = await descargarImagen(req.body?.url, ITEMS_UPLOAD_DIR);
            await procesarImagen(path.join(ITEMS_UPLOAD_DIR, filename));
            if (oldItem.ImagenUrl) {
                await removeLocalImageFile(oldItem.ImagenUrl);
            }
            const result = await ItemsService.setImagenUrl(id, `/uploads/items/${filename}`);
            return res.status(200).json({ message: "Imagen actualizada correctamente", result });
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

            const item = await ItemsService.getItemById(id, { incluyeInactivos: true });
            if (!item) {
                return res.status(404).json({ error: "Item no encontrado." });
            }

            let storageDeleted = false;
            if (item?.ImagenUrl) {
                storageDeleted = await removeLocalImageFile(item.ImagenUrl);
            }

            const result = await ItemsService.setImagenUrl(id, null);
            return res.status(200).json({ message: "Imagen eliminada correctamente", result, storageDeleted });
        } catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }
}

/**
 * Genera las miniaturas que falten de las imágenes ya existentes (items y categorías).
 * Idempotente: las que ya tienen miniatura se omiten.
 */
async function regenerarMiniaturas(req, res) {
    try {
        const resultado = await regenerarFaltantes([ITEMS_UPLOAD_DIR, CATEGORIES_UPLOAD_DIR]);
        return res.status(200).json({ message: "Miniaturas revisadas", ...resultado });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
}

const controller = new ItemsController();
controller.regenerarMiniaturas = regenerarMiniaturas;
module.exports = controller;