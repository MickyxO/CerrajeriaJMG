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
      if (sqlText.includes("SELECT nombre, es_servicio FROM items")) {
        return {
          rows: [{ nombre: "Copia Llave Forja Y11", es_servicio: false }],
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
      if (sqlText.includes("SELECT nombre, es_servicio FROM items")) {
        return {
          rows: [{ nombre: "Copia Llave Tetra", es_servicio: false }],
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
});
