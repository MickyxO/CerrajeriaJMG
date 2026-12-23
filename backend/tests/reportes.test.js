const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const app = require("../src/index");
const pool = require("../src/config/db");
const { mockPool } = require("pg");
const ReportesService = require("../src/services/reportes/reportes.service");

describe("GET /reportes/stock-estancado - Reporte de Inventario con Menos Movimiento", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPool.query.mockImplementation(async () => ({ rows: [], rowCount: 0 }));
  });

  it("Debe devolver productos con stock estancado, cálculo de capital y rotación", async () => {
    const res = await request(app).get("/reportes/stock-estancado?limit=5").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("resumenFinanciero");
    expect(res.body.resumenFinanciero).toHaveProperty("totalCapitalEstancado");
    expect(res.body.resumenFinanciero).toHaveProperty("totalUnidadesEstancadas");

    if (res.body.data.length > 0) {
      const item = res.body.data[0];
      expect(item).toHaveProperty("producto");
      expect(item).toHaveProperty("categoria");
      expect(item).toHaveProperty("stock_actual");
      expect(item).toHaveProperty("capital_estancado");
      expect(item).toHaveProperty("dias_sin_rotacion");
      // Debe ser un número como string o el string 'Nunca'
      expect(typeof item.dias_sin_rotacion).toBe("string");
    }
  });

  it("Debe responder correctamente al filtrar por minDias", async () => {
    const res = await request(app).get("/reportes/stock-estancado?minDias=30&limit=5").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("rangeStartDate calcula inicio a las 00:00 en BUSINESS_TZ para today, 7d, 30d, 90d y 365d", () => {
    // 2026-12-24 02:30 UTC corresponde al 2026-12-23 20:30 en America/Mexico_City (UTC-6)
    const now = new Date("2026-12-24T02:30:00.000Z");

    expect(ReportesService.rangeStartDate({ key: "today", days: 1, isToday: true }, now, "America/Mexico_City").toISOString())
      .toBe("2026-12-23T06:00:00.000Z");
    expect(ReportesService.rangeStartDate({ key: "7d", days: 7 }, now, "America/Mexico_City").toISOString())
      .toBe("2026-12-17T06:00:00.000Z");
    expect(ReportesService.rangeStartDate({ key: "30d", days: 30 }, now, "America/Mexico_City").toISOString())
      .toBe("2026-11-24T06:00:00.000Z");
    expect(ReportesService.rangeStartDate({ key: "90d", days: 90 }, now, "America/Mexico_City").toISOString())
      .toBe("2026-09-25T06:00:00.000Z");
    expect(ReportesService.rangeStartDate({ key: "365d", days: 365 }, now, "America/Mexico_City").toISOString())
      .toBe("2025-12-24T06:00:00.000Z");
  });

  it("resumen-general usa sqlGastoOperativo, agrega ventasMenosGastos y calcula gananciaEstimada y cobertura", async () => {
    const consultas = [];
    mockPool.query.mockImplementation(async (sql) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      consultas.push(q);

      if (q.includes('AS "TotalVentas"')) {
        return { rows: [{ TotalVentas: 600, SubtotalVentas: 600, IvaVentas: 0, TotalTickets: 3 }], rowCount: 1 };
      }
      if (q.includes('AS "TotalGastos"')) {
        return { rows: [{ TotalGastos: 120, TotalMovimientosGastos: 1 }], rowCount: 1 };
      }
      if (q.includes('AS "TotalDevoluciones"')) {
        return { rows: [{ TotalDevoluciones: 50 }], rowCount: 1 };
      }
      if (q.includes('AS "VentasProductos"')) {
        // Producto $100 con costo 40 + producto $200 sin costo + servicio $300
        return {
          rows: [{ VentasProductos: 300, VentasConCosto: 100, CostoProductos: 40, VentasServicios: 300 }],
          rowCount: 1,
        };
      }
      if (q.includes('AS "MetodoPago"')) {
        return { rows: [{ MetodoPago: "Efectivo", Total: 600, Tickets: 3 }], rowCount: 1 };
      }
      if (q.includes("all_fechas")) {
        return {
          rows: [{ Fecha: "2026-12-23", Ventas: 600, Tickets: 3, Gastos: 120, Devoluciones: 50, Ganancia: 430 }],
          rowCount: 1,
        };
      }
      if (q.includes('AS "NombreVendedor"')) {
        return { rows: [{ IdUsuario: 1, NombreVendedor: "Admin", Total: 600, Tickets: 3 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/reportes/resumen-general?range=7d").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body.resumen.ventasNetas).toBe(550);
    expect(res.body.resumen.ventasMenosGastos).toBe(430);
    expect(res.body.resumen.gananciaNeta).toBe(430);
    expect(res.body.resumen).toHaveProperty("margenGanancia");
    expect(res.body.tendenciaDiaria[0].ventasMenosGastos).toBe(430);
    expect(res.body.tendenciaDiaria[0].ganancia).toBe(430);
    expect(res.body.gananciaEstimada).toEqual({
      ventasProductos: 300,
      ventasConCosto: 100,
      costo: 40,
      ganancia: 60,
      cobertura: 33.3,
      ventasServicios: 300,
    });

    const gastosSql = consultas.find((q) => q.includes('AS "TotalGastos"'));
    expect(gastosSql).toContain("NOT ILIKE '%devolución préstamo%'");
    expect(gastosSql).toContain("NOT LIKE '%[ANULADO]%'");
    expect(gastosSql).toContain("COALESCE(m.monto, 0) > 0");

    const tendenciaSql = consultas.find((q) => q.includes("all_fechas"));
    expect(tendenciaSql).toContain("NOT ILIKE '%devolución préstamo%'");
    expect(tendenciaSql).toContain("NOT LIKE '%[ANULADO]%'");
    expect(tendenciaSql).toContain("COALESCE(m.monto, 0) > 0");

    const gananciaSql = consultas.find((q) => q.includes('AS "VentasProductos"'));
    expect(gananciaSql).toContain("v.estado = 'COMPLETADA'");
    expect(gananciaSql).toContain("COALESCE(dv.costo_unitario_snapshot, NULLIF(i.costo_referencia, 0))");
    expect(gananciaSql).toContain("COALESCE(dv.subtotal_neto, dv.subtotal) > 0");
  });

  it("resumen-general devuelve ganancia null y cobertura 0 cuando ningún producto tiene costo", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      if (q.includes('AS "VentasProductos"')) {
        return {
          rows: [{ VentasProductos: 500, VentasConCosto: 0, CostoProductos: 0, VentasServicios: 200 }],
          rowCount: 1,
        };
      }
      if (q.includes('AS "TotalVentas"')) {
        return { rows: [{ TotalVentas: 700, SubtotalVentas: 700, IvaVentas: 0, TotalTickets: 2 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/reportes/resumen-general?range=30d").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body.gananciaEstimada).toEqual({
      ventasProductos: 500,
      ventasConCosto: 0,
      costo: 0,
      ganancia: null,
      cobertura: 0,
      ventasServicios: 200,
    });
  });

  it("best-sellers ordena en SQL por ingresos (defecto) o unidades, agrupa por id_item y valida orden", async () => {
    const consultas = [];
    mockPool.query.mockImplementation(async (sql, params) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      consultas.push({ q, params });
      return {
        rows: [{ IdItem: 99, Nombre: "Chapa cara", Categoria: "Chapas", Unidades: 1, Ingresos: 2500, StockActual: 2, StockMinimo: 1, CostoReferencia: 1000 }],
        rowCount: 1,
      };
    });

    const resIngresos = await request(app).get("/reportes/best-sellers?range=7d&limit=10").set(AUTH_HEADER);
    expect(resIngresos.statusCode).toBe(200);
    expect(resIngresos.body.orden).toBe("ingresos");
    const qIng = consultas[0].q;
    expect(qIng).toContain('ORDER BY "Ingresos" DESC, "Unidades" DESC');
    expect(qIng).not.toMatch(/GROUP BY[\s\S]*dv\.nombre_item_snapshot/);
    expect(qIng).toContain("COALESCE(NULLIF(TRIM(i.nombre), '')");

    const resUnidades = await request(app).get("/reportes/best-sellers?range=7d&limit=10&orden=unidades").set(AUTH_HEADER);
    expect(resUnidades.statusCode).toBe(200);
    expect(resUnidades.body.orden).toBe("unidades");
    expect(consultas[1].q).toContain('ORDER BY "Unidades" DESC, "Ingresos" DESC');

    const llamadasAntes = mockPool.query.mock.calls.length;
    const resInvalido = await request(app).get("/reportes/best-sellers?orden=invalido").set(AUTH_HEADER);
    expect(resInvalido.statusCode).toBe(400);
    const resProto = await request(app).get("/reportes/best-sellers?orden=constructor").set(AUTH_HEADER);
    expect(resProto.statusCode).toBe(400);
    expect(mockPool.query.mock.calls.length).toBe(llamadasAntes);
  });

  it("stock-estancado aplica minDias=90 por defecto en BUSINESS_TZ, respeta nulos y calcula totales sin LIMIT", async () => {
    const consultas = [];
    mockPool.query.mockImplementation(async (sql, params) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      consultas.push({ q, params });

      if (q.includes('AS "totalCapitalEstancado"')) {
        return {
          rows: [{ totalCapitalEstancado: 1500, totalUnidadesEstancadas: 25, totalProductos: 5, productosSinCosto: 2 }],
          rowCount: 1,
        };
      }
      return {
        rows: [
          {
            id_item: 1,
            producto: "Cerradura",
            categoria: "Chapas",
            stock_actual: 2,
            costo_referencia: 500,
            capital_estancado: 1000,
            dias_sin_rotacion: "120",
            ultima_fecha_venta: "2026-08-01T00:00:00.000Z",
          },
          {
            id_item: 2,
            producto: "Llave sin costo",
            categoria: "Llaves",
            stock_actual: 5,
            costo_referencia: null,
            capital_estancado: null,
            dias_sin_rotacion: "Nunca",
            ultima_fecha_venta: null,
          },
        ],
        rowCount: 2,
      };
    });

    const res = await request(app).get("/reportes/stock-estancado?limit=2").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body.minDias).toBe(90);
    expect(res.body.totalItems).toBe(2);
    expect(res.body.data[1].costo_referencia).toBeNull();
    expect(res.body.data[1].capital_estancado).toBeNull();
    expect(res.body.resumenFinanciero).toEqual({
      totalCapitalEstancado: 1500,
      totalUnidadesEstancadas: 25,
      totalProductos: 5,
      productosSinCosto: 2,
    });

    const listaCall = consultas.find((c) => !c.q.includes('AS "totalCapitalEstancado"'));
    const resumenCall = consultas.find((c) => c.q.includes('AS "totalCapitalEstancado"'));
    expect(listaCall.q).toContain("timezone($1, now())::date");
    expect(listaCall.q).toContain("anulada_con_devolucion = TRUE");
    expect(listaCall.q).toContain('ORDER BY "capital_estancado" DESC NULLS LAST, i.stock_actual DESC');
    expect(listaCall.q).toContain("LIMIT $3");
    expect(listaCall.params[1]).toBe(90);
    expect(resumenCall.q).not.toContain("LIMIT ");
    expect(resumenCall.params[1]).toBe(90);
  });

  it("stock-estancado permite minDias=0 (sin HAVING) y responde 400 para negativos o no numéricos", async () => {
    const consultas = [];
    mockPool.query.mockImplementation(async (sql, params) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      consultas.push({ q, params });
      return { rows: [], rowCount: 0 };
    });

    const resTodos = await request(app).get("/reportes/stock-estancado?minDias=0&limit=5").set(AUTH_HEADER);
    expect(resTodos.statusCode).toBe(200);
    expect(resTodos.body.minDias).toBe(0);
    expect(consultas[0].q).not.toContain("HAVING ");

    const resNeg = await request(app).get("/reportes/stock-estancado?minDias=-1").set(AUTH_HEADER);
    expect(resNeg.statusCode).toBe(400);

    const resTexto = await request(app).get("/reportes/stock-estancado?minDias=abc").set(AUTH_HEADER);
    expect(resTexto.statusCode).toBe(400);
  });
});

describe("GET /reportes/comparar-meses", () => {
  const AHORA = new Date("2026-12-24T02:30:00.000Z"); // 23 de diciembre, 20:30 en México
  let consultas;

  beforeEach(() => {
    jest.clearAllMocks();
    consultas = [];
    mockPool.query.mockImplementation(async (sql, params) => {
      const q = typeof sql === "string" ? sql : sql?.text || "";
      if (q.includes('AS "PrimerMes"')) return { rows: [{ PrimerMes: "2026-10" }], rowCount: 1 };
      if (q.includes('AS "Tickets"')) {
        consultas.push({ q, params });
        const esDiciembre = params[0].toISOString().startsWith("2026-12");
        return { rows: [{ Ventas: esDiciembre ? 1200 : 1000, Tickets: esDiciembre ? 4 : 5 }], rowCount: 1 };
      }
      if (q.includes('AS "Devoluciones"')) return { rows: [{ Gastos: 100, Devoluciones: 50 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });
  });

  it("por defecto compara el mes en curso con el anterior hasta el mismo día", async () => {
    const r = await ReportesService.compararMeses({}, AHORA);

    expect(r.diaCorte).toBe(23);
    expect(r.meses).toEqual(["2026-12", "2026-11", "2026-10"]);
    expect(r.mesA).toEqual({
      mes: "2026-12", ultimoDia: 23, ventas: 1200, tickets: 4, ticketPromedio: 300,
      devoluciones: 50, gastos: 100, ventasMenosGastos: 1050,
    });
    expect(r.mesB.mes).toBe("2026-11");
    // Noviembre: del día 1 al 23 inclusive, a medianoche de México
    expect(consultas[1].params.map((d) => d.toISOString())).toEqual(["2026-11-01T06:00:00.000Z", "2026-11-24T06:00:00.000Z"]);
    expect(consultas[0].q).toContain("ANULADA");
  });

  it("con mismosDias=false cuenta los meses completos", async () => {
    const r = await ReportesService.compararMeses({ mesA: "2026-12", mesB: "2026-11", mismosDias: false }, AHORA);
    expect(r.diaCorte).toBeNull();
    expect(consultas[1].params[1].toISOString()).toBe("2026-12-01T06:00:00.000Z");
    expect(consultas[0].params[1].toISOString()).toBe("2027-01-01T06:00:00.000Z");
  });

  it("entre meses pasados no recorta y ajusta los días de un mes corto", async () => {
    const pasados = await ReportesService.compararMeses({ mesA: "2026-11", mesB: "2026-10" }, AHORA);
    expect(pasados.diaCorte).toBeNull();
    const corto = await ReportesService.compararMeses({ mesA: "2026-03", mesB: "2026-02" }, new Date("2026-03-31T18:00:00Z"));
    expect(corto.mesB.ultimoDia).toBe(28);
  });

  it("rechaza meses inválidos o futuros con 400", async () => {
    for (const mes of ["2026-13", "diciembre", "2999-01"]) {
      const res = await request(app).get(`/reportes/comparar-meses?mesA=${mes}`).set(AUTH_HEADER);
      expect(res.status).toBe(400);
    }
  });
});
