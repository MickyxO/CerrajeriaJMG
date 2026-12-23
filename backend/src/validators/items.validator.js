/**
 * Validador y Sanitizador para Items (Productos y Servicios)
 * Cerrajería JMG - SoftSmith POS
 */

function normalizeText(value) {
    if (value === null || value === undefined) return null;
    const clean = String(value).trim().replace(/\s+/g, " ");
    return clean.length > 0 ? clean : null;
}

function normalizeLocation(value) {
    if (value === null || value === undefined) return null;
    const clean = String(value).trim().toUpperCase().replace(/\s+/g, " ");
    return clean.length > 0 ? clean : null;
}

function normalizeBarcode(value) {
    if (value === null || value === undefined) return null;
    const clean = String(value).trim();
    return clean.length > 0 ? clean : null;
}

function parseNumber(value, fieldName, { min = 0, required = false, allowFloat = true } = {}) {
    if (value === undefined || value === null || value === "") {
        if (required) throw new Error(`${fieldName} es obligatorio.`);
        return min;
    }
    const num = allowFloat ? Number(value) : parseInt(value, 10);
    if (!Number.isFinite(num) || Number.isNaN(num)) {
        throw new Error(`${fieldName} debe ser un valor numérico válido.`);
    }
    if (num < min) {
        throw new Error(`${fieldName} no puede ser menor a ${min}.`);
    }
    return num;
}

function parseCostoReferencia(value) {
    if (value === undefined || value === null) return null;
    if (typeof value === "string" && value.trim() === "") return null;
    if (typeof value === "boolean") {
        throw new Error("El costo de referencia debe ser un valor numérico válido.");
    }
    const num = Number(value);
    if (!Number.isFinite(num) || Number.isNaN(num)) {
        throw new Error("El costo de referencia debe ser un valor numérico válido.");
    }
    if (num < 0) {
        throw new Error("El costo de referencia no puede ser menor a 0.");
    }
    if (num === 0) return null;
    return num;
}

/**
 * Valida y sanitiza los datos para la creación de un nuevo item
 * @param {Object} datos - Payload recibido en POST /postitem
 * @returns {Object} Datos sanitizados y validados listos para inserción SQL
 */
