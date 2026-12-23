const express = require("express");
const { requireAuth, requireAdmin } = require("../../middlewares/auth");
const router = express.Router();
const ItemsController = require("../../controllers/items/items.controller");
const { uploadItemImage } = require("../../middlewares/upload");

/**
 * @swagger
 * /getitems:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener todos los items activos
 *     responses:
 *       200:
 *         description: Lista de items
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getitems", requireAuth, ItemsController.getAll);

/**
 * @swagger
 * /pos/catalogo:
 *   get:
 *     tags:
 *       - Items
 *     summary: Catálogo optimizado para POS (categorías + artículos)
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Texto para filtrar por nombre/marca/chip/frecuencia o ID
 *       - in: query
 *         name: idCategoria
 *         schema:
 *           type: integer
 *         description: ID de la categoría seleccionada
 *       - in: query
 *         name: incluyeItems
 *         schema:
 *           type: boolean
 *         description: Incluir artículos físicos
 *       - in: query
 *         name: incluyeServicios
 *         schema:
 *           type: boolean
 *         description: Incluir servicios
 *       - in: query
 *         name: soloConStock
 *         schema:
 *           type: boolean
 *         description: Solo artículos con stock disponible (servicios no se filtran)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Límite de resultados (20 a 500)
 *     responses:
 *       200:
 *         description: Catálogo para POS
 *       500:
 *         description: Error interno del servidor
 */
router.get("/pos/catalogo", requireAuth, ItemsController.getPosCatalog);

/**
 * @swagger
 * /getitem/{id}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener un item por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del item
 *       - in: query
 *         name: incluyeInactivos
 *         required: false
 *         schema:
 *           type: boolean
 *         description: Si es true, permite devolver items inactivos
 *     responses:
 *       200:
 *         description: Item encontrado
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Item no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getitem/:id", requireAuth, ItemsController.getById);

/**
 * @swagger
 * /getitems/categoria/{idCategoria}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener items por ID de categoría
 *     parameters:
 *       - in: path
 *         name: idCategoria
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría
 *     responses:
 *       200:
 *         description: Lista de items de la categoría
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getitems/categoria/:idCategoria", requireAuth, ItemsController.getByCategoria);

/**
 * @swagger
 * /getitems/marca/{marca}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener items por coincidencia de marca (compatibilidad_marca)
 *     parameters:
 *       - in: path
 *         name: marca
 *         required: true
 *         schema:
 *           type: string
 *         description: Texto o fragmento de marca para buscar en compatibilidad_marca
 *     responses:
 *       200:
 *         description: Lista de items coincidentes
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getitems/marca/:marca", requireAuth, ItemsController.getByMarca);

/**
 * @swagger
 * /getitems/clasificacion/{clasificacion}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener items por coincidencia de clasificación (categorías.clasificacion)
 *     parameters:
 *       - in: path
 *         name: clasificacion
 *         required: true
 *         schema:
 *           type: string
 *         description: Texto o fragmento de clasificación para buscar en categorias.clasificacion
 *     responses:
 *       200:
 *         description: Lista de items coincidentes
 *       500:
 *         description: Error interno del servidor
 */
router.get("/getitems/clasificacion/:clasificacion", requireAuth, ItemsController.getByClasificacion);

/**
 * @swagger
 * /buscaritems:
 *   get:
 *     tags:
 *       - Items
 *     summary: Buscar items por coincidencia parcial de nombre
 *     parameters:
 *       - in: query
 *         name: q
 *         required: false
 *         schema:
 *           type: string
 *         description: Texto parcial para buscar items
 *     responses:
 *       200:
 *         description: Lista de items coincidentes
 *       500:
 *         description: Error interno del servidor
 */
router.get("/buscaritems", requireAuth, ItemsController.searchByNombre);

/**
 * @swagger
 * /items/verificar-nombre:
 *   get:
 *     tags:
 *       - Items
 *     summary: Verificar si ya existe un item activo con un nombre determinado
 *     parameters:
 *       - in: query
 *         name: nombre
 *         required: true
 *         schema:
 *           type: string
 *         description: Nombre a verificar
 *       - in: query
 *         name: excludeId
 *         required: false
 *         schema:
 *           type: integer
 *         description: ID de item a excluir de la verificación (para edición)
 *     responses:
 *       200:
 *         description: Resultado de la verificación
 *       500:
 *         description: Error interno del servidor
 */
router.get("/items/verificar-nombre", requireAuth, ItemsController.checkDuplicateNombre);

