const request = require("supertest");
const app = require("../src/index");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockPool, mockClient } = require("pg");
const CajaService = require("../src/services/caja/caja.service");
const pool = require("../src/config/db");

describe("Módulo de Caja - Integración, Concurrencia y Arqueo (MASTER_DOC 6.6)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockClient.query.mockImplementation(async () => ({ rows: [], rowCount: 0 }));
    mockPool.connect.mockImplementation(async () => mockClient);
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

    it.each([
      ["null", { montoInicial: null, idUsuario: 1 }],
      ["cadena vacía", { montoInicial: "", idUsuario: 1 }],
      ["solo espacios", { montoInicial: "   ", idUsuario: 1 }],
      ["ausente", { idUsuario: 1 }],
      ["texto no numérico", { montoInicial: "abc", idUsuario: 1 }],
      ["negativo numérico", { montoInicial: -10, idUsuario: 1 }],
      ["negativo en texto", { montoInicial: "-5", idUsuario: 1 }],
    ])("Debe responder HTTP 400 sin tocar la base cuando montoInicial es %s", async (_caso, body) => {
      const res = await request(app)
        .post("/postabrircaja").set(AUTH_HEADER)
        .send(body)
        .set("Content-Type", "application/json");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBeTruthy();
      expect(mockPool.query).not.toHaveBeenCalled();
      expect(mockPool.connect).not.toHaveBeenCalled();
    });

    it.each([
      ["número 0", 0, 0],
      ['cadena "500"', "500", 500],
    ])("Debe abrir la caja cuando montoInicial es %s", async (_caso, valor, esperado) => {
      let paramsInsert = null;
      mockPool.query.mockImplementation(async (sql, params) => {
        const sqlText = typeof sql === "string" ? sql : sql?.text || "";

        if (sqlText.includes("INSERT INTO caja")) {
          paramsInsert = params;
          return { rows: [{ id_caja: 88 }], rowCount: 1 };
        }

        if (sqlText.includes("SELECT") && sqlText.includes("caja") && sqlText.includes("ABIERTA")) {
          return { rows: [], rowCount: 0 };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app)
        .post("/postabrircaja").set(AUTH_HEADER)
        .send({ montoInicial: valor, idUsuario: 1 })
        .set("Content-Type", "application/json");

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        success: true,
        message: "Caja abierta exitosamente.",
        id_caja: 88,
      });
      expect(paramsInsert?.[0]).toBe(esperado);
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

  describe("Cierre automático honesto, corrección al arrancar, ficha que suma y aviso (puntos 1-5)", () => {
    const textoSql = (sql) => (typeof sql === "string" ? sql : sql?.text || "");

    it("Punto 1: cerrarCajaAutomatica STALE_PREVIOUS_DAY fija hora_cierre con GREATEST en UTC antes de calcular efectivo", async () => {
      const ordenLlamadas = [];
      const casos = [
        {
          idCaja: 59,
          fechaApertura: "2026-12-11",
          horaApertura: new Date("2026-12-11T20:47:06.000Z"),
          esperadoUtc: "2026-12-12T05:59:59.000Z",
        },
        {
          idCaja: 61,
          fechaApertura: "2026-12-11",
          horaApertura: new Date("2026-12-12T05:59:59.500Z"),
          esperadoUtc: "2026-12-12T05:59:59.500Z",
        },
      ];

      for (const caso of casos) {
        ordenLlamadas.length = 0;
        mockClient.query.mockImplementation(async (sql, params) => {
          const sqlText = textoSql(sql);

          if (/^\s*BEGIN/i.test(sqlText)) {
            ordenLlamadas.push("BEGIN");
            return { rows: [], rowCount: 0 };
          }
          if (sqlText.includes("SET estado = 'CERRADA'") && sqlText.includes("GREATEST(")) {
            ordenLlamadas.push("UPDATE_HORA");
            expect(params[0]).toBe(caso.idCaja);
            expect(params[1]).toBe("STALE_PREVIOUS_DAY");
            expect(params[2]).toBe("America/Mexico_City");
            expect(sqlText).toContain("timezone('UTC', (fecha_apertura + time '23:59:59') AT TIME ZONE $3)");
            expect(sqlText).toContain("id_usuario_cierre = NULL");
            return { rows: [{ id_caja: caso.idCaja }], rowCount: 1 };
          }
          if (sqlText.includes("AS ventas_efectivo") && sqlText.includes("AS devoluciones_efectivo")) {
            ordenLlamadas.push("CALCULAR");
            return {
              rows: [
                {
                  monto_inicial: 100,
                  ventas_efectivo: 500,
                  entradas_efectivo: 200,
                  salidas_efectivo: 250,
                  devoluciones_efectivo: 30,
                },
              ],
              rowCount: 1,
            };
          }
          if (sqlText.includes("SET monto_actual = COALESCE($2::numeric")) {
            ordenLlamadas.push("UPDATE_MONTO");
            expect(params).toEqual([caso.idCaja, 520]);
            // Simula el resultado de GREATEST(hora_apertura, 23:59:59 MX -> UTC)
            const finDiaUtc = new Date(`${caso.fechaApertura}T23:59:59-06:00`);
            const horaCierre = caso.horaApertura > finDiaUtc ? caso.horaApertura : finDiaUtc;
            return {
              rows: [
                {
                  id_caja: caso.idCaja,
                  fecha_apertura: caso.fechaApertura,
                  hora_apertura: caso.horaApertura.toISOString(),
                  hora_cierre: horaCierre.toISOString(),
                  monto_inicial: 100,
                  monto_actual: params[1],
                  monto_final: params[1],
                },
              ],
              rowCount: 1,
            };
          }
          if (/^\s*COMMIT/i.test(sqlText)) {
            ordenLlamadas.push("COMMIT");
            return { rows: [], rowCount: 0 };
          }
          return { rows: [], rowCount: 0 };
        });

        const res = await CajaService.cerrarCajaAutomatica(caso.idCaja, "STALE_PREVIOUS_DAY");
        expect(ordenLlamadas).toEqual(["BEGIN", "UPDATE_HORA", "CALCULAR", "UPDATE_MONTO", "COMMIT"]);
        expect(res.hora_cierre).toBe(caso.esperadoUtc);
        expect(res.monto_actual).toBe(520);
        expect(res.motivo).toBe("STALE_PREVIOUS_DAY");
        expect(mockClient.release).toHaveBeenCalled();
      }
    });

    it("Punto 1: cerrarCajaAutomatica SCHEDULE_2359 conserva timezone('UTC', now()) y hace ROLLBACK si ya no está abierta", async () => {
      let sqlHora = "";
      mockClient.query.mockImplementation(async (sql, params) => {
        const sqlText = textoSql(sql);
        if (sqlText.includes("SET estado = 'CERRADA'")) {
          sqlHora = sqlText;
          expect(params[1]).toBe("SCHEDULE_2359");
          return { rows: [{ id_caja: 70 }], rowCount: 1 };
        }
        if (sqlText.includes("AS ventas_efectivo")) {
          return {
            rows: [{ monto_inicial: 200, ventas_efectivo: 100, entradas_efectivo: 0, salidas_efectivo: 0, devoluciones_efectivo: 0 }],
            rowCount: 1,
          };
        }
        if (sqlText.includes("SET monto_actual = COALESCE($2::numeric")) {
          return { rows: [{ id_caja: 70, monto_actual: 300, monto_final: 300 }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      });

      const cierre = await CajaService.cerrarCajaAutomatica(70, "SCHEDULE_2359");
      expect(sqlHora).toContain("ELSE timezone('UTC', now())");
      expect(cierre.motivo).toBe("SCHEDULE_2359");

      // Si ya no está ABIERTA, hace ROLLBACK, devuelve null y no calcula efectivo.
      const spyCalcular = jest.spyOn(CajaService, "calcularEfectivoEnCaja");
      mockClient.query.mockImplementation(async () => ({ rows: [], rowCount: 0 }));

      const cierreVacio = await CajaService.cerrarCajaAutomatica(70, "STALE_PREVIOUS_DAY");
      expect(cierreVacio).toBeNull();
      expect(spyCalcular).not.toHaveBeenCalled();
      const llamadas = mockClient.query.mock.calls.map((c) => textoSql(c[0]));
      expect(llamadas.some((q) => /^\s*ROLLBACK/i.test(q))).toBe(true);
      spyCalcular.mockRestore();
    });

    it("Punto 2: corregirHorasCierreAutomatico cambia solo filas 60, 59, 57 y 53 (no 47), usa parámetro TZ y es idempotente", async () => {
      const filas = [
        { id_caja: 60, estado: "CERRADA", id_usuario_cierre: null, fecha_apertura: "2026-12-15", hora_apertura: "2026-12-15T19:10:26.000Z", hora_cierre: "2026-12-15T20:00:00.000Z", monto_final: 100 },
        { id_caja: 59, estado: "CERRADA", id_usuario_cierre: null, fecha_apertura: "2026-12-11", hora_apertura: "2026-12-11T20:47:06.000Z", hora_cierre: "2026-12-11T20:00:00.000Z", monto_final: 200 },
        { id_caja: 57, estado: "CERRADA", id_usuario_cierre: null, fecha_apertura: "2026-10-09", hora_apertura: "2026-10-10T00:53:36.000Z", hora_cierre: "2026-10-09T20:00:00.000Z", monto_final: 300 },
        { id_caja: 53, estado: "CERRADA", id_usuario_cierre: null, fecha_apertura: "2026-10-06", hora_apertura: "2026-10-07T01:08:46.000Z", hora_cierre: "2026-10-06T20:00:00.000Z", monto_final: 400 },
        { id_caja: 47, estado: "CERRADA", id_usuario_cierre: null, fecha_apertura: "2026-10-01", hora_apertura: "2026-10-02T00:55:41.000Z", hora_cierre: "2026-10-02T16:16:41.000Z", monto_final: 500 },
      ];

      let filasCambiadas = 0;
      const clientMock = {
        query: jest.fn(async (sql, params) => {
          const sqlText = textoSql(sql);
          expect(sqlText).toContain("SET hora_cierre = GREATEST(");
          expect(sqlText).not.toMatch(/monto_/i);
          expect(sqlText).toContain("AT TIME ZONE $1");
          expect(sqlText).not.toContain("America/Mexico_City");
          expect(params).toEqual(["America/Mexico_City"]);

          filasCambiadas = 0;
          for (const f of filas) {
            if (
              f.estado === "CERRADA" &&
              f.id_usuario_cierre === null &&
              f.hora_cierre === `${f.fecha_apertura}T20:00:00.000Z`
            ) {
              const finDia = new Date(`${f.fecha_apertura}T23:59:59-06:00`);
              const apertura = new Date(f.hora_apertura);
              f.hora_cierre = (apertura > finDia ? apertura : finDia).toISOString();
              filasCambiadas += 1;
            }
          }
          return { rows: [], rowCount: filasCambiadas };
        }),
      };

      await pool.corregirHorasCierreAutomatico(clientMock, "America/Mexico_City");
      expect(filasCambiadas).toBe(4);
      expect(filas.find((f) => f.id_caja === 60).hora_cierre).toBe("2026-12-16T05:59:59.000Z");
      expect(filas.find((f) => f.id_caja === 59).hora_cierre).toBe("2026-12-12T05:59:59.000Z");
      expect(filas.find((f) => f.id_caja === 57).hora_cierre).toBe("2026-10-10T05:59:59.000Z");
      expect(filas.find((f) => f.id_caja === 53).hora_cierre).toBe("2026-10-07T05:59:59.000Z");
      expect(filas.find((f) => f.id_caja === 47).hora_cierre).toBe("2026-10-02T16:16:41.000Z");
      // Ningún monto fue alterado
      expect(filas.map((f) => f.monto_final)).toEqual([100, 200, 300, 400, 500]);

      // Segunda ejecución: idempotente, cambia 0 filas
      await pool.corregirHorasCierreAutomatico(clientMock, "America/Mexico_City");
      expect(filasCambiadas).toBe(0);
    });

    it("Punto 2: corregirHorasCierreAutomatico avisa con console.warn si falla y no detiene el arranque", async () => {
      const spyWarn = jest.spyOn(console, "warn").mockImplementation(() => {});
      const clientFalla = {
        query: jest.fn().mockRejectedValue(new Error("permiso denegado")),
      };

      await expect(pool.corregirHorasCierreAutomatico(clientFalla, "America/Mexico_City")).resolves.toBeUndefined();
      expect(spyWarn).toHaveBeenCalled();
      spyWarn.mockRestore();
    });

    it("Punto 3: getCajaPorFecha devuelve CierreAutomatico, nulos y 'Sistema' para auto-cierre y conserva datos reales para manual", async () => {
      mockPool.query.mockImplementationOnce(async () => ({
        rows: [
          {
            id_caja: 59,
            fecha_apertura: "2026-12-11",
            hora_apertura: "2026-12-11T20:47:06.000Z",
            hora_cierre: "2026-12-12T05:59:59.000Z",
            monto_inicial: 100,
            monto_actual: 520,
            monto_final: 520,
            estado: "CERRADA",
            id_usuario_apertura: 1,
            id_usuario_cierre: null,
            usuario_apertura_nombre: "Ana",
            usuario_cierre_nombre: null,
          },
        ],
        rowCount: 1,
      }));

      const resAuto = await request(app).get("/getcajaestado?fecha=2026-12-11").set(AUTH_HEADER);
      expect(resAuto.status).toBe(200);
      expect(resAuto.body.data.CierreAutomatico).toBe(true);
      expect(resAuto.body.data.MontoFinal).toBeNull();
      expect(resAuto.body.data.Diferencia).toBeNull();
      expect(resAuto.body.data.UsuarioCierreNombre).toBe("Sistema");

      mockPool.query.mockImplementationOnce(async () => ({
        rows: [
          {
            id_caja: 62,
            fecha_apertura: "2026-12-12",
            hora_apertura: "2026-12-12T14:00:00.000Z",
            hora_cierre: "2026-12-13T02:00:00.000Z",
            monto_inicial: 100,
            monto_actual: 520,
            monto_final: 530,
            estado: "CERRADA",
            id_usuario_apertura: 1,
            id_usuario_cierre: 2,
            usuario_apertura_nombre: "Ana",
            usuario_cierre_nombre: "Luis",
          },
        ],
        rowCount: 1,
      }));

      const resManual = await request(app).get("/getcajaestado?fecha=2026-12-12").set(AUTH_HEADER);
      expect(resManual.status).toBe(200);
      expect(resManual.body.data.CierreAutomatico).toBe(false);
      expect(resManual.body.data.MontoFinal).toBe(530);
      expect(resManual.body.data.Diferencia).toBe(10);
      expect(resManual.body.data.UsuarioCierreNombre).toBe("Luis");
    });

    it("Puntos 3 y 4: getHistorialCortes expone cierre_automatico, préstamos, devoluciones y usa sqlGastoOperativo", async () => {
      let sqlUsado = "";
      mockPool.query.mockImplementationOnce(async (sql) => {
        sqlUsado = textoSql(sql);
        return {
          rows: [
            {
              id_caja: 59,
              fecha_apertura: "2026-12-11",
              hora_apertura: "2026-12-11T20:47:06.000Z",
              hora_cierre: "2026-12-12T05:59:59.000Z",
              monto_inicial: 100,
              monto_actual: 520,
              monto_final: 520,
              diferencia: 0,
              estado: "CERRADA",
              id_usuario_apertura: 1,
              id_usuario_cierre: null,
              usuario_apertura_nombre: "Ana",
              usuario_cierre_nombre: "Sistema",
              ventas_efectivo: 500,
              prestamos_efectivo: 200,
              prestamos_devueltos_efectivo: 200,
              gastos_efectivo: 50,
              total_gastos: 50,
              devoluciones_efectivo: 30,
              total_devoluciones: 30,
              total_ventas: 500,
            },
            {
              id_caja: 62,
              fecha_apertura: "2026-12-12",
              hora_apertura: "2026-12-12T14:00:00.000Z",
              hora_cierre: "2026-12-13T02:00:00.000Z",
              monto_inicial: 100,
              monto_actual: 520,
              monto_final: 515,
              diferencia: -5,
              cierre_automatico: false,
              estado: "CERRADA",
              id_usuario_apertura: 1,
              id_usuario_cierre: 2,
              usuario_apertura_nombre: "Ana",
              usuario_cierre_nombre: "Luis",
              ventas_efectivo: 500,
              prestamos_efectivo: 200,
              prestamos_devueltos_efectivo: 200,
              gastos_efectivo: 50,
              total_gastos: 50,
              devoluciones_efectivo: 30,
              total_devoluciones: 30,
              total_ventas: 500,
            },
          ],
          rowCount: 2,
        };
      });

      const res = await request(app).get("/getcortescaja").set(AUTH_HEADER);
      expect(res.status).toBe(200);
      expect(sqlUsado).toContain("as prestamos_efectivo");
      expect(sqlUsado).toContain("as prestamos_devueltos_efectivo");
      expect(sqlUsado).toContain("ILIKE '%devolución préstamo%'");
      expect(sqlUsado).toContain("NOT ILIKE '%devolución préstamo%'");
      expect(sqlUsado).toContain("NOT LIKE '%[ANULADO]%'");
      expect(sqlUsado).toContain("as cierre_automatico");

      const [auto, manual] = res.body.data;
      expect(auto.cierre_automatico).toBe(true);
      expect(auto.monto_final).toBeNull();
      expect(auto.diferencia).toBeNull();
      expect(auto.usuario_cierre_nombre).toBe("Sistema");

      const esperado =
        auto.monto_inicial +
        auto.ventas_efectivo +
        auto.prestamos_efectivo -
        auto.prestamos_devueltos_efectivo -
        auto.gastos_efectivo -
        auto.devoluciones_efectivo;
      expect(esperado).toBe(520);
      expect(auto.monto_actual).toBe(520);

      expect(manual.cierre_automatico).toBe(false);
      expect(manual.monto_final).toBe(515);
      expect(manual.diferencia).toBe(-5);
      expect(manual.usuario_cierre_nombre).toBe("Luis");
    });

    it.each([false, true])(
      "Punto 5: autoCloseNotice usa un solo texto con fecha y pesos (es_dia_previo=%s)",
      async (esDiaPrevio) => {
        mockPool.query.mockImplementation(async (sql) => {
          const sqlText = textoSql(sql);
          if (sqlText.includes("AS fecha_local")) {
            return {
              rows: [{ now_local: "2026-12-12T15:00:00.000Z", fecha_local: "2026-12-12", hora_local: 9, minuto_local: 0 }],
              rowCount: 1,
            };
          }
          if (sqlText.includes("make_interval(hours => $2::int)")) {
            return {
              rows: [
                {
                  id_caja: 59,
                  fecha_apertura: "2026-12-11",
                  hora_apertura: "2026-12-11T20:47:06.000Z",
                  hora_cierre: "2026-12-12T05:59:59.000Z",
                  monto_actual: 1520.5,
                  monto_final: 1520.5,
                  es_dia_previo: esDiaPrevio,
                },
              ],
              rowCount: 1,
            };
          }
          if (sqlText.includes("FROM caja c") && sqlText.includes("c.estado = 'ABIERTA'")) {
            return {
              rows: [
                {
                  id_caja: 60,
                  fecha_apertura: "2026-12-12",
                  hora_apertura: "2026-12-12T14:00:00.000Z",
                  monto_inicial: 500,
                  monto_actual: 500,
                  estado: "ABIERTA",
                  id_usuario_apertura: 1,
                },
              ],
              rowCount: 1,
            };
          }
          if (sqlText.includes("AS ventas_efectivo")) {
            return {
              rows: [{ monto_inicial: 500, ventas_efectivo: 0, entradas_efectivo: 0, salidas_efectivo: 0, devoluciones_efectivo: 0 }],
              rowCount: 1,
            };
          }
          return { rows: [], rowCount: 0 };
        });

        const res = await request(app).get("/getcajaestado").set(AUTH_HEADER);
        expect(res.status).toBe(200);
        expect(res.body.autoCloseNotice.message).toBe(
          "La caja del 11 dic 2026 se cerró sola al terminar el día. Nadie contó el efectivo: el sistema esperaba $1,520.50."
        );
      }
    );
  });

  describe("GET /getcajaestado sin auto-apertura", () => {
    const textoSql = (sql) => (typeof sql === "string" ? sql : sql?.text || "");

    it("Debe responder CERRADA con data null y no ejecutar ningún INSERT cuando no hay caja abierta", async () => {
      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = textoSql(sql);

        if (sqlText.includes("AS fecha_local")) {
          return {
            rows: [{ now_local: "2026-12-12T15:00:00.000Z", fecha_local: "2026-12-12", hora_local: 9, minuto_local: 0 }],
            rowCount: 1,
          };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app).get("/getcajaestado").set(AUTH_HEADER);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.estado).toBe("CERRADA");
      expect(res.body.data).toBeNull();

      const consultasPool = mockPool.query.mock.calls.map((c) => textoSql(c[0]));
      const consultasClient = mockClient.query.mock.calls.map((c) => textoSql(c[0]));
      expect([...consultasPool, ...consultasClient].some((q) => /INSERT\s+INTO/i.test(q))).toBe(false);
    });

    it("Debe cerrar una caja abierta de ayer y responder CERRADA sin abrir otra", async () => {
      let cajaAyerCerrada = false;

      mockPool.query.mockImplementation(async (sql) => {
        const sqlText = textoSql(sql);

        if (sqlText.includes("FROM caja c") && sqlText.includes("c.estado = 'ABIERTA'")) {
          if (cajaAyerCerrada) {
            return { rows: [], rowCount: 0 };
          }
          return {
            rows: [
              {
                id_caja: 90,
                fecha_apertura: "2026-12-11",
                hora_apertura: "2026-12-11T15:00:00.000Z",
                monto_inicial: 300,
                monto_actual: 450,
                estado: "ABIERTA",
                id_usuario_apertura: 1,
              },
            ],
            rowCount: 1,
          };
        }

        if (sqlText.includes("AS ventas_efectivo") && sqlText.includes("AS devoluciones_efectivo")) {
          return {
            rows: [{ monto_inicial: 300, ventas_efectivo: 150, entradas_efectivo: 0, salidas_efectivo: 0, devoluciones_efectivo: 0 }],
            rowCount: 1,
          };
        }

        if (sqlText.includes("AS fecha_local")) {
          return {
            rows: [{ now_local: "2026-12-12T15:00:00.000Z", fecha_local: "2026-12-12", hora_local: 9, minuto_local: 0 }],
            rowCount: 1,
          };
        }

        return { rows: [], rowCount: 0 };
      });

      mockClient.query.mockImplementation(async (sql) => {
        const sqlText = textoSql(sql);

        if (sqlText.includes("UPDATE caja") && sqlText.includes("SET estado = 'CERRADA'")) {
          cajaAyerCerrada = true;
          return { rows: [{ id_caja: 90 }], rowCount: 1 };
        }

        if (sqlText.includes("AS ventas_efectivo") && sqlText.includes("AS devoluciones_efectivo")) {
          return {
            rows: [{ monto_inicial: 300, ventas_efectivo: 150, entradas_efectivo: 0, salidas_efectivo: 0, devoluciones_efectivo: 0 }],
            rowCount: 1,
          };
        }

        if (sqlText.includes("SET monto_actual = COALESCE($2::numeric")) {
          return {
            rows: [
              {
                id_caja: 90,
                fecha_apertura: "2026-12-11",
                hora_apertura: "2026-12-11T15:00:00.000Z",
                hora_cierre: "2026-12-12T05:59:59.000Z",
                monto_inicial: 300,
                monto_actual: 450,
                monto_final: 450,
              },
            ],
            rowCount: 1,
          };
        }

        return { rows: [], rowCount: 0 };
      });

      const res = await request(app).get("/getcajaestado").set(AUTH_HEADER);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.estado).toBe("CERRADA");
      expect(res.body.data).toBeNull();
      expect(cajaAyerCerrada).toBe(true);

      const consultasPool = mockPool.query.mock.calls.map((c) => textoSql(c[0]));
      const consultasClient = mockClient.query.mock.calls.map((c) => textoSql(c[0]));
      expect([...consultasPool, ...consultasClient].some((q) => /INSERT\s+INTO/i.test(q))).toBe(false);
    });
  });
});
