const request = require("supertest");
const app = require("../src/index");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockClient } = require("pg");

describe("POST /anularventa/:id - Reversión Transaccional de Ventas (MASTER_DOC 6.6)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("Reversión completa (Efectivo): Debe marcar venta como ANULADA, reintegrar stock físico a items y registrar salida en movimientos_caja", async () => {
    const idVenta = 100;
    const montoTotal = 350.0;
    const idCaja = 1;
    const idItemDevuelto = 12;
    const cantidadDevuelta = 3;

    mockClient.query.mockImplementation(async (sql, params) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "COMMIT") {
        return { rows: [] };
      }

      // 1. Bloqueo y lectura de la venta
      if (sqlText.includes("FROM ventas WHERE id_venta = $1 FOR UPDATE")) {
        return {
          rows: [
            {
              id_venta: idVenta,
              fecha_venta: new Date().toISOString(),
              total: montoTotal,
              subtotal: montoTotal,
              monto_iva: 0,
              metodo_pago: "Efectivo",
              notas: "Venta mostrador en efectivo",
              estado: "COMPLETADA",
            },
          ],
          rowCount: 1,
        };
      }

      // 2. Validación de que la venta es de hoy
      if (sqlText.includes("as es_hoy")) {
        return { rows: [{ es_hoy: true }], rowCount: 1 };
      }

      // 3. Obtener caja abierta para descontar el efectivo
      if (sqlText.includes("FROM caja WHERE estado = 'ABIERTA'")) {
        return { rows: [{ id_caja: idCaja }], rowCount: 1 };
      }

      // 4. Reintegrar stock a items (WITH sumas AS ... UPDATE items)
      if (sqlText.includes("UPDATE items") && sqlText.includes("stock_actual + s.qty")) {
        return {
          rows: [{ id_item: idItemDevuelto, qty: cantidadDevuelta }],
          rowCount: 1,
        };
      }

      // 5. Registrar kardex
      if (sqlText.includes("INSERT INTO movimientos_inventario")) {
        return { rows: [], rowCount: 1 };
      }

      // 6. Descontar efectivo de caja
      if (sqlText.includes("UPDATE caja SET monto_actual = monto_actual - $1")) {
        return { rows: [], rowCount: 1 };
      }

      // 7. Registrar salida en movimientos_caja
      if (sqlText.includes("INSERT INTO movimientos_caja")) {
        return { rows: [{ id_movimiento: 99 }], rowCount: 1 };
      }

      // 8. Actualizar estado de venta a ANULADA
      if (sqlText.includes("UPDATE ventas SET estado = 'ANULADA'")) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post(`/anularventa/${idVenta}`).set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Devolución por garantía" })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Venta anulada.");
    expect(res.body.result).toHaveProperty("idVenta", idVenta);
    expect(res.body.result).toHaveProperty("yaAnulada", false);

    // Verificaciones de las llamadas exactas a PostgreSQL
    const queries = mockClient.query.mock.calls.map((call) =>
      typeof call[0] === "string" ? call[0] : call[0]?.text || ""
    );

    // Transacción iniciada y confirmada
    expect(queries).toContain("BEGIN");
    expect(queries).toContain("COMMIT");

    // Stock devuelto a items
    const stockQuery = queries.find((q) => q.includes("UPDATE items") && q.includes("stock_actual + s.qty"));
    expect(stockQuery).toBeDefined();

    // Dinero descontado de caja física
    const cajaQuery = queries.find((q) => q.includes("UPDATE caja SET monto_actual = monto_actual - $1"));
    expect(cajaQuery).toBeDefined();

    // Registro de egreso en movimientos_caja
    const movCajaQuery = queries.find((q) => q.includes("INSERT INTO movimientos_caja"));
    expect(movCajaQuery).toBeDefined();

    // Estado cambiado a ANULADA
    const ventaAnuladaQuery = queries.find((q) => q.includes("UPDATE ventas SET estado = 'ANULADA'"));
    expect(ventaAnuladaQuery).toBeDefined();

    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Reversión parcial (Tarjeta/Transferencia): Debe devolver el inventario a items pero NO debe alterar la caja física", async () => {
    const idVenta = 101;
    const montoTotal = 800.0;
    const idItemDevuelto = 15;
    const cantidadDevuelta = 1;

    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "COMMIT") {
        return { rows: [] };
      }

      if (sqlText.includes("FROM ventas WHERE id_venta = $1 FOR UPDATE")) {
        return {
          rows: [
            {
              id_venta: idVenta,
              fecha_venta: new Date().toISOString(),
              total: montoTotal,
              subtotal: montoTotal,
              monto_iva: 0,
              metodo_pago: "Tarjeta", // Pago electrónico
              notas: "Cobro con terminal bancaria",
              estado: "COMPLETADA",
            },
          ],
          rowCount: 1,
        };
      }

      if (sqlText.includes("as es_hoy")) {
        return { rows: [{ es_hoy: true }], rowCount: 1 };
      }

      if (sqlText.includes("UPDATE items") && sqlText.includes("stock_actual + s.qty")) {
        return {
          rows: [{ id_item: idItemDevuelto, qty: cantidadDevuelta }],
          rowCount: 1,
        };
      }

      if (sqlText.includes("INSERT INTO movimientos_inventario")) {
        return { rows: [], rowCount: 1 };
      }

      if (sqlText.includes("UPDATE ventas SET estado = 'ANULADA'")) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post(`/anularventa/${idVenta}`).set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Cancelación de pedido tarjeta" })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Venta anulada.");

    const queries = mockClient.query.mock.calls.map((call) =>
      typeof call[0] === "string" ? call[0] : call[0]?.text || ""
    );

    // 1. El inventario SÍ se restituyó
    const stockQuery = queries.find((q) => q.includes("UPDATE items") && q.includes("stock_actual + s.qty"));
    expect(stockQuery).toBeDefined();

    // 2. La venta SÍ se marcó como ANULADA
    const ventaAnuladaQuery = queries.find((q) => q.includes("UPDATE ventas SET estado = 'ANULADA'"));
    expect(ventaAnuladaQuery).toBeDefined();

    // 3. La caja física NO debe haberse modificado ni registrado salida
    const cajaQuery = queries.find((q) => q.includes("UPDATE caja SET monto_actual"));
    expect(cajaQuery).toBeUndefined();

    const movCajaQuery = queries.find((q) => q.includes("INSERT INTO movimientos_caja"));
    expect(movCajaQuery).toBeUndefined();

    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Venta ya anulada: Debe rechazar con HTTP 400 y NO debe intentar devolver el stock ni la caja dos veces", async () => {
    const idVenta = 102;

    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "ROLLBACK") {
        return { rows: [] };
      }

      // Venta devuelta ya tiene estado 'ANULADA'
      if (sqlText.includes("FROM ventas WHERE id_venta = $1 FOR UPDATE")) {
        return {
          rows: [
            {
              id_venta: idVenta,
              fecha_venta: new Date().toISOString(),
              total: 0,
              subtotal: 0,
              monto_iva: 0,
              metodo_pago: "Efectivo",
              notas: "[ANULADA] 2026-10-04 · Ya cancelada previamente",
              estado: "ANULADA",
            },
          ],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post(`/anularventa/${idVenta}`).set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Intento duplicado" })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
    expect(res.body.error).toContain("ya se encuentra anulada");

    const queries = mockClient.query.mock.calls.map((call) =>
      typeof call[0] === "string" ? call[0] : call[0]?.text || ""
    );

    // Verificación de integridad: NO debe haber devuelto stock
    const stockQuery = queries.find((q) => q.includes("UPDATE items"));
    expect(stockQuery).toBeUndefined();

    // NO debe haber modificado caja
    const cajaQuery = queries.find((q) => q.includes("UPDATE caja"));
    expect(cajaQuery).toBeUndefined();

    // Debe haberse ejecutado ROLLBACK
    expect(queries).toContain("ROLLBACK");
    expect(queries).not.toContain("COMMIT");

    expect(mockClient.release).toHaveBeenCalled();
  });
});
