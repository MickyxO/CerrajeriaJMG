const request = require("supertest");
const app = require("../src/index");
const VentaService = require("../src/services/venta/venta.service");
const { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockPool, mockClient } = require("pg");

const textoSql = (sql) => (typeof sql === "string" ? sql : sql?.text || "");
const consultas = () => mockClient.query.mock.calls.map((call) => textoSql(call[0]));
const consultasPool = () => mockPool.query.mock.calls.map((call) => textoSql(call[0]));

// Simula la lectura de getAnulacionPrevia sobre mockPool.
function prepararPrevia({ idVenta, total = 350, metodo = "Efectivo", esHoy = true, estado = "COMPLETADA", cajaAbierta = true, fechaAnulacion = null, existe = true }) {
  mockPool.query.mockImplementation(async (sql) => {
    const sqlText = textoSql(sql);

    if (sqlText.includes("FROM ventas WHERE id_venta = $1")) {
      if (!existe) return { rows: [], rowCount: 0 };
      return {
        rows: [
          {
            id_venta: idVenta,
            fecha_venta: new Date().toISOString(),
            total,
            subtotal: total,
            monto_iva: 0,
            metodo_pago: metodo,
            notas: "Venta mostrador",
            estado,
            fecha_anulacion: fechaAnulacion,
          },
        ],
        rowCount: 1,
      };
    }
    if (sqlText.includes("FROM caja c, ventas v")) {
      return cajaAbierta ? { rows: [{ id_caja: 1, en_periodo: esHoy }], rowCount: 1 } : { rows: [], rowCount: 0 };
    }
    return { rows: [], rowCount: 0 };
  });
}

// Simula la transacción de anularVenta con una venta configurable.
function prepararVenta({ idVenta, total = 350, metodo = "Efectivo", esHoy = true, estado = "COMPLETADA", cajaAbierta = true, fechaAnulacion = null }) {
  mockClient.query.mockImplementation(async (sql) => {
    const sqlText = textoSql(sql);

    if (sqlText.includes("FROM ventas WHERE id_venta = $1 FOR UPDATE")) {
      return {
        rows: [
          {
            id_venta: idVenta,
            fecha_venta: new Date().toISOString(),
            total,
            subtotal: total,
            monto_iva: 0,
            metodo_pago: metodo,
            notas: "Venta mostrador",
            estado,
            fecha_anulacion: fechaAnulacion,
          },
        ],
        rowCount: 1,
      };
    }
    // Caja abierta actual + si la venta cae en su periodo (esHoy = la venta pertenece a la caja abierta)
    if (sqlText.includes("FROM caja c, ventas v")) {
      return cajaAbierta ? { rows: [{ id_caja: 1, en_periodo: esHoy }], rowCount: 1 } : { rows: [], rowCount: 0 };
    }
    if (sqlText.includes("UPDATE items") && sqlText.includes("stock_actual + s.qty")) {
      return { rows: [{ id_item: 12, qty: 3 }], rowCount: 1 };
    }
    return { rows: [], rowCount: 1 };
  });
}

