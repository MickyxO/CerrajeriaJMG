const request = require("supertest");
const app = require("../src/index");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockPool } = require("pg");

describe("Módulo de Caja - Integración, Concurrencia y Arqueo (MASTER_DOC 6.6)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /postabrircaja", () => {
    it("Debe abrir la caja exitosamente cuando no existe una caja previa abierta (HTTP 201)", async () => {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        // 1. Manejo prioritario del INSERT
        if (sqlText.includes("INSERT INTO caja")) {
          return { rows: [{ id_caja: 77 }], rowCount: 1 };
        }

        // 2. Verificaciones previas (getCajaAbierta / autoCloseOpenCajaIfNeeded) -> No hay caja abierta
        if (sqlText.includes("SELECT") && sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
          return { rows: [], rowCount: 0 };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app)
        .post("/postabrircaja").set(AUTH_HEADER)
        .send({ montoInicial: 500.0, idUsuario: 1 })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        success: true,
        message: "Caja abierta exitosamente.",
        id_caja: 77,
      });
    });

    it("Debe responder HTTP 409 y mensaje de error claro en JSON si ocurre violación de índice único (unique_caja_abierta)", async () => {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        // 1. El INSERT en PostgreSQL falla con código 23505 debido a la restricción unique_caja_abierta
        if (sqlText.includes("INSERT INTO caja")) {
          const pgError = new Error(
            'duplicate key value violates unique constraint "unique_caja_abierta"'
          );
          pgError.code = "23505";
          throw pgError;
        }

        // 2. Simula que la verificación previa no la detectó debido a concurrencia
        if (sqlText.includes("SELECT") && sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
          return { rows: [], rowCount: 0 };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app)
        .post("/postabrircaja").set(AUTH_HEADER)
        .send({ montoInicial: 300.0, idUsuario: 1 })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Ya existe una caja abierta en el sistema");
    });
  });

  describe("POST /postcerrarcaja", () => {
    it("Debe cerrar la caja correctamente y permitir verificar las diferencias de arqueo", async () => {
      const montoInicial = 500.0;
      const ventasEfectivo = 1200.0;
      const gastosEfectivo = 150.0;
      // Monto que el sistema calcula que debería haber en gaveta: 500 + 1200 - 150 = 1550.00
      const montoEsperadoSistema = montoInicial + ventasEfectivo - gastosEfectivo;
      // Monto físico real contado por el operador: 1580.00 (Sobrante de +$30.00)
      const montoFisicoEntregado = 1580.0;

      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        // 1. getCajaAbierta()
        if (sqlText.includes("FROM caja c") && sqlText.includes("c.estado = 'ABIERTA'")) {
          return {
            rows: [
              {
                id_caja: 5,
                fecha_apertura: "2026-10-04",
                hora_apertura: "08:30:00",
                monto_inicial: montoInicial,
                monto_actual: montoEsperadoSistema,
                estado: "ABIERTA",
                id_usuario_apertura: 1,
                ventas_efectivo_dia: ventasEfectivo,
                gastos_efectivo_dia: gastosEfectivo,
              },
            ],
            rowCount: 1,
          };
        }

        // 2. UPDATE caja SET estado = 'CERRADA'...
        if (sqlText.includes("UPDATE caja") && sqlText.includes("SET estado = 'CERRADA'")) {
          return {
            rows: [
              {
                id_caja: 5,
                fecha_apertura: "2026-10-04",
                hora_apertura: "08:30:00",
                hora_cierre: "20:00:00",
                monto_inicial: montoInicial,
                monto_actual: montoEsperadoSistema,
                monto_final: montoFisicoEntregado,
                estado: "CERRADA",
                id_usuario_cierre: 1,
              },
            ],
            rowCount: 1,
          };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app)
        .post("/postcerrarcaja").set(AUTH_HEADER)
        .send({
          idUsuario: 1,
          montoFinalFisico: montoFisicoEntregado,
        })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Caja cerrada correctamente.");

      const data = res.body.data;
      expect(data.estado).toBe("CERRADA");
      expect(Number(data.monto_actual)).toBe(montoEsperadoSistema);
      expect(Number(data.monto_final)).toBe(montoFisicoEntregado);

      // Verificación de la lógica de arqueo: Diferencia = Físico - Esperado (+30.00)
      const diferenciaArqueo = Number(data.monto_final) - Number(data.monto_actual);
      expect(diferenciaArqueo).toBe(30.0);
    });

    it("Debe responder con error HTTP 500 controlado si se intenta cerrar y no existe caja abierta", async () => {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        // getCajaAbierta -> no hay caja activa
        if (sqlText.includes("SELECT") && sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [], rowCount: 0 };
      });

      const res = await request(app)
        .post("/postcerrarcaja").set(AUTH_HEADER)
        .send({
          idUsuario: 1,
          montoFinalFisico: 500.0,
        })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe("No hay caja abierta para cerrar.");
    });
  });
});
