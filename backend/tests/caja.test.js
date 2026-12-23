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

    it.each([
      ["cadena vacía", { idUsuario: 1, montoFinalFisico: "" }],
      ["solo espacios", { idUsuario: 1, montoFinalFisico: "   " }],
      ["null", { idUsuario: 1, montoFinalFisico: null }],
      ["ausente", { idUsuario: 1 }],
      ["no numérico", { idUsuario: 1, montoFinalFisico: "abc" }],
      ["negativo", { idUsuario: 1, montoFinalFisico: -10 }],
    ])("Debe responder HTTP 400 sin ejecutar UPDATE cuando montoFinalFisico es %s", async (_caso, body) => {
      const res = await request(app)
        .post("/postcerrarcaja").set(AUTH_HEADER)
        .send(body)
        .set("Content-Type", "application/json");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBeTruthy();

      const consultas = mockPool.query.mock.calls.map((c) => (typeof c[0] === "string" ? c[0] : c[0]?.text || ""));
      expect(consultas.some((q) => /UPDATE\s+caja/i.test(q))).toBe(false);
    });

    it.each([
      ["número 0", 0],
      ['cadena "0"', "0"],
    ])("Debe permitir cerrar la caja cuando montoFinalFisico es %s", async (_caso, valor) => {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        if (sqlText.includes("FROM caja c") && sqlText.includes("c.estado = 'ABIERTA'")) {
          return {
            rows: [
              {
                id_caja: 8,
                fecha_apertura: "2026-10-04",
                hora_apertura: "08:30:00",
                monto_inicial: 0,
                monto_actual: 0,
                estado: "ABIERTA",
                id_usuario_apertura: 1,
              },
            ],
            rowCount: 1,
          };
        }

        if (sqlText.includes("UPDATE caja") && sqlText.includes("SET estado = 'CERRADA'")) {
          return {
            rows: [
              {
                id_caja: 8,
                estado: "CERRADA",
                monto_inicial: 0,
                monto_actual: 0,
                monto_final: 0,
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
        .send({ idUsuario: 1, montoFinalFisico: valor })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Number(res.body.data.monto_final)).toBe(0);
    });
  });

  describe("Fórmula única del efectivo en caja (GET /getcajaestado y /getresumencaja)", () => {
    const textoSql = (sql) => (typeof sql === "string" ? sql : sql?.text || "");

    // monto_inicial 500 + ventas 1200 + entradas 200 - salidas 150 - devoluciones 300 = 1450
    function mockCajaConMovimientos() {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = textoSql(sql);

        // Fórmula única (calcularEfectivoEnCaja)
        if (sqlText.includes("AS ventas_efectivo") && sqlText.includes("AS devoluciones_efectivo")) {
          return {
            rows: [
              {
                monto_inicial: 500,
                ventas_efectivo: 1200,
                entradas_efectivo: 200,
                salidas_efectivo: 150,
                devoluciones_efectivo: 300,
              },
            ],
            rowCount: 1,
          };
        }

        // Lectura de la caja abierta / del día / por fecha
        if (sqlText.includes("FROM caja c") && sqlText.includes("c.estado = 'ABIERTA'")) {
          return {
            rows: [
              {
                id_caja: 9,
                fecha_apertura: "2026-10-04",
                hora_apertura: "2026-10-04T14:30:00.000Z",
                monto_inicial: 500,
                monto_actual: 0, // valor almacenado desfasado a propósito
                estado: "ABIERTA",
                id_usuario_apertura: 1,
              },
            ],
            rowCount: 1,
          };
        }

        // Resumen financiero: caja del día
        if (sqlText.includes("SELECT id_caja, monto_inicial")) {
          return { rows: [{ id_caja: 9, monto_inicial: 500 }], rowCount: 1 };
        }

        if (sqlText.includes("tipo_movimiento = 'DEVOLUCION' THEN monto")) {
          return {
            rows: [{ entradas_efectivo: 200, salidas_efectivo: 150, devoluciones_efectivo: 300, total_devoluciones: 400 }],
            rowCount: 1,
          };
        }

        if (sqlText.includes("COALESCE(SUM(v.total), 0) as total_ventas")) {
          return { rows: [{ total_ventas: 2000 }], rowCount: 1 };
        }

        if (sqlText.includes("SUM(v.total) as total_ventas") && sqlText.includes("GROUP BY")) {
          return { rows: [{ metodo_pago: "Efectivo", total_ventas: 1200 }], rowCount: 1 };
        }

        if (sqlText.includes("COALESCE(SUM(m.monto), 0) as total_gastos")) {
          return { rows: [{ total_gastos: 150 }], rowCount: 1 };
        }

        if (sqlText.includes("SUM(m.monto) as total_devoluciones") && sqlText.includes("GROUP BY")) {
          return {
            rows: [
              { metodo_pago: "Efectivo", total_devoluciones: 300 },
              { metodo_pago: "Tarjeta", total_devoluciones: 100 },
            ],
            rowCount: 2,
          };
        }

        return { rows: [], rowCount: 0 };
      });
    }

    it("getcajaestado: el efectivo suma ENTRADAS, resta SALIDAS y DEVOLUCIONES, y el GET no ejecuta UPDATE", async () => {
      mockCajaConMovimientos();

      const res = await request(app).get("/getcajaestado").set(AUTH_HEADER);

      expect(res.status).toBe(200);
      expect(res.body.data.MontoActual).toBe(1450);

      const consultas = mockPool.query.mock.calls.map((c) => textoSql(c[0]));
      expect(consultas.find((q) => /^\s*UPDATE/i.test(q))).toBeUndefined();
      // La fórmula usa las ENTRADAS y las DEVOLUCIONES
      const formula = consultas.find((q) => q.includes("AS devoluciones_efectivo"));
      expect(formula).toContain("'ENTRADA'");
      expect(formula).toContain("'DEVOLUCION'");
    });

    it("getresumencaja: efectivo_en_caja usa la misma fórmula, la devolución no cuenta como gasto y resta de ventas netas", async () => {
      mockCajaConMovimientos();

      const res = await request(app).get("/getresumencaja").set(AUTH_HEADER);

      expect(res.status).toBe(200);
      const data = res.body.data ?? res.body;
      expect(data.efectivo_en_caja).toBe(1450);
      expect(data.total_gastos).toBe(150);
      expect(data.total_devoluciones).toBe(400);
      expect(data.devoluciones_efectivo).toBe(300);
      expect(data.ventas_netas).toBe(1600);
      expect(data.ganancia_neta).toBe(1450);
      expect(data.devoluciones_desglose).toEqual([
        { metodo_pago: "Efectivo", total_devoluciones: 300 },
        { metodo_pago: "Tarjeta", total_devoluciones: 100 },
      ]);

      const consultas = mockPool.query.mock.calls.map((c) => textoSql(c[0]));
      expect(consultas.find((q) => /^\s*UPDATE/i.test(q))).toBeUndefined();

      const consultasGastos = consultas.filter((q) => q.includes("as total_gastos"));
      expect(consultasGastos).toHaveLength(2);
      for (const q of consultasGastos) {
        expect(q).toContain("FROM movimientos_caja m");
        expect(q).toContain("NOT ILIKE '%devolución préstamo%'");
        expect(q).toContain("NOT LIKE '%[ANULADO]%'");
        expect(q).toContain("COALESCE(m.monto, 0) > 0");
      }
    });
  });
});
