const pool = require("../../config/db");
const { sqlVentaVigente } = require("../../utils/ventaVigente");
const { recibirCompras } = require("./compras.recepcion");
const {
  crearError,
  validarIdCompra,
  validarEstadoCompra,
  validarCrearCompra,
  validarSintaxisEdicionCompra,
  validarEditarCompra,
} = require("../../validators/compras.validator");

const INDICE_ITEM_PENDIENTE = "ux_compras_item_pendiente";

function aIsoUtc(valor) {
  if (valor === null || valor === undefined) return null;
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor.toISOString();
  }
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? String(valor) : d.toISOString();
}

function mapearRegistro(row) {
  const idItem = row.id_item !== null && row.id_item !== undefined ? Number(row.id_item) : null;
  const existencias =
    idItem !== null && row.existencias !== null && row.existencias !== undefined
      ? Number(row.existencias)
      : null;

  return {
    IdCompra: Number(row.id_compra),
    IdItem: idItem,
    Nombre: row.nombre ?? row.descripcion ?? "",
    Existencias: existencias,
    Cantidad: Number(row.cantidad),
    Nota: row.nota ?? null,
    Cliente: row.cliente ?? null,
    Telefono: row.telefono ?? null,
    Estado: row.estado,
    NombreUsuario: row.nombre_usuario ?? null,
    NombreUsuarioEstado: row.nombre_usuario_estado ?? null,
    FechaRegistro: aIsoUtc(row.fecha_registro),
    FechaEstado: aIsoUtc(row.fecha_estado),
  };
}

function mapearSugerencia(row) {
  const categoriaRaw =
    typeof row.nombre_categoria === "string" ? row.nombre_categoria.trim() : "";
  return {
    IdItem: Number(row.id_item),
    Nombre: row.nombre ?? "",
    NombreCategoria: categoriaRaw || "Sin categoría",
    Existencias: Number(row.existencias ?? 0),
    Minimo: Number(row.minimo ?? 0),
    Vendidas90: Number(row.vendidas_90 ?? 0),
  };
}

function sqlSelectCompras() {
  return `
    SELECT
      c.id_compra,
      c.id_item,
      COALESCE(i.nombre, c.descripcion) AS nombre,
      CASE WHEN c.id_item IS NOT NULL THEN i.stock_actual ELSE NULL END AS existencias,
      c.cantidad,
      c.nota,
      c.cliente,
      c.telefono,
      c.estado,
      u.nombre_completo AS nombre_usuario,
      ue.nombre_completo AS nombre_usuario_estado,
      c.fecha_registro,
      c.fecha_estado
    FROM compras c
    LEFT JOIN items i ON i.id_item = c.id_item
    LEFT JOIN usuarios u ON u.id_usuario = c.id_usuario
    LEFT JOIN usuarios ue ON ue.id_usuario = c.id_usuario_estado`;
}

function esDuplicadoPiezaPendiente(err) {
  if (!err || err.code !== "23505") return false;
  if (err.constraint && err.constraint !== INDICE_ITEM_PENDIENTE) return false;
  return true;
}

function errorDuplicadoPieza(idCompraExistente) {
  const err = crearError("Esa pieza ya está en la lista.", 409);
  if (idCompraExistente !== undefined && idCompraExistente !== null) {
    err.extra = { IdCompra: Number(idCompraExistente) };
  }
  return err;
}

function errorConflictoEstado(estado, nombreUsuarioEstado) {
  const nombre = typeof nombreUsuarioEstado === "string" ? nombreUsuarioEstado.trim() : "";
  if (estado === "COMPRADO") {
    return crearError(
      nombre ? `Ya estaba marcado como comprado por ${nombre}.` : "Ya estaba marcado como comprado.",
      409
    );
  }
  if (estado === "CANCELADO") {
    return crearError(
      nombre ? `Ya lo había quitado ${nombre}.` : "Ya lo habían quitado.",
      409
    );
  }
  if (estado === "PENDIENTE") {
    return crearError("Ya estaba en la lista.", 409);
  }
  return crearError(
    nombre ? `Ya estaba marcado como recibido por ${nombre}.` : "Ya estaba marcado como recibido.",
    409
  );
}

