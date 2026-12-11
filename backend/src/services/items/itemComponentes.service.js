const pool = require("../../config/db");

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

function mapearComponente(row) {
  return {
    IdItemComponente: row.id_item_componente,
    IdItemPadre: row.id_item_padre,
    IdItem: row.id_item_hijo,
    IdItemHijo: row.id_item_hijo,
    Nombre: row.nombre,
    Cantidad: Number(row.cantidad) || 1,
    Orden: Number(row.orden) || 0,
    StockActual: row.stock_actual != null ? Number(row.stock_actual) : 0,
    CodigoUbicacion: row.codigo_ubicacion || null,
    PrecioVenta: row.precio_venta != null ? Number(row.precio_venta) : 0,
    EsServicio: Boolean(row.es_servicio),
    CompatibilidadMarca: row.compatibilidad_marca || null,
    ImagenUrl: row.imagen_url || null,
  };
}

function normalizarListaComponentes(cuerpo, idPadre) {
  const listaCruda = Array.isArray(cuerpo)
    ? cuerpo
    : Array.isArray(cuerpo?.componentes)
    ? cuerpo.componentes
    : Array.isArray(cuerpo?.Componentes)
    ? cuerpo.Componentes
    : null;

  if (!listaCruda) {
    throw crearError("Debes enviar una lista válida de componentes.", 400);
  }

  const vistos = new Set();
  const normalizados = [];

  for (let i = 0; i < listaCruda.length; i++) {
    const comp = listaCruda[i];
    if (!comp || typeof comp !== "object") {
      throw crearError("Cada componente debe ser un objeto válido.", 400);
    }

    const rawIdHijo = comp.idItemHijo ?? comp.IdItemHijo ?? comp.idItem ?? comp.IdItem ?? comp.id_item_hijo;
    const idItemHijo = Number(rawIdHijo);
    if (!Number.isInteger(idItemHijo) || idItemHijo <= 0) {
      throw crearError("Cada componente debe indicar un ID de refacción válido.", 400);
    }

    if (idItemHijo === idPadre) {
      throw crearError("Un artículo no puede ser componente de sí mismo.", 400);
    }

    if (vistos.has(idItemHijo)) {
      throw crearError("No se puede repetir la misma refacción en el kit.", 400);
    }
    vistos.add(idItemHijo);

    const rawCant = comp.cantidad ?? comp.Cantidad;
    const cantidad = Number(rawCant);
    if (!Number.isFinite(cantidad) || !Number.isInteger(cantidad) || cantidad <= 0) {
      throw crearError("La cantidad de cada componente debe ser un entero mayor a 0.", 400);
    }

    const rawOrden = comp.orden ?? comp.Orden;
    const orden =
      rawOrden !== undefined && rawOrden !== null && Number.isInteger(Number(rawOrden))
        ? Number(rawOrden)
        : i;

    normalizados.push({ idItemHijo, cantidad, orden });
  }

  normalizados.sort((a, b) => a.orden - b.orden);
  return normalizados.map((c, idx) => ({ ...c, orden: idx }));
}

class ItemComponentesService {
  async getComponentes(idPadreRaw) {
    const idPadre = parsearIdPositivo(idPadreRaw, "ID de artículo");
    const { rows } = await pool.query(
      `SELECT
         ic.id_item_componente,
         ic.id_item_padre,
         ic.id_item_hijo,
         ic.cantidad,
         ic.orden,
         h.nombre,
         h.stock_actual,
         h.codigo_ubicacion,
         h.precio_venta,
         h.es_servicio,
         h.compatibilidad_marca,
         h.imagen_url
       FROM item_componentes ic
       INNER JOIN items h ON h.id_item = ic.id_item_hijo
       WHERE ic.id_item_padre = $1
       ORDER BY ic.orden ASC, ic.id_item_componente ASC`,
      [idPadre]
    );
    return (rows || []).map(mapearComponente);
  }

  async reemplazarComponentes(idPadreRaw, cuerpo) {
    const idPadre = parsearIdPositivo(idPadreRaw, "ID de artículo");
    const componentes = normalizarListaComponentes(cuerpo, idPadre);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Verificar que el artículo padre exista
      const padreRes = await client.query(
        "SELECT id_item, es_servicio FROM items WHERE id_item = $1",
        [idPadre]
      );
      if (!padreRes.rows || padreRes.rows.length === 0) {
        throw crearError("El artículo padre no existe.", 404);
      }

      // Validar que todos los hijos existan y ninguno sea servicio
      if (componentes.length > 0) {
        const idsHijos = componentes.map((c) => c.idItemHijo);
        const hijosRes = await client.query(
          "SELECT id_item, nombre, es_servicio FROM items WHERE id_item = ANY($1::int[])",
          [idsHijos]
        );
        const mapaHijos = new Map((hijosRes.rows || []).map((r) => [Number(r.id_item), r]));

        for (const comp of componentes) {
          const hijo = mapaHijos.get(comp.idItemHijo);
          if (!hijo) {
            throw crearError(`La refacción #${comp.idItemHijo} no existe.`, 400);
          }
          if (hijo.es_servicio) {
            throw crearError(
              `El artículo "${hijo.nombre || `#${comp.idItemHijo}`}" es un servicio y no puede ser componente de un kit.`,
              400
            );
          }
        }
      }

      // Reemplazar lista completa
      await client.query("DELETE FROM item_componentes WHERE id_item_padre = $1", [idPadre]);

      for (const comp of componentes) {
        await client.query(
          `INSERT INTO item_componentes (id_item_padre, id_item_hijo, cantidad, orden)
           VALUES ($1, $2, $3, $4)`,
          [idPadre, comp.idItemHijo, comp.cantidad, comp.orden]
        );
      }

      // Sincronizar columnas legadas para compatibilidad con código que todavía lee items.id_item_refaccion
      if (componentes.length > 0) {
        const primero = componentes[0];
        await client.query(
          "UPDATE items SET id_item_refaccion = $1, cantidad_refaccion = $2 WHERE id_item = $3",
          [primero.idItemHijo, primero.cantidad, idPadre]
        );
      } else {
        await client.query(
          "UPDATE items SET id_item_refaccion = NULL, cantidad_refaccion = 1 WHERE id_item = $1",
          [idPadre]
        );
      }

      const finalRes = await client.query(
        `SELECT
           ic.id_item_componente,
           ic.id_item_padre,
           ic.id_item_hijo,
           ic.cantidad,
           ic.orden,
           h.nombre,
           h.stock_actual,
           h.codigo_ubicacion,
           h.precio_venta,
           h.es_servicio,
           h.compatibilidad_marca,
           h.imagen_url
         FROM item_componentes ic
         INNER JOIN items h ON h.id_item = ic.id_item_hijo
         WHERE ic.id_item_padre = $1
         ORDER BY ic.orden ASC, ic.id_item_componente ASC`,
        [idPadre]
      );

      await client.query("COMMIT");
      return (finalRes.rows || []).map(mapearComponente);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new ItemComponentesService();
