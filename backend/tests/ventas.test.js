const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const app = require("../src/index");
const { mockClient, mockPool } = require("pg");

describe("POST /postventa - Integración de Ventas y Transacciones (MASTER_DOC 6.6)", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock por defecto para consultas a nivel de Pool (CajaService, etc.)
    mockPool.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      // Consulta de caja abierta (getCajaAbierta)
      if (sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
        return {
          rows: [
            {
              id_caja: 1,
              fecha_apertura: "2026-10-04",
              hora_apertura: "08:00:00",
              monto_inicial: 500.0,
              monto_actual: 1200.0,
              id_usuario_apertura: 1,
              estado: "ABIERTA",
              ventas_efectivo_dia: 0,
              gastos_efectivo_dia: 0,
            },
          ],
          rowCount: 1,
        };
      }

      // Horario comercial / zona horaria (getBusinessNowInfo)
      if (sqlText.includes("now()") || sqlText.includes("timezone")) {
        return {
          rows: [
            {
              now_local: new Date(),
              fecha_local: "2026-10-04",
              hora_local: 12,
              minuto_local: 0,
            },
          ],
          rowCount: 1,
        };
      }

      // Inserción de respaldo si se abre caja
      if (sqlText.includes("INSERT INTO caja")) {
        return {
          rows: [
            {
              id_caja: 1,
              fecha_apertura: "2026-10-04",
              hora_apertura: "08:00:00",
              monto_inicial: 500.0,
              monto_actual: 500.0,
              id_usuario_apertura: 1,
              estado: "ABIERTA",
            },
          ],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    });
  });

  it("Escenario de Éxito: Debe registrar la venta, descontar stock, actualizar caja y hacer COMMIT (HTTP 201)", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "COMMIT") {
        return { rows: [] };
      }
      if (sqlText.includes("SELECT id_caja FROM caja")) {
        return { rows: [{ id_caja: 1 }], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO ventas")) {
        return {
          rows: [{ id_venta: 101, fecha_venta: "2026-10-04T12:00:00Z", estado: "COMPLETADA" }],
          rowCount: 1,
        };
      }
      if (sqlText.includes("UPDATE caja SET monto_actual")) {
        return { rows: [], rowCount: 1 };
      }
      if (sqlText.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
        return {
          rows: [{ nombre: "Copia Llave Forja Y11", es_servicio: false, costo_referencia: 25 }],
          rowCount: 1,
        };
      }
      if (sqlText.includes("INSERT INTO detalle_ventas")) {
        return { rows: [], rowCount: 1 };
      }
      if (sqlText.includes("UPDATE items SET stock_actual")) {
        return { rows: [], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO movimientos_inventario")) {
        return { rows: [], rowCount: 1 };
      }
      if (sqlText.includes("UPDATE ventas SET notas")) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    });

    const payload = {
      datosVenta: {
        idUsuario: 1,
        total: 150.0,
        metodoPago: "Efectivo",
        nombreCliente: "Cliente Frecuente",
        notas: "Ticket mostrador",
        requiereFactura: false,
      },
      carrito: [
        {
          id: 10,
          cantidad: 2,
          precio: 75.0,
        },
      ],
    };

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send(payload)
      .set("Content-Type", "application/json");

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("message", "Venta creada exitosamente");
    expect(res.body).toHaveProperty("idVenta", 101);

    // Verificaciones de integridad transaccional
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.query).not.toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Escenario de Falla (Rollback): Debe ejecutar ROLLBACK, retornar HTTP 500 y liberar conexión si falla detalle_ventas", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "ROLLBACK") {
        return { rows: [] };
      }
      if (sqlText.includes("SELECT id_caja FROM caja")) {
        return { rows: [{ id_caja: 1 }], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO ventas")) {
        return {
          rows: [{ id_venta: 102, fecha_venta: "2026-10-04T12:00:00Z", estado: "COMPLETADA" }],
          rowCount: 1,
        };
      }
      if (sqlText.includes("UPDATE caja SET monto_actual")) {
        return { rows: [], rowCount: 1 };
      }
      if (sqlText.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
        return {
          rows: [{ nombre: "Copia Llave Tetra", es_servicio: false, costo_referencia: 30 }],
          rowCount: 1,
        };
      }
      // Falla simulada al intentar insertar el detalle de la venta
      if (sqlText.includes("INSERT INTO detalle_ventas")) {
        throw new Error("violación de llave foránea o falla de disco en detalle_ventas");
      }

      return { rows: [], rowCount: 0 };
    });

    const payload = {
      datosVenta: {
        idUsuario: 1,
        total: 100.0,
        metodoPago: "Efectivo",
        nombreCliente: "Cliente Prueba Error",
        notas: "",
        requiereFactura: false,
      },
      carrito: [
        {
          id: 999,
          cantidad: 1,
          precio: 100.0,
        },
      ],
    };

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send(payload)
      .set("Content-Type", "application/json");

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
    expect(res.body.error).toContain("violación de llave foránea o falla de disco en detalle_ventas");

    // Verificar que se ejecutó ROLLBACK y no COMMIT
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Con caja cerrada, el INSERT de caja debe ocurrir antes del BEGIN de la venta", async () => {
    const orden = [];

    mockPool.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText.includes("INSERT INTO caja")) {
        orden.push("INSERT_CAJA");
        return {
          rows: [
            {
              id_caja: 10,
              fecha_apertura: "2026-10-04",
              hora_apertura: "08:00:00",
              monto_inicial: 0,
              monto_actual: 0,
              id_usuario_apertura: 1,
              estado: "ABIERTA",
            },
          ],
          rowCount: 1,
        };
      }
      if (sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    });

    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN") {
        orden.push("BEGIN_VENTA");
        return { rows: [] };
      }
      if (sqlText === "COMMIT") return { rows: [] };
      if (sqlText.includes("SELECT id_caja FROM caja")) {
        return { rows: [{ id_caja: 10 }], rowCount: 1 };
      }
      if (sqlText.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
        return { rows: [{ nombre: "Llave", es_servicio: false, costo_referencia: 10 }], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO ventas")) {
        return {
          rows: [{ id_venta: 201, fecha_venta: "2026-10-04T08:00:01Z", estado: "COMPLETADA" }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send({
        datosVenta: {
          idUsuario: 1,
          total: 50,
          metodoPago: "Efectivo",
          nombreCliente: "Mostrador",
          notas: "",
          requiereFactura: false,
        },
        carrito: [{ id: 1, cantidad: 1, precio: 50 }],
      })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(201);
    expect(orden.indexOf("INSERT_CAJA")).toBeGreaterThanOrEqual(0);
    expect(orden.indexOf("BEGIN_VENTA")).toBeGreaterThanOrEqual(0);
    expect(orden.indexOf("INSERT_CAJA")).toBeLessThan(orden.indexOf("BEGIN_VENTA"));
  });

  it("Una clave de idempotencia repetida no debe abrir caja ni iniciar transacción", async () => {
    mockPool.query.mockImplementation(async () => ({ rows: [], rowCount: 0 }));

    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText.includes("SELECT id_venta FROM ventas WHERE clave_idempotencia")) {
        return { rows: [{ id_venta: 555 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send({
        datosVenta: {
          idUsuario: 1,
          total: 80,
          metodoPago: "Efectivo",
          nombreCliente: "Mostrador",
          notas: "",
          requiereFactura: false,
          claveIdempotencia: "clave-repetida-123",
        },
        carrito: [{ id: 1, cantidad: 1, precio: 80 }],
      })
      .set("Content-Type", "application/json");

    expect([200, 201]).toContain(res.status);
    expect(res.body.idVenta).toBe(555);
    const consultasPool = mockPool.query.mock.calls.map((c) => (typeof c[0] === "string" ? c[0] : c[0]?.text || ""));
    expect(consultasPool.some((q) => q.includes("INSERT INTO caja"))).toBe(false);
    expect(mockClient.query).not.toHaveBeenCalledWith("BEGIN");
  });

  it("Si la caja aparece cerrada al bloquearla con FOR UPDATE, hace ROLLBACK y reintenta una vez", async () => {
    let aperturas = 0;
    let intentosBloqueo = 0;

    mockPool.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText.includes("INSERT INTO caja")) {
        aperturas += 1;
        return {
          rows: [
            {
              id_caja: 20 + aperturas,
              fecha_apertura: "2026-10-04",
              hora_apertura: "08:00:00",
              monto_inicial: 0,
              monto_actual: 0,
              id_usuario_apertura: 1,
              estado: "ABIERTA",
            },
          ],
          rowCount: 1,
        };
      }
      if (sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    });

    mockClient.query.mockImplementation(async (sql) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";

      if (sqlText === "BEGIN" || sqlText === "COMMIT" || sqlText === "ROLLBACK") {
        return { rows: [] };
      }
      if (sqlText.includes("SELECT id_caja FROM caja")) {
        intentosBloqueo += 1;
        if (intentosBloqueo === 1) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [{ id_caja: 22 }], rowCount: 1 };
      }
      if (sqlText.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
        return { rows: [{ nombre: "Llave", es_servicio: false, costo_referencia: 10 }], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO ventas")) {
        return {
          rows: [{ id_venta: 202, fecha_venta: "2026-10-04T08:00:02Z", estado: "COMPLETADA" }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send({
        datosVenta: {
          idUsuario: 1,
          total: 60,
          metodoPago: "Efectivo",
          nombreCliente: "Mostrador",
          notas: "",
          requiereFactura: false,
        },
        carrito: [{ id: 1, cantidad: 1, precio: 60 }],
      })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(201);
    expect(res.body.idVenta).toBe(202);
    expect(aperturas).toBe(2);
    expect(intentosBloqueo).toBe(2);
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
  });

  it("Guarda costo_unitario_snapshot para productos con costo > 0 y NULL en 0, null o servicios", async () => {
    const itemsPorId = {
      1: { nombre: "Producto con costo", es_servicio: false, costo_referencia: 40 },
      2: { nombre: "Producto costo cero", es_servicio: false, costo_referencia: 0 },
      3: { nombre: "Producto costo null", es_servicio: false, costo_referencia: null },
      4: { nombre: "Servicio con costo", es_servicio: true, costo_referencia: 120 },
    };
    const insertsDetalle = [];

    mockClient.query.mockImplementation(async (sql, params) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";
      if (sqlText === "BEGIN" || sqlText === "COMMIT") return { rows: [] };
      if (sqlText.includes("SELECT id_caja FROM caja")) return { rows: [{ id_caja: 1 }], rowCount: 1 };
      if (sqlText.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
        return { rows: [itemsPorId[params[0]]], rowCount: 1 };
      }
      if (sqlText.includes("INSERT INTO ventas")) {
        return {
          rows: [{ id_venta: 303, fecha_venta: "2026-10-04T12:00:00Z", estado: "COMPLETADA" }],
          rowCount: 1,
        };
      }
      if (sqlText.includes("INSERT INTO detalle_ventas")) {
        insertsDetalle.push({ sql: sqlText, params });
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postventa").set(AUTH_HEADER)
      .send({
        datosVenta: {
          idUsuario: 1,
          total: 600,
          metodoPago: "Efectivo",
          nombreCliente: "Mostrador",
          notas: "",
          requiereFactura: false,
        },
        carrito: [
          { id: 1, cantidad: 1, precio: 100 },
          { id: 2, cantidad: 1, precio: 100 },
          { id: 3, cantidad: 1, precio: 100 },
          { id: 4, cantidad: 1, precio: 300 },
        ],
      })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(201);
    expect(insertsDetalle).toHaveLength(4);
    expect(insertsDetalle[0].sql).toContain("costo_unitario_snapshot");
    expect(insertsDetalle.map((d) => [d.params[1], d.params[7]])).toEqual([
      [1, 40],
      [2, null],
      [3, null],
      [4, null],
    ]);
  });
});
