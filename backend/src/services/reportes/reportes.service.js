const pool = require("../../config/db");

const { sqlVentaVigente } = require("../../utils/ventaVigente");
const { sqlGastoOperativo } = require("../../utils/gastoOperativo");

const BUSINESS_TZ = process.env.DB_TIMEZONE || process.env.APP_TIMEZONE || 'America/Mexico_City';

const BEST_SELLERS_ORDER_BY = {
  ingresos: '"Ingresos" DESC, "Unidades" DESC',
  unidades: '"Unidades" DESC, "Ingresos" DESC',
};

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function getDatePartsInTz(date, timeZone = BUSINESS_TZ) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour % 24,
    minute: map.minute,
    second: map.second,
  };
}

function getTzOffsetMs(date, timeZone = BUSINESS_TZ) {
  const p = getDatePartsInTz(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - date.getTime();
}

function zonedMidnightToUtc(year, month, day, timeZone = BUSINESS_TZ) {
  const utcGuess = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const offset1 = getTzOffsetMs(new Date(utcGuess), timeZone);
  const candidate = new Date(utcGuess - offset1);
  const offset2 = getTzOffsetMs(candidate, timeZone);
  return new Date(utcGuess - offset2);
}

function parseRange(rangeRaw) {
  const range = (rangeRaw ?? "7d").toString().toLowerCase();
  if (range === "today" || range === "hoy" || range === "1d" || range === "dia") {
    return { key: "today", days: 1, isToday: true };
  }
  if (range === "7d" || range === "week" || range === "semana") {
    return { key: "7d", days: 7 };
  }
  if (range === "30d" || range === "1m" || range === "month" || range === "mes") {
    return { key: "30d", days: 30 };
  }
  if (range === "90d" || range === "3m" || range === "3months" || range === "tresmeses") {
    return { key: "90d", days: 90 };
  }
  if (range === "365d" || range === "1y" || range === "ano" || range === "anio" || range === "year") {
    return { key: "365d", days: 365 };
  }
  throw new Error("Rango inválido. Usa range=today|7d|30d|90d|365d");
}

function rangeStartDate(rangeObj, now = new Date(), timeZone = BUSINESS_TZ) {
  const days = Math.max(1, Number(typeof rangeObj === "object" ? rangeObj?.days : rangeObj) || 1);
  const { year, month, day } = getDatePartsInTz(now, timeZone);
  const targetUtc = new Date(Date.UTC(year, month - 1, day - (days - 1)));
  return zonedMidnightToUtc(
    targetUtc.getUTCFullYear(),
    targetUtc.getUTCMonth() + 1,
    targetUtc.getUTCDate(),
    timeZone
  );
}

function errorSolicitud(mensaje) {
  const err = new Error(mensaje);
  err.status = 400;
  return err;
}

function parseMes(valor) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(valor ?? "").trim());
  if (!m) throw errorSolicitud("Mes inválido. Usa el formato AAAA-MM.");
  return { year: Number(m[1]), month: Number(m[2]) };
}