function validateCreateItem(datos) {
    if (!datos || typeof datos !== "object") {
        throw new Error("El cuerpo de la solicitud no contiene datos válidos.");
    }

    const errors = [];

    // 1. Nombre
    const nombre = normalizeText(datos.Nombre);
    if (!nombre) {
        errors.push("El nombre del producto o servicio es obligatorio.");
    } else if (nombre.length < 2) {
        errors.push("El nombre debe tener al menos 2 caracteres.");
    } else if (nombre.length > 150) {
        errors.push("El nombre no puede exceder los 150 caracteres.");
    }

    // 2. Categoría
    const idCategoria = Number(datos.IdCategoria);
    if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
        errors.push("Debes seleccionar una categoría válida.");
    }

    // 3. Precios
    let precioVenta = 0;
    try {
        precioVenta = parseNumber(datos.PrecioVenta, "El precio de venta", { min: 0, required: true });
    } catch (e) {
        errors.push(e.message);
    }

    let costoReferencia = null;
    try {
        costoReferencia = parseCostoReferencia(datos.CostoReferencia);
    } catch (e) {
        errors.push(e.message);
    }

    // 4. Tipo: Físico vs Servicio
    const esServicio = Boolean(datos.EsServicio);

    // 5. Stock y alertas (Aislado para servicios)
    let stockActual = 0;
    let stockMinimo = 0;
    let alertaStock = false;

    if (esServicio) {
        // En servicios se fuerzan valores en cero por regla de negocio
        stockActual = 0;
        stockMinimo = 0;
        alertaStock = false;
    } else {
        try {
            stockActual = parseNumber(datos.StockActual, "El stock actual", { min: 0, required: false, allowFloat: false });
        } catch (e) {
            errors.push(e.message);
        }

        try {
            // Default 2 si no se provee
            stockMinimo = datos.StockMinimo !== undefined && datos.StockMinimo !== null && String(datos.StockMinimo).trim() !== ""
                ? parseNumber(datos.StockMinimo, "El stock mínimo", { min: 0, required: false, allowFloat: false })
                : 2;
        } catch (e) {
            errors.push(e.message);
        }

        alertaStock = datos.AlertaStock !== undefined ? Boolean(datos.AlertaStock) : true;
    }

    // 6. Campos automotrices y descriptivos
    const compatibilidadMarca = normalizeText(datos.CompatibilidadMarca);
    if (compatibilidadMarca && compatibilidadMarca.length > 255) {
        errors.push("La compatibilidad de marca no puede exceder los 255 caracteres.");
    }

    const tipoChip = normalizeText(datos.TipoChip);
    if (tipoChip && tipoChip.length > 50) {
        errors.push("El tipo de chip no puede exceder los 50 caracteres.");
    }

    const frecuencia = normalizeText(datos.Frecuencia);
    if (frecuencia && frecuencia.length > 20) {
        errors.push("La frecuencia no puede exceder los 20 caracteres.");
    }

    const codigoUbicacion = normalizeLocation(datos.CodigoUbicacion);
    if (codigoUbicacion && codigoUbicacion.length > 30) {
        errors.push("El código de ubicación no puede exceder los 30 caracteres.");
    }

    const codigoBarras = normalizeBarcode(datos.CodigoBarras ?? datos.codigo_barras);
    if (codigoBarras && codigoBarras.length > 100) {
        errors.push("El código de barras no puede exceder los 100 caracteres.");
    }

    const descripcion = datos.Descripcion ? String(datos.Descripcion).trim() : null;
    const imagenUrl = datos.ImagenUrl ? String(datos.ImagenUrl).trim() : null;

    // Refacción Vinculada para Servicios
    let idItemRefaccion = null;
    let cantidadRefaccion = 1;
    if (esServicio) {
        if (datos.IdItemRefaccion !== undefined && datos.IdItemRefaccion !== null && datos.IdItemRefaccion !== "") {
            const parsedRefId = Number(datos.IdItemRefaccion);
            if (Number.isInteger(parsedRefId) && parsedRefId > 0) {
                idItemRefaccion = parsedRefId;
            }
        }
        if (datos.CantidadRefaccion !== undefined && datos.CantidadRefaccion !== null && datos.CantidadRefaccion !== "") {
            const parsedCant = parseInt(datos.CantidadRefaccion, 10);
            if (Number.isInteger(parsedCant) && parsedCant > 0) {
                cantidadRefaccion = parsedCant;
            }
        }
    }

    if (errors.length > 0) {
        const error = new Error(errors.join(" "));
        error.validationErrors = errors;
        throw error;
    }

    return {
        Nombre: nombre,
        Descripcion: descripcion || null,
        IdCategoria: idCategoria,
        PrecioVenta: precioVenta,
        CostoReferencia: costoReferencia,
        EsServicio: esServicio,
        StockActual: stockActual,
        StockMinimo: stockMinimo,
        CompatibilidadMarca: compatibilidadMarca || null,
        TipoChip: tipoChip || null,
        Frecuencia: frecuencia || null,
        ImagenUrl: imagenUrl || null,
        CodigoUbicacion: codigoUbicacion || null,
        AlertaStock: alertaStock,
        IdItemRefaccion: idItemRefaccion,
        CantidadRefaccion: cantidadRefaccion,
        CodigoBarras: codigoBarras,
    };
}

/**
 * Valida y sanitiza los datos parciales para la actualización de un item existente
 * @param {Object} datos - Payload recibido en PUT /putitem/:id
 * @returns {Object} Datos sanitizados listos para UPDATE SQL
 */
