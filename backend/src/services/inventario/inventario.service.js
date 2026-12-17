const pool = require("../../config/db");

class InventarioService {
  async getMovimientos({ idItem, fechaInicio, fechaFin, limit = 200 } = {}) {
    const params = [];
    const where = [];

    if (idItem !== undefined && idItem !== null && String(idItem).trim() !== "") {
      params.push(Number(idItem));
      where.push(`mi.id_item = $${params.length}`);
    }

    if (fechaInicio) {
      params.push(fechaInicio);
      where.push(`DATE(mi.fecha) >= $${params.length}`);
    }

    if (fechaFin) {
      params.push(fechaFin);
      where.push(`DATE(mi.fecha) <= $${params.length}`);
    }

    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 200));
    params.push(safeLimit);

    const filtro = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const query = `
      SELECT
        mi.id_movimiento,
        mi.id_item,
        i.nombre as nombre_item,
        mi.tipo_movimiento,
        mi.cantidad,
        mi.fecha,
        mi.comentario,
        mi.id_usuario,
        u.nombre_completo as usuario
      FROM movimientos_inventario mi
      LEFT JOIN items i ON mi.id_item = i.id_item
      LEFT JOIN usuarios u ON mi.id_usuario = u.id_usuario
      ${filtro}
      ORDER BY mi.fecha DESC, mi.id_movimiento DESC
      LIMIT $${params.length}
    `;

    const { rows } = await pool.query(query, params);
    return rows;
  }

  async ajustarStock({ idItem, nuevoStockActual, idUsuario, comentario } = {}) {
    const itemId = Number(idItem);
    const nuevo = Number(nuevoStockActual);
    const usuarioId = Number(idUsuario);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new Error("idItem inválido");
    }
    if (!Number.isFinite(nuevo) || nuevo < 0) {
      throw new Error("nuevoStockActual inválido (debe ser >= 0)");
    }
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      throw new Error("idUsuario inválido");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const resItem = await client.query(
        "SELECT id_item, nombre, stock_actual FROM items WHERE id_item = $1",
        [itemId]
      );
      if (resItem.rows.length === 0) {
        throw new Error("Item no encontrado");
      }

      const row = resItem.rows[0];
      const stockActual = Number(row.stock_actual ?? 0);
      const delta = Math.trunc(nuevo - stockActual);

      await client.query(
        "UPDATE items SET stock_actual = $1 WHERE id_item = $2",
        [Math.trunc(nuevo), itemId]
      );

      const autoComment = `Ajuste stock: ${stockActual} -> ${Math.trunc(nuevo)}`;
      const comentarioFinal = (comentario ?? "").toString().trim() || autoComment;

      await client.query(
        `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
         VALUES ($1, $2, $3, $4, $5)`,
        [itemId, "AJUSTE", delta, usuarioId, comentarioFinal]
      );

      await client.query("COMMIT");

      return {
        IdItem: itemId,
        Nombre: row.nombre,
        StockAnterior: stockActual,
        StockActual: Math.trunc(nuevo),
        Delta: delta,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async registrarDesperdicio({ idItem, cantidad = 1, idUsuario, motivo } = {}) {
    const itemId = Number(idItem);
    const cant = Math.max(1, Math.trunc(Number(cantidad) || 1));
    const usuarioId = Number(idUsuario);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new Error("idItem inválido");
    }
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      throw new Error("idUsuario inválido");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const resItem = await client.query(
        "SELECT id_item, nombre, stock_actual, es_servicio FROM items WHERE id_item = $1",
        [itemId]
      );
      if (resItem.rows.length === 0) {
        throw new Error("Item no encontrado");
      }

      const row = resItem.rows[0];
      if (row.es_servicio) {
        throw new Error("No se puede registrar desperdicio de un servicio.");
      }

      const stockActual = Number(row.stock_actual ?? 0);
      const nuevoStock = stockActual - cant;

      await client.query(
        "UPDATE items SET stock_actual = stock_actual - $1 WHERE id_item = $2",
        [cant, itemId]
      );

      const motivoTexto = (motivo ?? "").toString().trim();
      const comentarioFinal = motivoTexto
        ? `Material desperdiciado: ${motivoTexto}`
        : "Material desperdiciado / Merma de corte";

      await client.query(
        `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
         VALUES ($1, 'DESPERDICIO', $2, $3, $4)`,
        [itemId, cant, usuarioId, comentarioFinal]
      );

      await client.query("COMMIT");

      return {
        idItem: itemId,
        nombre: row.nombre,
        cantidadDescontada: cant,
        stockAnterior: stockActual,
        stockActual: nuevoStock,
        motivo: comentarioFinal,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async registrarConsumoRefaccion({ idItemRefaccion, idItemServicio, cantidad = 1, idUsuario, motivo } = {}) {
    const refaccionId = Number(idItemRefaccion);
    const cant = Math.max(1, Math.trunc(Number(cantidad) || 1));
    const usuarioId = Number(idUsuario);

    if (!Number.isInteger(refaccionId) || refaccionId <= 0) {
      throw new Error("idItemRefaccion inválido");
    }
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      throw new Error("idUsuario inválido");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const resRefaccion = await client.query(
        "SELECT id_item, nombre, stock_actual, es_servicio FROM items WHERE id_item = $1",
        [refaccionId]
      );
      if (resRefaccion.rows.length === 0) {
        throw new Error("Refacción no encontrada");
      }

      const refaccionRow = resRefaccion.rows[0];
      if (refaccionRow.es_servicio) {
        throw new Error("El item seleccionado es un servicio, no una refacción física.");
      }

      let nombreServicio = "Servicio";
      if (idItemServicio) {
        const resServ = await client.query(
          "SELECT nombre FROM items WHERE id_item = $1",
          [Number(idItemServicio)]
        );
        if (resServ.rows.length > 0) {
          nombreServicio = resServ.rows[0].nombre;
        }
      }

      const stockActual = Number(refaccionRow.stock_actual ?? 0);
      const nuevoStock = stockActual - cant;

      await client.query(
        "UPDATE items SET stock_actual = stock_actual - $1 WHERE id_item = $2",
        [cant, refaccionId]
      );

      const motivoTexto = (motivo ?? "").toString().trim();
      const comentarioFinal = motivoTexto
        ? motivoTexto
        : `Consumo de refacción para servicio: ${nombreServicio}`;

      await client.query(
        `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
         VALUES ($1, 'SALIDA', $2, $3, $4)`,
        [refaccionId, cant, usuarioId, comentarioFinal]
      );

      await client.query("COMMIT");

      return {
        idItemRefaccion: refaccionId,
        nombreRefaccion: refaccionRow.nombre,
        idItemServicio: idItemServicio ? Number(idItemServicio) : null,
        nombreServicio,
        cantidadDescontada: cant,
        stockAnterior: stockActual,
        stockActual: nuevoStock,
        comentario: comentarioFinal,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async registrarEntrada({ lineas, idUsuario, nota } = {}) {
    const usuarioId =
      typeof idUsuario === "boolean" || idUsuario === null || idUsuario === undefined || String(idUsuario).trim() === ""
        ? NaN
        : Number(idUsuario);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      throw new Error("idUsuario inválido.");
    }

    if (!Array.isArray(lineas) || lineas.length === 0) {
      throw new Error("Debes incluir al menos un producto.");
    }

    if (lineas.length > 200) {
      throw new Error("Se permiten máximo 200 renglones por entrada.");
    }

    const notaLimpia =
      nota === undefined || nota === null ? "" : String(nota).trim().slice(0, 200);

    const combinadas = new Map();

    for (let i = 0; i < lineas.length; i += 1) {
      const renglon = i + 1;
      const linea = lineas[i];

      if (!linea || typeof linea !== "object") {
        throw new Error(`Renglón ${renglon}: datos inválidos.`);
      }

      const idItemRaw = linea.idItem;
      const idItem =
        typeof idItemRaw === "boolean" ||
        idItemRaw === null ||
        idItemRaw === undefined ||
        String(idItemRaw).trim() === ""
          ? NaN
          : Number(idItemRaw);

      if (!Number.isInteger(idItem) || idItem <= 0) {
        throw new Error(`Renglón ${renglon}: el producto (idItem) debe ser un entero mayor a 0.`);
      }

      const cantRaw = linea.cantidad;
      const cantidad =
        typeof cantRaw === "boolean" ||
        cantRaw === null ||
        cantRaw === undefined ||
        String(cantRaw).trim() === ""
          ? NaN
          : Number(cantRaw);

      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10000) {
        throw new Error(`Renglón ${renglon}: la cantidad debe ser un entero entre 1 y 10000.`);
      }

      const costoRaw = linea.costo;
      const vieneCosto =
        costoRaw !== undefined &&
        costoRaw !== null &&
        !(typeof costoRaw === "string" && costoRaw.trim() === "");

      let costo = null;
      if (vieneCosto) {
        const costoNum = typeof costoRaw === "boolean" ? NaN : Number(costoRaw);
        if (!Number.isFinite(costoNum) || costoNum < 0) {
          throw new Error(`Renglón ${renglon}: el costo debe ser un número mayor o igual a 0.`);
        }
        costo = Math.round(costoNum * 100) / 100;
      }

      const previa = combinadas.get(idItem);
      if (previa) {
        previa.cantidad += cantidad;
        if (costo !== null) {
          previa.costo = costo;
        }
      } else {
        combinadas.set(idItem, { idItem, cantidad, costo });
      }
    }

    const lineasCombinadas = Array.from(combinadas.values());
    const ids = lineasCombinadas.map((l) => l.idItem);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const resItems = await client.query(
        "SELECT id_item, nombre, stock_actual, costo_referencia, es_servicio, activo FROM items WHERE id_item = ANY($1) FOR UPDATE",
        [ids]
      );

      const itemsPorId = new Map();
      for (const row of resItems.rows) {
        itemsPorId.set(Number(row.id_item), row);
      }

      for (const linea of lineasCombinadas) {
        const row = itemsPorId.get(linea.idItem);
        if (!row) {
          throw new Error(`No existe el producto #${linea.idItem}.`);
        }
        if (row.es_servicio) {
          throw new Error(`«${row.nombre}» es un servicio y no lleva existencias.`);
        }
        if (row.activo === false) {
          throw new Error(`«${row.nombre}» está desactivado.`);
        }
      }

      const lineasResultado = [];
      let totalPiezas = 0;

      for (const linea of lineasCombinadas) {
        const row = itemsPorId.get(linea.idItem);
        const stockAnterior = Number(row.stock_actual ?? 0);
        const stockActual = stockAnterior + linea.cantidad;
        const costoAnterior = Math.round((Number(row.costo_referencia ?? 0) || 0) * 100) / 100;
        const cambioCosto = linea.costo !== null && linea.costo !== costoAnterior;
        const costoNuevo = cambioCosto ? linea.costo : costoAnterior;

        if (cambioCosto) {
          await client.query(
            "UPDATE items SET stock_actual = stock_actual + $1, costo_referencia = $2 WHERE id_item = $3",
            [linea.cantidad, costoNuevo, linea.idItem]
          );
        } else {
          await client.query(
            "UPDATE items SET stock_actual = stock_actual + $1 WHERE id_item = $2",
            [linea.cantidad, linea.idItem]
          );
        }

        let comentario = "Entrada de mercancía";
        if (notaLimpia) {
          comentario += ` · ${notaLimpia}`;
        }
        if (cambioCosto) {
          comentario += ` · Costo: $${costoAnterior.toFixed(2)} → $${costoNuevo.toFixed(2)}`;
        }

        await client.query(
          `INSERT INTO movimientos_inventario (id_item, tipo_movimiento, cantidad, id_usuario, comentario)
           VALUES ($1, 'ENTRADA', $2, $3, $4)`,
          [linea.idItem, linea.cantidad, usuarioId, comentario]
        );

        lineasResultado.push({
          IdItem: linea.idItem,
          Nombre: row.nombre,
          Cantidad: linea.cantidad,
          StockAnterior: stockAnterior,
          StockActual: stockActual,
          CostoAnterior: costoAnterior,
          CostoNuevo: costoNuevo,
        });
        totalPiezas += linea.cantidad;
      }

      await client.query("COMMIT");

      return {
        lineas: lineasResultado,
        totalPiezas,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new InventarioService();