/**
 * @swagger
 * /postitem:
 *   post:
 *     tags:
 *       - Items
 *     summary: Crear un nuevo item
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Nombre:
 *                 type: string
 *               Descripcion:
 *                 type: string
 *               IdCategoria:
 *                 type: integer
 *               PrecioVenta:
 *                 type: number
 *               CostoReferencia:
 *                 type: number
 *                 nullable: true
 *                 description: Costo opcional del producto. Si se omite, llega vacío, null o 0, se guarda como null (sin costo).
 *               EsServicio:
 *                 type: boolean
 *               StockActual:
 *                type: integer
 *               StockMinimo:
 *                 type: integer
 *               CompatibilidadMarca:
 *                 type: string
 *                 nullable: true
 *               TipoChip:
 *                 type: string
 *                 nullable: true
 *               Frecuencia:
 *                 type: string
 *                 nullable: true
 *             example:
 *               Nombre: "Item Ejemplo"
 *               Descripcion: "Descripción del item"
 *               IdCategoria: 1
 *               PrecioVenta: 100.50
 *               CostoReferencia: 80.00
 *               EsServicio: false
 *               StockActual: 10
 *               StockMinimo: 2
 *               CompatibilidadMarca: "Volkswagen"
 *               TipoChip: "ID48"
 *               Frecuencia: "433MHz"
 *     responses:
 *       201:
 *         description: Item creado exitosamente
 *       400:
 *         description: Error de validación
 *       500:
 *         description: Error interno del servidor
 */
router.post("/postitem", requireAuth, ItemsController.create);

/**
 * @swagger
 * /putitem/{id}:
 *   put:
 *     tags:
 *       - Items
 *     summary: Actualizar un item existente
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del item a actualizar
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               Nombre:
 *                 type: string
 *               Descripcion:
 *                 type: string
 *               IdCategoria:
 *                 type: integer
 *               PrecioVenta:
 *                 type: number
 *               CostoReferencia:
 *                 type: number
 *                 nullable: true
 *                 description: Costo opcional del producto. Si llega vacío, null o 0, se limpia a null (sin costo); si se omite, se conserva el valor actual.
 *               EsServicio:
 *                 type: boolean
 *               StockActual:
 *                 type: integer
 *               StockMinimo:
 *                 type: integer
 *               CompatibilidadMarca:
 *                 type: string
 *                 nullable: true
 *               TipoChip:
 *                 type: string
 *                 nullable: true
 *               Frecuencia:
 *                 type: string
 *                 nullable: true
 *               Activo:
 *                 type: boolean
 *             example:
 *               Nombre: "Item Actualizado"
 *               Descripcion: "Nueva descripción"
 *               IdCategoria: 2
 *               PrecioVenta: 150.00
 *               CostoReferencia: 120.00
 *               EsServicio: false
 *               StockActual: 10
 *               StockMinimo: 2
 *               CompatibilidadMarca: "Nissan"
 *               TipoChip: "ID46"
 *               Frecuencia: "315MHz"
 *               Activo: true
 *     responses:
 *       200:
 *         description: Item actualizado exitosamente
 *       400:
 *         description: Error de validación
 *       500:
 *         description: Error interno del servidor
 */
router.put("/putitem/:id", requireAuth, ItemsController.update);

/**
 * @swagger
 * /putitemimagen/{id}:
 *   put:
 *     tags:
 *       - Items
 *     summary: Subir/actualizar la imagen de un item (multipart/form-data)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del item
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               imagen:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Imagen actualizada correctamente
 *       400:
 *         description: Error de validación
 */
router.put("/putitemimagen/:id", requireAuth, uploadItemImage.single("imagen"),
	ItemsController.uploadImagen
);

/**
 * @swagger
 * /regenerarminiaturas:
 *   post:
 *     tags: [Items]
 *     summary: Generar las miniaturas faltantes de las imágenes ya guardadas (solo administrador)
 *     description: Recorre las carpetas de uploads (items y categorías) y crea `<nombre>.thumb.webp` donde falte. Es idempotente.
 *     responses:
 *       200:
 *         description: Resumen (revisadas, generadas, existentes, fallidas, sharpDisponible)
 *       403:
 *         description: Requiere administrador
 */
router.post("/regenerarminiaturas", requireAuth, requireAdmin, ItemsController.regenerarMiniaturas);

/**
 * @swagger
 * /putitemimagenurl/{id}:
 *   put:
 *     tags:
 *       - Items
 *     summary: Descargar una imagen desde una URL y asignarla a un item
 *     description: El servidor descarga la imagen (JPG, PNG o WEBP, máx. 10 MB) y la guarda localmente, para que siga visible sin internet.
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
 *                 example: "https://ejemplo.com/llave.jpg"
 *     responses:
 *       200:
 *         description: Imagen actualizada correctamente
 *       400:
 *         description: URL inválida o el recurso no es una imagen permitida
 *       404:
 *         description: Item no encontrado
 */
router.put("/putitemimagenurl/:id", requireAuth, ItemsController.uploadImagenDesdeUrl);



/**
 * @swagger
 * /deleteitemimagen/{id}:
 *   delete:
 *     tags:
 *       - Items
 *     summary: Eliminar la imagen asociada a un item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del item
 *     responses:
 *       200:
 *         description: Imagen eliminada correctamente
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Item no encontrado
 */
router.delete("/deleteitemimagen/:id", requireAuth, ItemsController.deleteImagen);