function validateUpdateItem(datos) {
    if (!datos || typeof datos !== "object") {
        throw new Error("El cuerpo de la solicitud no contiene datos válidos.");
    }

    const sanitized = {};
    const errors = [];

    if (datos.Nombre !== undefined) {
        const nombre = normalizeText(datos.Nombre);
        if (!nombre) {
            errors.push("El nombre del producto o servicio no puede estar vacío.");
        } else if (nombre.length < 2) {
            errors.push("El nombre debe tener al menos 2 caracteres.");
        } else if (nombre.length > 150) {
            errors.push("El nombre no puede exceder los 150 caracteres.");
        } else {
            sanitized.Nombre = nombre;
        }
    }

    if (datos.IdCategoria !== undefined) {
        const idCat = Number(datos.IdCategoria);
        if (!Number.isInteger(idCat) || idCat <= 0) {
            errors.push("Debes seleccionar una categoría válida.");
        } else {
            sanitized.IdCategoria = idCat;
        }
    }

    if (datos.PrecioVenta !== undefined) {
        try {
            sanitized.PrecioVenta = parseNumber(datos.PrecioVenta, "El precio de venta", { min: 0, required: true });
        } catch (e) {
            errors.push(e.message);
        }
    }

    if (datos.CostoReferencia !== undefined) {
        try {
            sanitized.CostoReferencia = parseCostoReferencia(datos.CostoReferencia);
        } catch (e) {
            errors.push(e.message);
        }
    }

    if (datos.EsServicio !== undefined) {
        const esServ = Boolean(datos.EsServicio);
        sanitized.EsServicio = esServ;
        if (esServ) {
            sanitized.StockActual = 0;
            sanitized.StockMinimo = 0;
            sanitized.AlertaStock = false;
        }
    }

    // Si no es forzado por EsServicio, StockActual se ignora en actualizaciones
    // (el inventario solo debe modificarse mediante ajustes de stock con movimiento en Kardex).
    if (datos.EsServicio === undefined || !datos.EsServicio) {
        if (datos.StockMinimo !== undefined) {
            try {
                sanitized.StockMinimo = parseNumber(datos.StockMinimo, "El stock mínimo", { min: 0, required: false, allowFloat: false });
            } catch (e) {
                errors.push(e.message);
            }
        }
        if (datos.AlertaStock !== undefined) {
            sanitized.AlertaStock = Boolean(datos.AlertaStock);
        }
    }

    if (datos.CompatibilidadMarca !== undefined) {
        const marca = normalizeText(datos.CompatibilidadMarca);
        if (marca && marca.length > 255) {
            errors.push("La compatibilidad de marca no puede exceder los 255 caracteres.");
        } else {
            sanitized.CompatibilidadMarca = marca;
        }
    }

    if (datos.TipoChip !== undefined) {
        const chip = normalizeText(datos.TipoChip);
        if (chip && chip.length > 50) {
            errors.push("El tipo de chip no puede exceder los 50 caracteres.");
        } else {
            sanitized.TipoChip = chip;
        }
    }

    if (datos.Frecuencia !== undefined) {
        const freq = normalizeText(datos.Frecuencia);
        if (freq && freq.length > 20) {
            errors.push("La frecuencia no puede exceder los 20 caracteres.");
        } else {
            sanitized.Frecuencia = freq;
        }
    }

    if (datos.CodigoUbicacion !== undefined) {
        const ubicacion = normalizeLocation(datos.CodigoUbicacion);
        if (ubicacion && ubicacion.length > 30) {
            errors.push("El código de ubicación no puede exceder los 30 caracteres.");
        } else {
            sanitized.CodigoUbicacion = ubicacion;
        }
    }

    const rawCodigoBarras = datos.CodigoBarras !== undefined ? datos.CodigoBarras : datos.codigo_barras;
    if (rawCodigoBarras !== undefined) {
        const codigo = normalizeBarcode(rawCodigoBarras);
        if (codigo && codigo.length > 100) {
            errors.push("El código de barras no puede exceder los 100 caracteres.");
        } else {
            sanitized.CodigoBarras = codigo;
        }
    }

    if (datos.Descripcion !== undefined) {
        sanitized.Descripcion = datos.Descripcion ? String(datos.Descripcion).trim() : null;
    }

    if (datos.ImagenUrl !== undefined) {
        sanitized.ImagenUrl = datos.ImagenUrl ? String(datos.ImagenUrl).trim() : null;
    }

    if (datos.Activo !== undefined) {
        sanitized.Activo = Boolean(datos.Activo);
    }

    if (datos.IdItemRefaccion !== undefined) {
        if (datos.IdItemRefaccion === null || datos.IdItemRefaccion === "" || datos.IdItemRefaccion === 0) {
            sanitized.IdItemRefaccion = null;
        } else {
            const parsedRefId = Number(datos.IdItemRefaccion);
            if (Number.isInteger(parsedRefId) && parsedRefId > 0) {
                sanitized.IdItemRefaccion = parsedRefId;
            } else {
                sanitized.IdItemRefaccion = null;
            }
        }
    }

    if (datos.CantidadRefaccion !== undefined) {
        const parsedCant = parseInt(datos.CantidadRefaccion, 10);
        sanitized.CantidadRefaccion = Number.isInteger(parsedCant) && parsedCant > 0 ? parsedCant : 1;
    }

    if (errors.length > 0) {
        const error = new Error(errors.join(" "));
        error.validationErrors = errors;
        throw error;
    }

    return sanitized;
}

module.exports = {
    normalizeText,
    normalizeLocation,
    normalizeBarcode,
    validateCreateItem,
    validateUpdateItem,
};

