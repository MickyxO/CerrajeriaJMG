
const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const router = express.Router();
const CategoriaController = require("../../controllers/categoria/categoria.controller");
const { uploadCategoryImage } = require("../../middlewares/upload");

/**
 * @swagger
 * /getcategorias:
 *   get:
 *     tags:
 *       - Categoria
 *     summary: Retrieve all Categoria records
 *     responses:
 *       200:
 *         description: List of Categorias
 *       500:
 *          description: Internal error
 */
router.get("/getcategorias", requireAuth, CategoriaController.getAll);

/**
 * @swagger
 * /getcategoria/{nombre}:
 *   get:
 *     tags:
 *       - Categoria
 *     summary: Get Categoria records by name
 *     parameters:
 *       - in: path
 *         name: nombre
 *         required: true
 *         schema:
 *           type: string
 *         description: Name to filter by
 *     responses:
 *       200:
 *         description: List of Categoria records for given country
 *       404:
 *         description: No records found
 */
router.get("/getcategoria/:nombre", requireAuth, CategoriaController.getByName);

/**
 * @swagger
 * /getcategoriasclasificacion/{clasificacion}:
 *   get:
 *     tags:
 *       - Categoria
 *     summary: Obtener categorías por clasificación
 *     parameters:
 *       - in: path
 *         name: clasificacion
 *         required: true
 *         schema:
 *           type: string
 *         description: Clasificación a filtrar (ej. Automotriz)
 *     responses:
 *       200:
 *         description: Lista de categorías para esa clasificación
 *       404:
 *         description: No se encontraron categorías
 *       500:
 *         description: Error del servidor
 */
router.get("/getcategoriasclasificacion/:clasificacion", requireAuth, CategoriaController.getByClassification);

/**
 * @swagger
 * /postcategoria:
 *   post:
 *     tags:
 *       - Categoria
 *     summary: Create a new Categoria record
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nombreCategoria:
 *                 type: string
 *               clasificacion:
 *                 type: string
 *               icono:
 *                 type: string
 *                 nullable: true
 *                 description: Clave del símbolo elegido (solo minúsculas, dígitos y guiones; null para usar el sugerido)
 *               colorIcono:
 *                 type: string
 *                 nullable: true
 *                 description: Clave del color elegido (solo minúsculas, dígitos y guiones; null para usar el sugerido)
 *             example:
 *               nombreCategoria: "Llave Control"
 *               clasificacion: "Automotriz"
 *               icono: "control"
 *               colorIcono: "azul"
 *     responses:
 *       201:
 *         description: Categoria created successfully
 *       500:
 *         description: Server error
 */
router.post("/postcategoria", requireAuth, CategoriaController.create);

/**
 * @swagger
 * /putcategoria/{id}:
 *   put:
 *     tags:
 *       - Categoria
 *     summary: Actualiza una categoría existente
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría a actualizar
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               NombreCategoria:
 *                 type: string
 *               Clasificacion:
 *                 type: string
 *               Icono:
 *                 type: string
 *                 nullable: true
 *                 description: Clave del símbolo elegido (null o vacío para volver al sugerido)
 *               ColorIcono:
 *                 type: string
 *                 nullable: true
 *                 description: Clave del color elegido (null o vacío para volver al sugerido)
 *             example:
 *               NombreCategoria: "Llave Control"
 *               Clasificacion: "Automotriz"
 *               Icono: "control"
 *               ColorIcono: "azul"
 *     responses:
 *       200:
 *         description: Categoría actualizada correctamente
 *       400:
 *         description: Error de validación o datos inválidos
 *       500:
 *         description: Error del servidor
 */
router.put("/putcategoria/:id", requireAuth, CategoriaController.update);

router.put("/putcategoriaimagen/:id", requireAuth, uploadCategoryImage.single("imagen"),
	CategoriaController.uploadImagen
);

/**
 * @swagger
 * /putcategoriaimagenurl/{id}:
 *   put:
 *     tags:
 *       - Categoria
 *     summary: Descargar una imagen desde una URL y asignarla a una categoría
 *     description: El servidor descarga la imagen (JPG, PNG o WEBP, máx. 10 MB) y la guarda localmente.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               url:
 *                 type: string
 *     responses:
 *       200:
 *         description: Imagen actualizada correctamente
 *       400:
 *         description: URL inválida o el recurso no es una imagen permitida
 *       404:
 *         description: Categoría no encontrada
 */
router.put("/putcategoriaimagenurl/:id", requireAuth, CategoriaController.uploadImagenDesdeUrl);

router.delete("/deletecategoriaimagen/:id", requireAuth, CategoriaController.deleteImagen);

/**
 * @swagger
 * /deletecategoria/{id}:
 *   delete:
 *     tags:
 *       - Categoria
 *     summary: Elimina una categoría por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría a eliminar
 *     responses:
 *       200:
 *         description: Categoría eliminada correctamente
 *       400:
 *         description: No se puede eliminar, hay productos relacionados
 *       500:
 *         description: Error del servidor
 */
router.delete("/deletecategoria/:id", requireAuth, CategoriaController.delete);

module.exports = router;