function claveMes({ year, month }) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function sumarMeses({ year, month }, n) {
  const d = new Date(Date.UTC(year, month - 1 + n, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

function diasDelMes({ year, month }) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

class ReportesService {
  /**
   * Compara dos meses calendario. Si uno es el mes en curso y `mismosDias` está activo,
   * ambos se cuentan solo hasta el día de hoy para que la comparación sea pareja.
   */
  async compararMeses({ mesA, mesB, mismosDias = true } = {}, now = new Date()) {
    const hoy = getDatePartsInTz(now);
    const actual = { year: hoy.year, month: hoy.month };
    const a = mesA ? parseMes(mesA) : actual;
    const b = mesB ? parseMes(mesB) : sumarMeses(a, -1);

    const claveActual = claveMes(actual);
    if (claveMes(a) > claveActual || claveMes(b) > claveActual) {
      throw errorSolicitud("No se puede comparar un mes que todavía no empieza.");
    }

    const incluyeActual = claveMes(a) === claveActual || claveMes(b) === claveActual;
    const diaCorte = incluyeActual && mismosDias ? hoy.day : null;

    const [periodoA, periodoB, primerMes] = await Promise.all([
      this._totalesDelMes(a, diaCorte),
      this._totalesDelMes(b, diaCorte),
      this._primerMesConVentas(),
    ]);

    const meses = [];
    for (let m = actual; claveMes(m) >= (primerMes || claveActual) && meses.length < 120; m = sumarMeses(m, -1)) {
      meses.push(claveMes(m));
    }

    return { mesA: periodoA, mesB: periodoB, incluyeMesActual: incluyeActual, diaCorte, meses };
  }

  async _primerMesConVentas() {
    const { rows } = await pool.query(
      `SELECT to_char(timezone($1, MIN(fecha_venta) AT TIME ZONE 'UTC'), 'YYYY-MM') AS "PrimerMes" FROM ventas`,
      [BUSINESS_TZ]
    );
    return rows[0]?.PrimerMes || null;
  }

  async _totalesDelMes(mes, diaCorte) {
    const ultimoDia = Math.min(diaCorte ?? 31, diasDelMes(mes));
    const siguiente = new Date(Date.UTC(mes.year, mes.month - 1, ultimoDia + 1));
    const params = [
      zonedMidnightToUtc(mes.year, mes.month, 1),
      zonedMidnightToUtc(siguiente.getUTCFullYear(), siguiente.getUTCMonth() + 1, siguiente.getUTCDate()),
    ];

    // Mismas reglas que el resumen general: ventas vigentes, gastos operativos y devoluciones aparte.
    const [ventasRes, movimientosRes] = await Promise.all([
      pool.query(
        `
          SELECT COALESCE(SUM(v.total), 0) AS "Ventas", COUNT(v.id_venta) AS "Tickets"
          FROM ventas v
          WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
            AND v.fecha_venta < ($2::timestamptz AT TIME ZONE 'UTC')
            AND ${sqlVentaVigente("v")}
            AND COALESCE(v.total, 0) <> 0
        `,
        params
      ),
      pool.query(
        `
          SELECT
            COALESCE(SUM(m.monto) FILTER (WHERE ${sqlGastoOperativo("m")}), 0) AS "Gastos",
            COALESCE(SUM(m.monto) FILTER (WHERE m.tipo_movimiento = 'DEVOLUCION'), 0) AS "Devoluciones"
          FROM movimientos_caja m
          WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
            AND m.fecha_hora < ($2::timestamptz AT TIME ZONE 'UTC')
            AND COALESCE(m.monto, 0) > 0
        `,
        params
      ),
    ]);

    const ventas = round2(ventasRes.rows[0]?.Ventas || 0);
    const tickets = Number(ventasRes.rows[0]?.Tickets || 0);
    const gastos = round2(movimientosRes.rows[0]?.Gastos || 0);
    const devoluciones = round2(movimientosRes.rows[0]?.Devoluciones || 0);
    return {
      mes: claveMes(mes),
      ultimoDia,
      ventas,
      tickets,
      ticketPromedio: tickets > 0 ? round2(ventas / tickets) : 0,
      devoluciones,
      gastos,
      ventasMenosGastos: round2(ventas - devoluciones - gastos),
    };
  }

  rangeStartDate(rangeObj, now = new Date(), timeZone = BUSINESS_TZ) {
    return rangeStartDate(rangeObj, now, timeZone);
  }

  async getResumenGeneral({ range } = {}) {
    const rangeObj = parseRange(range);
    const desde = rangeStartDate(rangeObj);

    // Reglas compartidas con caja: ver utils/ventaVigente.js y utils/gastoOperativo.js.
    const vigente = sqlVentaVigente("v");
    const gastoOperativo = sqlGastoOperativo("m");

    // 1. Resumen de ventas
    const ventasQuery = `
      SELECT
        COALESCE(SUM(v.total), 0) AS "TotalVentas",
        COALESCE(SUM(v.subtotal), 0) AS "SubtotalVentas",
        COALESCE(SUM(v.monto_iva), 0) AS "IvaVentas",
        COALESCE(COUNT(v.id_venta), 0) AS "TotalTickets"
      FROM ventas v
      WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND ${vigente}
        AND COALESCE(v.total, 0) <> 0
    `;

    // 2. Resumen de gastos (gastos operativos reales: excluye anulados y devoluciones de préstamo)
    const gastosQuery = `
      SELECT
        COALESCE(SUM(m.monto), 0) AS "TotalGastos",
        COALESCE(COUNT(m.id_movimiento), 0) AS "TotalMovimientosGastos"
      FROM movimientos_caja m
      WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND ${gastoOperativo}
        AND COALESCE(m.monto, 0) > 0
    `;

    // 2.b Devoluciones de ventas de días anteriores registradas en el rango (todas las formas de pago).
    // No son gasto: restan de las ventas netas.
    const devolucionesQuery = `
      SELECT COALESCE(SUM(m.monto), 0) AS "TotalDevoluciones"
      FROM movimientos_caja m
      WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND m.tipo_movimiento = 'DEVOLUCION'
        AND COALESCE(m.monto, 0) > 0
    `;

    // 2.c Ganancia estimada opcional (solo productos con dinero > 0 y costo > 0 en ventas COMPLETADA).
    const gananciaEstimadaQuery = `
      SELECT
        COALESCE(SUM(
          CASE
            WHEN COALESCE(i.es_servicio, FALSE) = FALSE
             AND COALESCE(dv.subtotal_neto, dv.subtotal) > 0
            THEN COALESCE(dv.subtotal_neto, dv.subtotal)
            ELSE 0
          END
        ), 0) AS "VentasProductos",
        COALESCE(SUM(
          CASE
            WHEN COALESCE(i.es_servicio, FALSE) = FALSE
             AND COALESCE(dv.subtotal_neto, dv.subtotal) > 0
             AND COALESCE(dv.costo_unitario_snapshot, NULLIF(i.costo_referencia, 0)) > 0
            THEN COALESCE(dv.subtotal_neto, dv.subtotal)
            ELSE 0
          END
        ), 0) AS "VentasConCosto",
        COALESCE(SUM(
          CASE
            WHEN COALESCE(i.es_servicio, FALSE) = FALSE
             AND COALESCE(dv.subtotal_neto, dv.subtotal) > 0
             AND COALESCE(dv.costo_unitario_snapshot, NULLIF(i.costo_referencia, 0)) > 0
            THEN dv.cantidad * COALESCE(dv.costo_unitario_snapshot, NULLIF(i.costo_referencia, 0))
            ELSE 0
          END
        ), 0) AS "CostoProductos",
        COALESCE(SUM(
          CASE
            WHEN COALESCE(i.es_servicio, FALSE) = TRUE
             AND COALESCE(dv.subtotal_neto, dv.subtotal) > 0
            THEN COALESCE(dv.subtotal_neto, dv.subtotal)
            ELSE 0
          END
        ), 0) AS "VentasServicios"
      FROM detalle_ventas dv
      JOIN ventas v ON v.id_venta = dv.id_venta
      LEFT JOIN items i ON i.id_item = dv.id_item
      WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND v.estado = 'COMPLETADA'
        AND COALESCE(v.total, 0) <> 0
    `;

    // 3. Desglose por métodos de pago
    const metodosQuery = `
      SELECT
        COALESCE(NULLIF(TRIM(v.metodo_pago), ''), 'Efectivo') AS "MetodoPago",
        COALESCE(SUM(v.total), 0) AS "Total",
        COUNT(v.id_venta) AS "Tickets"
      FROM ventas v
      WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND ${vigente}
        AND COALESCE(v.total, 0) <> 0
      GROUP BY 1
      ORDER BY "Total" DESC
    `;

    // 4. Tendencia por día (ventas vs gastos)
    const tendenciaQuery = `
      SELECT
        d.fecha::text AS "Fecha",
        COALESCE(v_agg.total_ventas, 0) AS "Ventas",
        COALESCE(v_agg.tickets, 0) AS "Tickets",
        COALESCE(g_agg.total_gastos, 0) AS "Gastos",
        COALESCE(d_agg.total_devoluciones, 0) AS "Devoluciones",
        (COALESCE(v_agg.total_ventas, 0) - COALESCE(d_agg.total_devoluciones, 0) - COALESCE(g_agg.total_gastos, 0)) AS "Ganancia"
      FROM (
        SELECT DISTINCT DATE(timezone($2, fecha AT TIME ZONE 'UTC')) AS fecha
        FROM (
          SELECT v.fecha_venta AS fecha
          FROM ventas v
          WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
            AND ${vigente}
            AND COALESCE(v.total, 0) <> 0
          UNION
          SELECT m.fecha_hora AS fecha
          FROM movimientos_caja m
          WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
            AND COALESCE(m.monto, 0) > 0
            AND (${gastoOperativo} OR m.tipo_movimiento = 'DEVOLUCION')
        ) all_fechas
      ) d
      LEFT JOIN (
        SELECT
          DATE(timezone($2, v.fecha_venta AT TIME ZONE 'UTC')) AS fecha,
          SUM(v.total) AS total_ventas,
          COUNT(v.id_venta) AS tickets
        FROM ventas v
        WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
          AND ${vigente}
          AND COALESCE(v.total, 0) <> 0
        GROUP BY 1
      ) v_agg ON v_agg.fecha = d.fecha
      LEFT JOIN (
        SELECT
          DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) AS fecha,
          SUM(m.monto) AS total_gastos
        FROM movimientos_caja m
        WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
          AND ${gastoOperativo}
          AND COALESCE(m.monto, 0) > 0
        GROUP BY 1
      ) g_agg ON g_agg.fecha = d.fecha
      LEFT JOIN (
        SELECT
          DATE(timezone($2, m.fecha_hora AT TIME ZONE 'UTC')) AS fecha,
          SUM(m.monto) AS total_devoluciones
        FROM movimientos_caja m
        WHERE m.fecha_hora >= ($1::timestamptz AT TIME ZONE 'UTC')
          AND m.tipo_movimiento = 'DEVOLUCION'
          AND COALESCE(m.monto, 0) > 0
        GROUP BY 1
      ) d_agg ON d_agg.fecha = d.fecha
      ORDER BY d.fecha ASC
    `;

    // 5. Desempeño por vendedor
    const vendedoresQuery = `
      SELECT
        v.id_usuario AS "IdUsuario",
        COALESCE(u.nombre_completo, u.username, 'Sin asignar') AS "NombreVendedor",
        COALESCE(SUM(v.total), 0) AS "Total",
        COUNT(v.id_venta) AS "Tickets"
      FROM ventas v
      LEFT JOIN usuarios u ON u.id_usuario = v.id_usuario
      WHERE v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND ${vigente}
        AND COALESCE(v.total, 0) <> 0
      GROUP BY v.id_usuario, "NombreVendedor"
      ORDER BY "Total" DESC
    `;

    const [ventasRes, gastosRes, metodosRes, tendenciaRes, vendedoresRes, devolucionesRes, gananciaEstimadaRes] = await Promise.all([
      pool.query(ventasQuery, [desde]),
      pool.query(gastosQuery, [desde]),
      pool.query(metodosQuery, [desde]),
      pool.query(tendenciaQuery, [desde, BUSINESS_TZ]),
      pool.query(vendedoresQuery, [desde]),
      pool.query(devolucionesQuery, [desde]),
      pool.query(gananciaEstimadaQuery, [desde]),
    ]);

    const vRow = ventasRes.rows[0] || {};
    const gRow = gastosRes.rows[0] || {};
    const geRow = gananciaEstimadaRes.rows[0] || {};

    const totalVentas = Number(vRow.TotalVentas || 0);
    const subtotalVentas = Number(vRow.SubtotalVentas || 0);
    const ivaVentas = Number(vRow.IvaVentas || 0);
    const totalTickets = Number(vRow.TotalTickets || 0);

    const totalGastos = Number(gRow.TotalGastos || 0);
    const totalMovimientosGastos = Number(gRow.TotalMovimientosGastos || 0);

    const totalDevoluciones = Number(devolucionesRes.rows[0]?.TotalDevoluciones || 0);
    const ventasNetas = totalVentas - totalDevoluciones;

    const ventasMenosGastos = ventasNetas - totalGastos;
    const gananciaNeta = ventasMenosGastos;
    const margenGanancia = ventasNetas > 0 ? (gananciaNeta / ventasNetas) * 100 : 0;
    const ticketPromedio = totalTickets > 0 ? totalVentas / totalTickets : 0;

    const ventasProductos = round2(geRow.VentasProductos || 0);
    const ventasConCosto = round2(geRow.VentasConCosto || 0);
    const costoProductos = round2(geRow.CostoProductos || 0);
    const ventasServicios = round2(geRow.VentasServicios || 0);
    const gananciaEstimadaValor = ventasConCosto > 0 ? round2(ventasConCosto - costoProductos) : null;
    const cobertura = ventasProductos > 0
      ? Math.round(((ventasConCosto / ventasProductos) * 100 + Number.EPSILON) * 10) / 10
      : 0;

    return {
      range: rangeObj.key,
      desde: desde.toISOString(),
      hasta: new Date().toISOString(),
      resumen: {
        totalVentas,
        subtotalVentas,
        ivaVentas,
        totalTickets,
        ticketPromedio,
        totalGastos,
        totalMovimientosGastos,
        totalDevoluciones,
        ventasNetas,
        ventasMenosGastos,
        gananciaNeta,
        margenGanancia,
      },
      gananciaEstimada: {
        ventasProductos,
        ventasConCosto,
        costo: costoProductos,
        ganancia: gananciaEstimadaValor,
        cobertura,
        ventasServicios,
      },
      metodosPago: metodosRes.rows.map((r) => ({
        metodo: r.MetodoPago,
        total: Number(r.Total || 0),
        tickets: Number(r.Tickets || 0),
        porcentaje: totalVentas > 0 ? (Number(r.Total || 0) / totalVentas) * 100 : 0,
      })),
      tendenciaDiaria: tendenciaRes.rows.map((r) => {
        const ventasMenosGastosDia = Number(r.Ganancia || 0);
        return {
          fecha: r.Fecha,
          ventas: Number(r.Ventas || 0),
          tickets: Number(r.Tickets || 0),
          gastos: Number(r.Gastos || 0),
          devoluciones: Number(r.Devoluciones || 0),
          ventasMenosGastos: ventasMenosGastosDia,
          ganancia: ventasMenosGastosDia,
        };
      }),
      vendedores: vendedoresRes.rows.map((r) => ({
        idUsuario: r.IdUsuario,
        nombre: r.NombreVendedor,
        total: Number(r.Total || 0),
        tickets: Number(r.Tickets || 0),
        porcentaje: totalVentas > 0 ? (Number(r.Total || 0) / totalVentas) * 100 : 0,
      })),
    };
  }

  async getBestSellers({ range, limit, orden } = {}) {
    const ordenNormalizado =
      orden === undefined || orden === null || String(orden).trim() === ""
        ? "ingresos"
        : String(orden).trim().toLowerCase();

    if (!Object.prototype.hasOwnProperty.call(BEST_SELLERS_ORDER_BY, ordenNormalizado)) {
      throw new Error("Orden inválido. Usa orden=ingresos|unidades");
    }

    const orderBySql = BEST_SELLERS_ORDER_BY[ordenNormalizado];
    const rangeObj = parseRange(range);
    const lim = Math.max(1, Math.min(100, Number(limit) || 10));
    const desde = rangeStartDate(rangeObj);

    const query = `
      SELECT
        dv.id_item AS "IdItem",
        COALESCE(NULLIF(TRIM(i.nombre), ''), MAX(NULLIF(TRIM(dv.nombre_item_snapshot), ''))) AS "Nombre",
        COALESCE(c.nombre, 'Sin categoría') AS "Categoria",
        SUM(dv.cantidad) AS "Unidades",
        SUM(COALESCE(dv.subtotal_neto, dv.subtotal)) AS "Ingresos",
        COALESCE(i.stock_actual, 0) AS "StockActual",
        COALESCE(i.stock_minimo, 1) AS "StockMinimo",
        COALESCE(i.costo_referencia, 0)::numeric AS "CostoReferencia"
      FROM detalle_ventas dv
      JOIN ventas v ON v.id_venta = dv.id_venta
      LEFT JOIN items i ON i.id_item = dv.id_item
      LEFT JOIN categorias c ON c.id_categoria = i.id_categoria
      WHERE dv.id_item IS NOT NULL
        AND v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
        AND ${sqlVentaVigente("v")}
        AND COALESCE(v.total, 0) <> 0
      GROUP BY dv.id_item, i.nombre, c.nombre, i.stock_actual, i.stock_minimo, i.costo_referencia
      ORDER BY ${orderBySql}
      LIMIT $2
    `;

    const { rows } = await pool.query(query, [desde, lim]);
    return {
      range: rangeObj.key,
      desde: desde.toISOString(),
      hasta: new Date().toISOString(),
      limit: lim,
      orden: ordenNormalizado,
      data: rows.map((r) => ({
        IdItem: r.IdItem,
        Nombre: r.Nombre,
        Categoria: r.Categoria,
        Unidades: Number(r.Unidades || 0),
        Ingresos: Number(r.Ingresos || 0),
        StockActual: Number(r.StockActual || 0),
        StockMinimo: Number(r.StockMinimo || 1),
        CostoReferencia: Number(r.CostoReferencia || 0),
      })),
    };
  }

  async getWorstSellers({ range, limit, incluyeInactivos } = {}) {
    const rangeObj = parseRange(range);
    const lim = Math.max(1, Math.min(100, Number(limit) || 10));
    const desde = rangeStartDate(rangeObj);

    const onlyActivos = !Boolean(incluyeInactivos);

    // Incluye items con 0 ventas en el periodo.
    // Usamos agregación condicional para no contar ventas fuera de rango y mantener LEFT JOIN.
    const query = `
      SELECT
        i.id_item AS "IdItem",
        i.nombre AS "Nombre",
        COALESCE(SUM(
          CASE
            WHEN v.id_venta IS NOT NULL
             AND v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
             AND ${sqlVentaVigente("v")}
             AND COALESCE(v.total, 0) <> 0
            THEN dv.cantidad
            ELSE 0
          END
        ), 0) AS "Unidades",
        COALESCE(SUM(
          CASE
            WHEN v.id_venta IS NOT NULL
             AND v.fecha_venta >= ($1::timestamptz AT TIME ZONE 'UTC')
             AND ${sqlVentaVigente("v")}
             AND COALESCE(v.total, 0) <> 0
            THEN COALESCE(dv.subtotal_neto, dv.subtotal)
            ELSE 0
          END
        ), 0) AS "Ingresos"
      FROM items i
      LEFT JOIN detalle_ventas dv ON dv.id_item = i.id_item
      LEFT JOIN ventas v ON v.id_venta = dv.id_venta
      WHERE ($2::boolean = true OR i.activo = true)
      GROUP BY i.id_item, i.nombre
      ORDER BY "Unidades" ASC, "Ingresos" ASC, i.nombre ASC
      LIMIT $3
    `;

    const { rows } = await pool.query(query, [desde, !onlyActivos, lim]);
    return {
      range: rangeObj.key,
      desde: desde.toISOString(),
      hasta: new Date().toISOString(),
      limit: lim,
      data: rows.map((r) => ({
        IdItem: r.IdItem,
        Nombre: r.Nombre,
        Unidades: Number(r.Unidades || 0),
        Ingresos: Number(r.Ingresos || 0),
      })),
    };
  }

  async getReporteItem(idItem, { range } = {}) {
    const id = Number(idItem);
    if (!Number.isFinite(id) || id <= 0) throw new Error("IdItem inválido");

    const rangeObj = parseRange(range);
    const desde = rangeStartDate(rangeObj);

    const itemRes = await pool.query(
      `SELECT id_item AS "IdItem", nombre AS "Nombre" FROM items WHERE id_item = $1 LIMIT 1`,
      [id]
    );
    if (itemRes.rows.length === 0) throw new Error("Item no encontrado");
    const item = itemRes.rows[0];

    const resumenQuery = `
      SELECT
        COALESCE(SUM(dv.cantidad), 0) AS "Unidades",
        COALESCE(SUM(COALESCE(dv.subtotal_neto, dv.subtotal)), 0) AS "Ingresos",
        COALESCE(COUNT(DISTINCT v.id_venta), 0) AS "Tickets"
      FROM detalle_ventas dv
      JOIN ventas v ON v.id_venta = dv.id_venta
      WHERE dv.id_item = $1
        AND v.fecha_venta >= ($2::timestamptz AT TIME ZONE 'UTC')
        AND ${sqlVentaVigente("v")}
        AND COALESCE(v.total, 0) <> 0
    `;

    const byDayQuery = `
      SELECT
        DATE(timezone($3, v.fecha_venta AT TIME ZONE 'UTC')) AS "Fecha",
        COALESCE(SUM(dv.cantidad), 0) AS "Unidades",
        COALESCE(SUM(COALESCE(dv.subtotal_neto, dv.subtotal)), 0) AS "Ingresos"
      FROM detalle_ventas dv
      JOIN ventas v ON v.id_venta = dv.id_venta
      WHERE dv.id_item = $1
        AND v.fecha_venta >= ($2::timestamptz AT TIME ZONE 'UTC')
        AND ${sqlVentaVigente("v")}
        AND COALESCE(v.total, 0) <> 0
      GROUP BY DATE(timezone($3, v.fecha_venta AT TIME ZONE 'UTC'))
      ORDER BY "Fecha" ASC
    `;

    const [resumenRes, byDayRes] = await Promise.all([
      pool.query(resumenQuery, [id, desde]),
      pool.query(byDayQuery, [id, desde, BUSINESS_TZ]),
    ]);

    const resumen = resumenRes.rows[0] || { Unidades: 0, Ingresos: 0, Tickets: 0 };
    const unidades = Number(resumen.Unidades || 0);
    const ingresos = Number(resumen.Ingresos || 0);
    const tickets = Number(resumen.Tickets || 0);

    return {
      range: rangeObj.key,
      desde: desde.toISOString(),
      hasta: new Date().toISOString(),
      item,
      resumen: {
        Unidades: unidades,
        Ingresos: ingresos,
        Tickets: tickets,
        PrecioPromedio: unidades > 0 ? ingresos / unidades : 0,
      },
      porDia: (byDayRes.rows || []).map((r) => ({
        Fecha: r.Fecha,
        Unidades: Number(r.Unidades || 0),
        Ingresos: Number(r.Ingresos || 0),
      })),
    };
  }

  async getStockEstancado({ minDias, limit, idCategoria, soloConStock = true } = {}) {
    let minDiasNum = 90;
    if (minDias !== undefined && minDias !== null && String(minDias).trim() !== "") {
      const parsed = Number(minDias);
      if (!Number.isFinite(parsed) || parsed < 0) {
        throw new Error("minDias inválido. Debe ser un número mayor o igual a 0.");
      }
      minDiasNum = parsed;
    }

    const baseParams = [BUSINESS_TZ];
    const conditions = [
      `i.es_servicio = FALSE`,
      `i.activo = TRUE`,
    ];

    if (String(soloConStock).toLowerCase() !== "false") {
      conditions.push(`i.stock_actual > 0`);
    }

    if (idCategoria !== undefined && idCategoria !== null && String(idCategoria).trim() !== "") {
      const catId = Number(idCategoria);
      if (!Number.isInteger(catId) || catId <= 0 || catId > 2147483647) {
        throw new Error("idCategoria inválido.");
      }
      baseParams.push(catId);
      conditions.push(`i.id_categoria = $${baseParams.length}`);
    }

    const diasSinRotacionExpr = `(timezone($1, now())::date - DATE(timezone($1, MAX(v.fecha_venta) AT TIME ZONE 'UTC')))`;
    let havingClause = "";
    if (minDiasNum > 0) {
      baseParams.push(minDiasNum);
      havingClause = `HAVING (MAX(v.fecha_venta) IS NULL OR ${diasSinRotacionExpr} >= $${baseParams.length})`;
    }

    const listParams = [...baseParams];
    let limitClause = "";
    if (limit !== undefined && limit !== null && String(limit).trim() !== "") {
      const lim = Math.max(1, Math.min(500, Number(limit) || 20));
      listParams.push(lim);
      limitClause = `LIMIT $${listParams.length}`;
    }

    const vigente = sqlVentaVigente("v");

    const baseSelect = `
      SELECT
        i.id_item AS "id_item",
        i.nombre AS "producto",
        COALESCE(c.nombre, 'Sin categoría') AS "categoria",
        i.stock_actual AS "stock_actual",
        CASE
          WHEN i.costo_referencia IS NOT NULL AND i.costo_referencia > 0
          THEN i.costo_referencia::numeric
          ELSE NULL
        END AS "costo_referencia",
        CASE
          WHEN i.costo_referencia IS NOT NULL AND i.costo_referencia > 0
          THEN ROUND((i.stock_actual * i.costo_referencia)::numeric, 2)
          ELSE NULL
        END AS "capital_estancado",
        CASE
          WHEN MAX(v.fecha_venta) IS NULL THEN 'Nunca'
          ELSE ${diasSinRotacionExpr}::text
        END AS "dias_sin_rotacion",
        MAX(v.fecha_venta) AS "ultima_fecha_venta"
      FROM items i
      LEFT JOIN categorias c ON i.id_categoria = c.id_categoria
      LEFT JOIN detalle_ventas dv ON i.id_item = dv.id_item
      LEFT JOIN ventas v ON dv.id_venta = v.id_venta AND ${vigente} AND COALESCE(v.total, 0) <> 0
      WHERE ${conditions.join(" AND ")}
      GROUP BY i.id_item, i.nombre, c.nombre, i.stock_actual, i.costo_referencia
      ${havingClause}
    `;

    const query = `
      ${baseSelect}
      ORDER BY "capital_estancado" DESC NULLS LAST, i.stock_actual DESC, i.nombre ASC
      ${limitClause}
    `;

    const resumenQuery = `
      SELECT
        COALESCE(SUM(t.capital_estancado), 0) AS "totalCapitalEstancado",
        COALESCE(SUM(t.stock_actual), 0) AS "totalUnidadesEstancadas",
        COUNT(*)::int AS "totalProductos",
        COUNT(*) FILTER (WHERE t.costo_referencia IS NULL)::int AS "productosSinCosto"
      FROM (
        ${baseSelect}
      ) t
    `;

    const [listRes, resumenRes] = await Promise.all([
      pool.query(query, listParams),
      pool.query(resumenQuery, baseParams),
    ]);

    const data = (listRes.rows || []).map((r) => {
      const costoRaw = r.costo_referencia;
      const capitalRaw = r.capital_estancado;
      const tieneCosto =
        costoRaw !== null &&
        costoRaw !== undefined &&
        Number.isFinite(Number(costoRaw)) &&
        Number(costoRaw) > 0;

      return {
        id_item: r.id_item,
        producto: r.producto,
        categoria: r.categoria,
        stock_actual: Number(r.stock_actual || 0),
        costo_referencia: tieneCosto ? Number(costoRaw) : null,
        capital_estancado:
          tieneCosto && capitalRaw !== null && capitalRaw !== undefined
            ? Number(capitalRaw)
            : null,
        dias_sin_rotacion: r.dias_sin_rotacion,
        ultima_fecha_venta: r.ultima_fecha_venta,
      };
    });

    const rRow = resumenRes.rows?.[0] || {};
    const totalCapitalEstancado = round2(rRow.totalCapitalEstancado || 0);
    const totalUnidadesEstancadas = Number(rRow.totalUnidadesEstancadas || 0);
    const totalProductos = Number(rRow.totalProductos ?? data.length);
    const productosSinCosto = Number(
      rRow.productosSinCosto ?? data.filter((item) => item.costo_referencia === null).length
    );

    return {
      minDias: minDiasNum,
      totalItems: data.length,
      resumenFinanciero: {
        totalCapitalEstancado,
        totalUnidadesEstancadas,
        totalProductos,
        productosSinCosto,
      },
      data,
    };
  }
}

module.exports = new ReportesService();