/**
 * @swagger
 * /deleteitem/{id}:
 *   delete:
 *     tags:
 *       - Items
 *     summary: Eliminar (desactivar) un item por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del item a desactivar
 *     responses:
 *       200:
 *         description: Item desactivado correctamente
 *       400:
 *         description: No se puede eliminar
 *       500:
 *         description: Error interno del servidor
 */
router.delete("/deleteitem/:id", requireAuth, ItemsController.delete);

/**
 * @swagger
 * /itemporcodigo/{codigo}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener un artículo activo por su código de barras exacto (en formato de catálogo POS)
 *     parameters:
 *       - in: path
 *         name: codigo
 *         required: true
 *         schema:
 *           type: string
 *         description: Código de barras del artículo
 *     responses:
 *       200:
 *         description: Artículo encontrado en formato POS
 *       400:
 *         description: Código inválido
 *       404:
 *         description: Código de barras no encontrado
 */
router.get("/itemporcodigo/:codigo", requireAuth, ItemsController.getPorCodigo);

/**
 * @swagger
 * /generarcodigosbarras:
 *   post:
 *     tags:
 *       - Items
 *     summary: Generar códigos de barras internos EAN-13 para productos físicos activos sin código
 *     description: "Asigna códigos internos (prefijo 20 + id a 10 dígitos + verificador EAN-13) sin reemplazar códigos existentes ni asignar a servicios o inactivos."
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 required: [idsItems]
 *                 properties:
 *                   idsItems:
 *                     type: array
 *                     minItems: 1
 *                     maxItems: 1000
 *                     items:
 *                       type: integer
 *                     example: [1, 2]
 *               - type: object
 *                 required: [todos]
 *                 properties:
 *                   todos:
 *                     type: boolean
 *                     enum: [true]
 *                     example: true
 *     responses:
 *       200:
 *         description: Resumen de códigos generados y artículos omitidos
 *       400:
 *         description: Solicitud inválida
 *       401:
 *         description: Sesión requerida
 *       500:
 *         description: Error interno del servidor
 */
router.post("/generarcodigosbarras", requireAuth, ItemsController.generarCodigosBarras);

/**
 * @swagger
 * /itemcomponentes/{id}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener los componentes (kit de refacciones) de un artículo o servicio
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del artículo padre
 *     responses:
 *       200:
 *         description: Lista ordenada de componentes del kit
 *       400:
 *         description: ID inválido
 */
router.get("/itemcomponentes/:id", requireAuth, ItemsController.getComponentes);

/**
 * @swagger
 * /itemcomponentes/{id}:
 *   put:
 *     tags:
 *       - Items
 *     summary: Reemplazar la lista completa de componentes (kit) de un servicio en una transacción
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del artículo padre
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               componentes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     idItemHijo:
 *                       type: integer
 *                     cantidad:
 *                       type: integer
 *                     orden:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Componentes actualizados correctamente
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Artículo padre no encontrado
 */
router.put("/itemcomponentes/:id", requireAuth, ItemsController.putComponentes);

/**
 * @swagger
 * /itemcompatibilidad/{id}:
 *   get:
 *     tags:
 *       - Items
 *     summary: Obtener la compatibilidad vehicular registrada de un artículo
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de compatibilidades vehiculares
 *       400:
 *         description: ID inválido
 */
router.get("/itemcompatibilidad/:id", requireAuth, ItemsController.getCompatibilidad);

/**
 * @swagger
 * /itemcompatibilidad/{id}:
 *   put:
 *     tags:
 *       - Items
 *     summary: Reemplazar la lista de compatibilidad vehicular de un artículo en una transacción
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
 *               compatibilidades:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     marca:
 *                       type: string
 *                     modelo:
 *                       type: string
 *                       nullable: true
 *                     anioDesde:
 *                       type: integer
 *                       nullable: true
 *                     anioHasta:
 *                       type: integer
 *                       nullable: true
 *     responses:
 *       200:
 *         description: Compatibilidades actualizadas correctamente
 *       400:
 *         description: Error de validación
 *       404:
 *         description: Artículo no encontrado
 */
router.put("/itemcompatibilidad/:id", requireAuth, ItemsController.putCompatibilidad);

/**
 * @swagger
 * /vehiculos/marcas:
 *   get:
 *     tags:
 *       - Items
 *     summary: Listar marcas vehiculares distintas registradas en compatibilidad
 *     responses:
 *       200:
 *         description: Lista de marcas distintas ordenadas alfabéticamente
 */
router.get("/vehiculos/marcas", requireAuth, ItemsController.getMarcasVehiculos);

/**
 * @swagger
 * /vehiculos/modelos:
 *   get:
 *     tags:
 *       - Items
 *     summary: Listar modelos vehiculares distintos registrados (opcionalmente filtrados por marca)
 *     parameters:
 *       - in: query
 *         name: marca
 *         required: false
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de modelos distintos ordenados alfabéticamente
 */
router.get("/vehiculos/modelos", requireAuth, ItemsController.getModelosVehiculos);

module.exports = router;