describe("POST /anularventa/:id - Anulación de ventas (mismo día y devoluciones de días anteriores)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSesion(USUARIO_ADMIN);
  });

  it("Mismo día (Efectivo): marca ANULADA con fecha/usuario/motivo, regresa stock con kardex y NO toca caja ni montos", async () => {
    prepararVenta({ idVenta: 100, metodo: "Efectivo", esHoy: true });

    const res = await request(app)
      .post("/anularventa/100").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Devolución por garantía" })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Venta anulada.");
    expect(res.body.result).toMatchObject({ idVenta: 100, yaAnulada: false, devolucionRegistrada: false });

    const queries = consultas();
    expect(queries).toContain("BEGIN");
    expect(queries).toContain("COMMIT");

    // Stock + kardex
    expect(queries.find((q) => q.includes("UPDATE items") && q.includes("stock_actual + s.qty"))).toBeDefined();
    expect(queries.find((q) => q.includes("INSERT INTO movimientos_inventario") && q.includes("ANULACION_VENTA"))).toBeDefined();

    // Ningún movimiento ni ajuste de caja (evita el doble descuento del efectivo)
    expect(queries.find((q) => q.includes("INSERT INTO movimientos_caja"))).toBeUndefined();
    expect(queries.find((q) => q.includes("UPDATE caja"))).toBeUndefined();

    // La venta conserva sus montos y guarda fecha/usuario/motivo de anulación
    const llamadaUpdate = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("UPDATE ventas"));
    expect(llamadaUpdate).toBeDefined();
    const sqlUpdate = textoSql(llamadaUpdate[0]);
    expect(sqlUpdate).toContain("estado = 'ANULADA'");
    expect(sqlUpdate).toContain("fecha_anulacion = timezone('UTC', now())");
    expect(sqlUpdate).toContain("id_usuario_anulacion");
    expect(sqlUpdate).toContain("motivo_anulacion");
    expect(sqlUpdate).toContain("anulada_con_devolucion");
    expect(sqlUpdate).not.toMatch(/total\s*=\s*0/);
    expect(sqlUpdate).not.toMatch(/subtotal\s*=\s*0/);
    expect(llamadaUpdate[1][0]).toBe(1);
    expect(llamadaUpdate[1][1]).toBe("Devolución por garantía");
    expect(llamadaUpdate[1][2]).toContain("[ANULADA]");
    expect(llamadaUpdate[1][4]).toBe(false); // sin devolución

    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Mismo día (Tarjeta): regresa stock y no registra movimiento de caja", async () => {
    prepararVenta({ idVenta: 101, total: 800, metodo: "Tarjeta", esHoy: true });
    mockSesion(USUARIO_EMPLEADO);

    const res = await request(app)
      .post("/anularventa/101").set(AUTH_HEADER)
      .send({ idUsuario: 2, motivo: "Cancelación de pedido" });

    expect(res.status).toBe(200);
    const queries = consultas();
    expect(queries.find((q) => q.includes("stock_actual + s.qty"))).toBeDefined();
    expect(queries.find((q) => q.includes("INSERT INTO movimientos_caja"))).toBeUndefined();
    expect(queries.find((q) => q.includes("UPDATE caja"))).toBeUndefined();
  });

  it("Sin motivo (o menor a 3 caracteres): HTTP 400 sin abrir transacción", async () => {
    prepararVenta({ idVenta: 102 });

    const sinMotivo = await request(app).post("/anularventa/102").set(AUTH_HEADER).send({ idUsuario: 1 });
    expect(sinMotivo.status).toBe(400);
    expect(sinMotivo.body.error).toContain("motivo");

    const motivoCorto = await request(app).post("/anularventa/102").set(AUTH_HEADER).send({ idUsuario: 1, motivo: " ab " });
    expect(motivoCorto.status).toBe(400);

    expect(consultas()).not.toContain("BEGIN");
  });

  it("Día anterior como empleado (Efectivo): HTTP 200, revierte stock y registra DEVOLUCION a nombre del empleado", async () => {
    prepararVenta({ idVenta: 103, total: 350, metodo: "Efectivo", esHoy: false });
    mockSesion(USUARIO_EMPLEADO);

    const res = await request(app)
      .post("/anularventa/103").set(AUTH_HEADER)
      .send({ idUsuario: 999, motivo: "Cliente se arrepintió" });

    expect(res.status).toBe(200);
    expect(res.body.result).toMatchObject({ idVenta: 103, yaAnulada: false, devolucionRegistrada: true });

    const queries = consultas();
    expect(queries).toContain("BEGIN");
    expect(queries).toContain("COMMIT");
    expect(queries).not.toContain("ROLLBACK");
    expect(queries.find((q) => q.includes("stock_actual + s.qty"))).toBeDefined();

    // La devolución y la anulación quedan a nombre del empleado de la sesión (id 2), no del body
    const mov = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("INSERT INTO movimientos_caja"));
    expect(mov).toBeDefined();
    expect(textoSql(mov[0])).toContain("'DEVOLUCION'");
    expect(mov[1]).toEqual([1, 350, "Devolución venta #103", USUARIO_EMPLEADO.id_usuario, "Efectivo", 103]);

    const upd = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("UPDATE ventas"));
    expect(upd).toBeDefined();
    expect(upd[1][0]).toBe(USUARIO_EMPLEADO.id_usuario);
    expect(upd[1][4]).toBe(true);
  });

  it("Día anterior como admin (Efectivo): exige caja abierta y registra DEVOLUCION en efectivo ligada a la venta", async () => {
    prepararVenta({ idVenta: 104, total: 500, metodo: "Efectivo", esHoy: false });

    const res = await request(app)
      .post("/anularventa/104").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Producto defectuoso" });

    expect(res.status).toBe(200);
    expect(res.body.result.devolucionRegistrada).toBe(true);
    const upd = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("UPDATE ventas"));
    expect(upd[1][4]).toBe(true); // anulada_con_devolucion

    const llamada = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("INSERT INTO movimientos_caja"));
    expect(llamada).toBeDefined();
    expect(textoSql(llamada[0])).toContain("'DEVOLUCION'");
    // [id_caja, monto, concepto, id_usuario, metodo_pago, id_venta]
    expect(llamada[1]).toEqual([1, 500, "Devolución venta #104", 1, "Efectivo", 104]);

    // No se escribe monto_actual: el efectivo se calcula con una sola fórmula
    expect(consultas().find((q) => q.includes("UPDATE caja"))).toBeUndefined();
    expect(consultas().find((q) => q.includes("stock_actual + s.qty"))).toBeDefined();
  });

  it("Día anterior como admin (Efectivo) sin caja abierta: HTTP 400 y rollback", async () => {
    prepararVenta({ idVenta: 105, metodo: "Efectivo", esHoy: false, cajaAbierta: false });

    const res = await request(app)
      .post("/anularventa/105").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Producto defectuoso" });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("La caja está cerrada");
    const queries = consultas();
    expect(queries).toContain("ROLLBACK");
    expect(queries.find((q) => q.includes("INSERT INTO movimientos_caja"))).toBeUndefined();
    expect(queries.find((q) => q.includes("UPDATE items"))).toBeUndefined();
  });

  it("Día anterior como admin (Tarjeta): registra DEVOLUCION con el método de la venta sin requerir caja", async () => {
    prepararVenta({ idVenta: 106, total: 900, metodo: "Tarjeta", esHoy: false, cajaAbierta: false });

    const res = await request(app)
      .post("/anularventa/106").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Cobro duplicado" });

    expect(res.status).toBe(200);
    const llamada = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("INSERT INTO movimientos_caja"));
    expect(llamada).toBeDefined();
    expect(llamada[1]).toEqual([null, 900, "Devolución venta #106", 1, "Tarjeta", 106]);
    expect(consultas().find((q) => q.includes("UPDATE caja"))).toBeUndefined();
  });

  it("Mismo día pero con su caja ya cerrada (hay otra caja abierta): empleado registra DEVOLUCION a su nombre y marca anulada_con_devolucion", async () => {
    // La venta es de hoy, pero anterior a la apertura de la caja abierta actual (en_periodo = false)
    prepararVenta({ idVenta: 109, total: 250, metodo: "Efectivo", esHoy: false });
    mockSesion(USUARIO_EMPLEADO);

    const res = await request(app)
      .post("/anularventa/109").set(AUTH_HEADER)
      .send({ idUsuario: 2, motivo: "Error de captura" });
    expect(res.status).toBe(200);
    expect(res.body.result.devolucionRegistrada).toBe(true);

    const mov = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("INSERT INTO movimientos_caja"));
    expect(mov).toBeDefined();
    expect(mov[1]).toEqual([1, 250, "Devolución venta #109", USUARIO_EMPLEADO.id_usuario, "Efectivo", 109]);
    const upd = mockClient.query.mock.calls.find((c) => textoSql(c[0]).includes("UPDATE ventas"));
    expect(upd[1][0]).toBe(USUARIO_EMPLEADO.id_usuario);
    expect(upd[1][4]).toBe(true);
  });

  it("Venta ya anulada (legado con total 0): HTTP 400 y no devuelve stock ni caja dos veces", async () => {
    prepararVenta({ idVenta: 107, total: 0, estado: "ANULADA" });

    const res = await request(app)
      .post("/anularventa/107").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Intento duplicado" });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("ya se encuentra anulada");

    const queries = consultas();
    expect(queries.find((q) => q.includes("UPDATE items"))).toBeUndefined();
    expect(queries.find((q) => q.includes("UPDATE caja"))).toBeUndefined();
    expect(queries.find((q) => q.includes("INSERT INTO movimientos_caja"))).toBeUndefined();
    expect(queries).toContain("ROLLBACK");
    expect(queries).not.toContain("COMMIT");
    expect(mockClient.release).toHaveBeenCalled();
  });

  it("Venta ya anulada con fecha_anulacion (formato nuevo): HTTP 400", async () => {
    prepararVenta({ idVenta: 108, total: 350, estado: "ANULADA", fechaAnulacion: new Date().toISOString() });

    const res = await request(app)
      .post("/anularventa/108").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Otra vez" });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("ya se encuentra anulada");
  });

  it("GET /getanulacionprevia/:id venta en periodo de caja abierta: solo lectura sin devolución", async () => {
    prepararPrevia({ idVenta: 200, total: 420, metodo: "Efectivo", esHoy: true });

    const res = await request(app).get("/getanulacionprevia/200").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        idVenta: 200,
        total: 420,
        metodoPago: "Efectivo",
        esEfectivo: true,
        conDevolucion: false,
        puedeAnular: true,
        motivoBloqueo: null,
      },
    });

    const queries = consultasPool();
    expect(queries.length).toBeGreaterThanOrEqual(2);
    for (const q of queries) {
      expect(q).not.toMatch(/\b(INSERT|UPDATE|DELETE|BEGIN|COMMIT|ROLLBACK)\b/i);
      expect(q).not.toMatch(/FOR UPDATE/i);
    }
    expect(mockPool.connect).not.toHaveBeenCalled();
  });

  it("GET /getanulacionprevia/:id venta de hoy con caja anterior cerrada y otra abierta: indica conDevolucion = true", async () => {
    prepararPrevia({ idVenta: 201, total: 250, metodo: "Efectivo", esHoy: false, cajaAbierta: true });

    const res = await request(app).get("/getanulacionprevia/201").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        idVenta: 201,
        total: 250,
        metodoPago: "Efectivo",
        esEfectivo: true,
        conDevolucion: true,
        puedeAnular: true,
        motivoBloqueo: null,
      },
    });
  });

  it("GET /getanulacionprevia/:id efectivo de corte cerrado sin caja abierta: bloquea con el mismo motivo que anularVenta", async () => {
    prepararPrevia({ idVenta: 202, total: 500, metodo: "Efectivo", esHoy: false, cajaAbierta: false });
    const resPrevia = await request(app).get("/getanulacionprevia/202").set(AUTH_HEADER);

    prepararVenta({ idVenta: 202, total: 500, metodo: "Efectivo", esHoy: false, cajaAbierta: false });
    const resAnular = await request(app)
      .post("/anularventa/202").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Motivo de prueba" });

    expect(resPrevia.status).toBe(200);
    expect(resPrevia.body.data).toMatchObject({
      idVenta: 202,
      esEfectivo: true,
      conDevolucion: true,
      puedeAnular: false,
    });
    expect(resAnular.status).toBe(400);
    expect(resPrevia.body.data.motivoBloqueo).toBe(resAnular.body.error);
  });

  it("GET /getanulacionprevia/:id tarjeta de corte cerrado sin caja abierta: permite anular con devolución", async () => {
    prepararPrevia({ idVenta: 203, total: 900, metodo: "Tarjeta", esHoy: false, cajaAbierta: false });

    const res = await request(app).get("/getanulacionprevia/203").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        idVenta: 203,
        total: 900,
        metodoPago: "Tarjeta",
        esEfectivo: false,
        conDevolucion: true,
        puedeAnular: true,
        motivoBloqueo: null,
      },
    });
  });

  it("GET /getanulacionprevia/:id venta ya anulada (empleado): bloqueada con motivo de ya anulada", async () => {
    mockSesion(USUARIO_EMPLEADO);
    prepararPrevia({ idVenta: 204, total: 350, metodo: "Efectivo", estado: "ANULADA", fechaAnulacion: new Date().toISOString() });

    const res = await request(app).get("/getanulacionprevia/204").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      idVenta: 204,
      puedeAnular: false,
      motivoBloqueo: "La venta ya se encuentra anulada.",
    });
  });

  it("GET /getanulacionprevia/:id valida ID inválido/fuera de rango (400), inexistente (404) y sin sesión (401)", async () => {
    for (const badId of ["abc", "0", "-1", "2147483648"]) {
      const res = await request(app).get(`/getanulacionprevia/${badId}`).set(AUTH_HEADER);
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();

    prepararPrevia({ idVenta: 9999, existe: false });
    const res404 = await request(app).get("/getanulacionprevia/9999").set(AUTH_HEADER);
    expect(res404.status).toBe(404);

    const res401 = await request(app).get("/getanulacionprevia/200");
    expect(res401.status).toBe(401);
  });

  it("POST /anularventa/:id con conDevolucionEsperada coincidente: HTTP 200", async () => {
    prepararVenta({ idVenta: 205, total: 300, metodo: "Efectivo", esHoy: true });
    const resSin = await request(app)
      .post("/anularventa/205").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Cancelación válida", conDevolucionEsperada: false });
    expect(resSin.status).toBe(200);
    expect(resSin.body.result.devolucionRegistrada).toBe(false);

    jest.clearAllMocks();
    mockSesion(USUARIO_ADMIN);
    prepararVenta({ idVenta: 206, total: 300, metodo: "Efectivo", esHoy: false, cajaAbierta: true });
    const resCon = await request(app)
      .post("/anularventa/206").set(AUTH_HEADER)
      .send({ idUsuario: 1, motivo: "Devolución válida", conDevolucionEsperada: true });
    expect(resCon.status).toBe(200);
    expect(resCon.body.result.devolucionRegistrada).toBe(true);
  });

  it("POST /anularventa/:id con conDevolucionEsperada distinta: HTTP 409 sin tocar inventario, venta ni caja", async () => {
    for (const cajaAbierta of [true, false]) {
      jest.clearAllMocks();
      mockSesion(USUARIO_ADMIN);
      prepararVenta({ idVenta: 207, total: 400, metodo: "Efectivo", esHoy: false, cajaAbierta });

      const res = await request(app)
        .post("/anularventa/207").set(AUTH_HEADER)
        .send({ idUsuario: 1, motivo: "Cambio de caja", conDevolucionEsperada: false });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("La caja cambió mientras revisabas. Vuelve a leer qué pasará y confirma de nuevo.");

      const queries = consultas();
      expect(queries).toContain("ROLLBACK");
      expect(queries).not.toContain("COMMIT");
      expect(queries.find((q) => q.includes("UPDATE items"))).toBeUndefined();
      expect(queries.find((q) => q.includes("INSERT INTO movimientos_inventario"))).toBeUndefined();
      expect(queries.find((q) => q.includes("INSERT INTO movimientos_caja"))).toBeUndefined();
      expect(queries.find((q) => q.includes("UPDATE ventas"))).toBeUndefined();
      expect(mockClient.release).toHaveBeenCalled();
    }
  });

  it("POST /anularventa/:id con conDevolucionEsperada no booleano: HTTP 400 sin abrir transacción", async () => {
    prepararVenta({ idVenta: 208 });

    for (const valor of ["true", 1, null]) {
      const res = await request(app)
        .post("/anularventa/208").set(AUTH_HEADER)
        .send({ idUsuario: 1, motivo: "Valor inválido", conDevolucionEsperada: valor });
      expect(res.status).toBe(400);
    }
    expect(consultas()).not.toContain("BEGIN");
  });

  it("La previa y anularVenta comparten _evaluarAnulacion (sin bloqueo en previa, FOR UPDATE OF c en anular)", async () => {
    const spy = jest.spyOn(VentaService, "_evaluarAnulacion");
    try {
      prepararPrevia({ idVenta: 209, total: 200, metodo: "Efectivo", esHoy: true });
      const resPrevia = await request(app).get("/getanulacionprevia/209").set(AUTH_HEADER);
      expect(resPrevia.status).toBe(200);

      prepararVenta({ idVenta: 209, total: 200, metodo: "Efectivo", esHoy: true });
      const resAnular = await request(app)
        .post("/anularventa/209").set(AUTH_HEADER)
        .send({ idUsuario: 1, motivo: "Misma evaluación" });
      expect(resAnular.status).toBe(200);

      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls[0][2]).toEqual({ bloquear: false });
      expect(spy.mock.calls[1][2]).toEqual({ bloquear: true });

      const sqlCajaPrevia = consultasPool().find((q) => q.includes("FROM caja c, ventas v"));
      const sqlCajaAnular = consultas().find((q) => q.includes("FROM caja c, ventas v"));
      expect(sqlCajaPrevia).toBeDefined();
      expect(sqlCajaPrevia).not.toMatch(/FOR UPDATE/i);
      expect(sqlCajaAnular).toBeDefined();
      expect(sqlCajaAnular).toMatch(/FOR UPDATE OF c/i);
    } finally {
      spy.mockRestore();
    }
  });
});