async function obtenerEstadoActual(id) {
  const res = await pool.query(
    `SELECT
       c.id_compra,
       c.id_item,
       c.cliente,
       c.telefono,
       c.estado,
       ue.nombre_completo AS nombre_usuario_estado
     FROM compras c
     LEFT JOIN usuarios ue ON ue.id_usuario = c.id_usuario_estado
     WHERE c.id_compra = $1`,
    [id]
  );
  return res.rows[0] || null;
}

async function obtenerPorId(id, db = pool) {
  const res = await db.query(
    `${sqlSelectCompras()}
     WHERE c.id_compra = $1`,
    [id]
  );
  return res.rows[0] ? mapearRegistro(res.rows[0]) : null;
}

async function buscarIdExistentePendienteLocal(idItem) {
  const res = await pool.query(
    `SELECT id_compra
     FROM compras
     WHERE id_item = $1
       AND estado = 'PENDIENTE'
       AND cliente IS NULL
     LIMIT 1`,
    [idItem]
  );
  return res.rows[0] ? res.rows[0].id_compra : null;
}

class ComprasService {
  async listar() {
    const res = await pool.query(
      `${sqlSelectCompras()}
       WHERE c.estado IN ('PENDIENTE', 'COMPRADO')
       ORDER BY
         CASE WHEN c.estado = 'PENDIENTE' THEN 0 ELSE 1 END ASC,
         CASE WHEN c.estado = 'PENDIENTE' THEN c.fecha_registro ELSE c.fecha_estado END DESC NULLS LAST,
         c.id_compra DESC`
    );

    return {
      compras: (res.rows || []).map(mapearRegistro),
    };
  }

  async sugerencias() {
    const res = await pool.query(
      `SELECT
         i.id_item,
         i.nombre,
         COALESCE(NULLIF(TRIM(c.nombre), ''), 'Sin categoría') AS nombre_categoria,
         COALESCE(i.stock_actual, 0) AS existencias,
         COALESCE(i.stock_minimo, 0) AS minimo,
         COALESCE(v90.vendidas_90, 0) AS vendidas_90
       FROM items i
       LEFT JOIN categorias c ON c.id_categoria = i.id_categoria
       LEFT JOIN (
         SELECT
           dv.id_item,
           COALESCE(SUM(dv.cantidad), 0) AS vendidas_90
         FROM detalle_ventas dv
         INNER JOIN ventas v ON v.id_venta = dv.id_venta
         WHERE dv.id_item IS NOT NULL
           AND v.fecha_venta >= timezone('UTC', now()) - INTERVAL '90 days'
           AND ${sqlVentaVigente("v")}
           AND COALESCE(v.total, 0) <> 0
         GROUP BY dv.id_item
       ) v90 ON v90.id_item = i.id_item
       WHERE i.activo = TRUE
         AND COALESCE(i.es_servicio, FALSE) = FALSE
         AND i.alerta_stock = TRUE
         AND COALESCE(i.stock_actual, 0) <= COALESCE(i.stock_minimo, 0)
       ORDER BY
         COALESCE(v90.vendidas_90, 0) DESC,
         COALESCE(i.stock_actual, 0) ASC,
         i.nombre ASC`
    );

    return {
      sugerencias: (res.rows || []).map(mapearSugerencia),
    };
  }

  async crear(datos, idUsuario) {
    const validado = validarCrearCompra(datos);
    let descripcionFinal = validado.descripcion;

    if (validado.idItem !== null) {
      const itemRes = await pool.query(
        `SELECT id_item, nombre, es_servicio, activo
         FROM items
         WHERE id_item = $1`,
        [validado.idItem]
      );
      const item = itemRes.rows[0];
      if (!item || item.activo === false) {
        throw crearError("El artículo no existe o está inactivo.", 404);
      }
      if (item.es_servicio) {
        throw crearError("Los servicios no se compran.", 400);
      }
      descripcionFinal = String(item.nombre || "").trim().slice(0, 200);
    }

    try {
      const insertRes = await pool.query(
        `INSERT INTO compras (id_item, descripcion, cantidad, nota, cliente, telefono, id_usuario)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id_compra`,
        [
          validado.idItem,
          descripcionFinal,
          validado.cantidad,
          validado.nota,
          validado.cliente,
          validado.telefono,
          idUsuario,
        ]
      );

      return obtenerPorId(insertRes.rows[0].id_compra);
    } catch (err) {
      if (esDuplicadoPiezaPendiente(err)) {
        const idExistente =
          validado.idItem !== null
            ? await buscarIdExistentePendienteLocal(validado.idItem)
            : null;
        throw errorDuplicadoPieza(idExistente);
      }
      throw err;
    }
  }

