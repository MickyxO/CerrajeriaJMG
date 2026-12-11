const pool = require("../../config/db");

const ANIO_MINIMO = 1950;

function obtenerAnioMaximo() {
  return new Date().getFullYear() + 2;
}

function crearError(mensaje, status = 400) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

function parsearIdPositivo(valor, etiqueta = "ID") {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) {
    throw crearError(`${etiqueta} inválido.`, 400);
  }
  return n;
}

function parsearAnioOpcional(valor, etiqueta) {
  if (valor === undefined || valor === null || String(valor).trim() === "") {
    return null;
  }
  const n = Number(valor);
  const anioMax = obtenerAnioMaximo();
  if (!Number.isInteger(n) || n < ANIO_MINIMO || n > anioMax) {
    throw crearError(`${etiqueta} debe estar entre ${ANIO_MINIMO} y ${anioMax}.`, 400);
  }
  return n;
}

function mapearCompatibilidad(row) {
  return {
    Id: row.id,
    IdItem: row.id_item,
    Marca: row.marca,
    Modelo: row.modelo || null,
    AnioDesde: row.anio_desde != null ? Number(row.anio_desde) : null,
    AnioHasta: row.anio_hasta != null ? Number(row.anio_hasta) : null,
  };
}

function normalizarListaCompatibilidad(cuerpo) {
  const listaCruda = Array.isArray(cuerpo)
    ? cuerpo
    : Array.isArray(cuerpo?.compatibilidades)
    ? cuerpo.compatibilidades
    : Array.isArray(cuerpo?.Compatibilidades)
    ? cuerpo.Compatibilidades
    : null;

  if (!listaCruda) {
    throw crearError("Debes enviar una lista válida de compatibilidades.", 400);
  }

  const vistos = new Set();
  const resultado = [];

  for (const fila of listaCruda) {
    if (!fila || typeof fila !== "object") {
      throw crearError("Cada registro de compatibilidad debe ser un objeto válido.", 400);
    }

    const marca = String(fila.marca ?? fila.Marca ?? "").trim().replace(/\s+/g, " ");
    if (!marca) {
      throw crearError("La marca vehicular es obligatoria en cada fila de compatibilidad.", 400);
    }
    if (marca.length > 80) {
      throw crearError("La marca vehicular no puede exceder 80 caracteres.", 400);
    }

    const modeloRaw = fila.modelo ?? fila.Modelo;
    const modeloClean =
      modeloRaw !== undefined && modeloRaw !== null
        ? String(modeloRaw).trim().replace(/\s+/g, " ")
        : "";
    if (modeloClean.length > 80) {
      throw crearError("El modelo vehicular no puede exceder 80 caracteres.", 400);
    }
    const modelo = modeloClean || null;

    const anioDesde = parsearAnioOpcional(
      fila.anioDesde ?? fila.AnioDesde ?? fila.anio_desde,
      "El año desde"
    );
    const anioHasta = parsearAnioOpcional(
      fila.anioHasta ?? fila.AnioHasta ?? fila.anio_hasta,
      "El año hasta"
    );

    if (anioDesde !== null && anioHasta !== null && anioDesde > anioHasta) {
      throw crearError(
        `El año desde (${anioDesde}) no puede ser mayor al año hasta (${anioHasta}).`,
        400
      );
    }

    const clave = `${marca.toLowerCase()}|${(modelo || "").toLowerCase()}|${anioDesde ?? ""}|${anioHasta ?? ""}`;
    if (!vistos.has(clave)) {
      vistos.add(clave);
      resultado.push({ marca, modelo, anioDesde, anioHasta });
    }
  }

  return resultado;
}

class ItemCompatibilidadService {
  async getCompatibilidad(idItemRaw) {
    const idItem = parsearIdPositivo(idItemRaw, "ID de artículo");
    const { rows } = await pool.query(
      `SELECT id, id_item, marca, modelo, anio_desde, anio_hasta
       FROM item_compatibilidad
       WHERE id_item = $1
       ORDER BY marca ASC, modelo ASC NULLS FIRST, anio_desde ASC NULLS FIRST, id ASC`,
      [idItem]
    );
    return (rows || []).map(mapearCompatibilidad);
  }

  async reemplazarCompatibilidad(idItemRaw, cuerpo) {
    const idItem = parsearIdPositivo(idItemRaw, "ID de artículo");
    const compatibilidades = normalizarListaCompatibilidad(cuerpo);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const itemRes = await client.query("SELECT id_item FROM items WHERE id_item = $1", [idItem]);
      if (!itemRes.rows || itemRes.rows.length === 0) {
        throw crearError("El artículo no existe.", 404);
      }

      await client.query("DELETE FROM item_compatibilidad WHERE id_item = $1", [idItem]);

      for (const fila of compatibilidades) {
        await client.query(
          `INSERT INTO item_compatibilidad (id_item, marca, modelo, anio_desde, anio_hasta)
           VALUES ($1, $2, $3, $4, $5)`,
          [idItem, fila.marca, fila.modelo, fila.anioDesde, fila.anioHasta]
        );
      }

      // Mantiene la columna legada en sincronía (marcas distintas o NULL): así la migración de arranque
      // no vuelve a crear filas que el usuario borró a propósito.
      const marcas = [...new Set(compatibilidades.map((f) => f.marca))];
      await client.query("UPDATE items SET compatibilidad_marca = $2 WHERE id_item = $1", [
        idItem,
        marcas.length ? marcas.join(", ") : null,
      ]);

      const finalRes = await client.query(
        `SELECT id, id_item, marca, modelo, anio_desde, anio_hasta
         FROM item_compatibilidad
         WHERE id_item = $1
         ORDER BY marca ASC, modelo ASC NULLS FIRST, anio_desde ASC NULLS FIRST, id ASC`,
        [idItem]
      );

      await client.query("COMMIT");
      return (finalRes.rows || []).map(mapearCompatibilidad);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async getMarcas() {
    const { rows } = await pool.query(
      `SELECT DISTINCT TRIM(marca) AS marca
       FROM item_compatibilidad
       WHERE TRIM(marca) <> ''
       ORDER BY marca ASC`
    );
    return (rows || []).map((r) => r.marca);
  }

  async getModelos(marcaRaw = "") {
    const marca = String(marcaRaw || "").trim();
    if (marca) {
      const { rows } = await pool.query(
        `SELECT DISTINCT TRIM(modelo) AS modelo
         FROM item_compatibilidad
         WHERE lower(TRIM(marca)) = lower($1)
           AND modelo IS NOT NULL
           AND TRIM(modelo) <> ''
         ORDER BY modelo ASC`,
        [marca]
      );
      return (rows || []).map((r) => r.modelo);
    }

    const { rows } = await pool.query(
      `SELECT DISTINCT TRIM(modelo) AS modelo
       FROM item_compatibilidad
       WHERE modelo IS NOT NULL
         AND TRIM(modelo) <> ''
       ORDER BY modelo ASC`
    );
    return (rows || []).map((r) => r.modelo);
  }
}

module.exports = new ItemCompatibilidadService();
module.exports.ANIO_MINIMO = ANIO_MINIMO;
module.exports.obtenerAnioMaximo = obtenerAnioMaximo;
module.exports.parsearAnioOpcional = parsearAnioOpcional;