  async actualizar(idRaw, datos) {
    const id = validarIdCompra(idRaw);
    validarSintaxisEdicionCompra(datos);

    const actual = await obtenerEstadoActual(id);
    if (!actual) {
      throw crearError("El registro de compra no existe.", 404);
    }
    if (actual.estado !== "PENDIENTE") {
      throw errorConflictoEstado(actual.estado, actual.nombre_usuario_estado);
    }

    const cambios = validarEditarCompra(datos, actual);

    const asignaciones = [];
    const params = [];
    const agregar = (v) => {
      params.push(v);
      return `$${params.length}`;
    };

    if (Object.prototype.hasOwnProperty.call(cambios, "descripcion")) {
      asignaciones.push(`descripcion = ${agregar(cambios.descripcion)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "cantidad")) {
      asignaciones.push(`cantidad = ${agregar(cambios.cantidad)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "nota")) {
      asignaciones.push(`nota = ${agregar(cambios.nota)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "cliente")) {
      asignaciones.push(`cliente = ${agregar(cambios.cliente)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "telefono")) {
      asignaciones.push(`telefono = ${agregar(cambios.telefono)}`);
    }

    const pId = agregar(id);
    let updateRes;
    try {
      updateRes = await pool.query(
        `UPDATE compras
         SET ${asignaciones.join(", ")}
         WHERE id_compra = ${pId}
           AND estado = 'PENDIENTE'
         RETURNING id_compra`,
        params
      );
    } catch (err) {
      if (esDuplicadoPiezaPendiente(err)) {
        throw errorDuplicadoPieza();
      }
      throw err;
    }

    if (updateRes.rowCount === 0) {
      const refrescado = await obtenerEstadoActual(id);
      if (!refrescado) {
        throw crearError("El registro de compra no existe.", 404);
      }
      throw errorConflictoEstado(refrescado.estado, refrescado.nombre_usuario_estado);
    }

    return obtenerPorId(id);
  }

  async cambiarEstado(idRaw, estadoRaw, idUsuarioEstado) {
    const id = validarIdCompra(idRaw);
    const estado = validarEstadoCompra(estadoRaw);

    if (estado === "RECIBIDO") {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const recepcion = await recibirCompras(client, {
          ids: [id],
          idUsuario: idUsuarioEstado,
          validar: (filas) => {
            const fila = filas[0];
            if (
              fila.id_item !== null &&
              fila.id_item !== undefined &&
              fila.item_existe !== null &&
              fila.item_existe !== undefined &&
              fila.item_activo !== false &&
              !fila.item_es_servicio
            ) {
              const nombre = String(fila.nombre ?? fila.descripcion ?? "").trim();
              throw crearError(
                `${nombre} está en el catálogo: recíbelo con «Registrar entrada».`,
                409
              );
            }
          },
        });

        const registro = await obtenerPorId(id, client);
        await client.query("COMMIT");
        return {
          ...registro,
          avisos: recepcion.avisos,
        };
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }

    let updateRes;
    try {
      if (estado === "PENDIENTE") {
        updateRes = await pool.query(
          `UPDATE compras
           SET estado = 'PENDIENTE',
               id_usuario_estado = NULL,
               fecha_estado = NULL
           WHERE id_compra = $1
             AND estado IN ('COMPRADO', 'CANCELADO')
           RETURNING id_compra`,
          [id]
        );
      } else {
        updateRes = await pool.query(
          `UPDATE compras
           SET estado = $1,
               id_usuario_estado = $2,
               fecha_estado = timezone('UTC', now())
           WHERE id_compra = $3
             AND estado = 'PENDIENTE'
           RETURNING id_compra`,
          [estado, idUsuarioEstado, id]
        );
      }
    } catch (err) {
      if (esDuplicadoPiezaPendiente(err)) {
        throw errorDuplicadoPieza();
      }
      throw err;
    }

    if (updateRes.rowCount === 0) {
      const actual = await obtenerEstadoActual(id);
      if (!actual) {
        throw crearError("El registro de compra no existe.", 404);
      }
      throw errorConflictoEstado(actual.estado, actual.nombre_usuario_estado);
    }

    return obtenerPorId(id);
  }
}

module.exports = new ComprasService();
