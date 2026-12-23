const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const app = require("../src/index");
const { mockClient, mockPool } = require("pg");

// Configura el mock del client: items por id, y opciones para idempotencia.
function configurarClient({ items = {}, ventaPrevia = null, errorInsertVenta = null } = {}) {
  mockClient.query.mockImplementation(async (sql) => {
    const t = typeof sql === "string" ? sql : sql?.text || "";
    if (t === "BEGIN" || t === "COMMIT" || t === "ROLLBACK") return { rows: [] };
    if (t.includes("SELECT id_caja FROM caja")) return { rows: [{ id_caja: 1 }], rowCount: 1 };
    if (t.includes("FROM ventas WHERE clave_idempotencia")) {
      return ventaPrevia ? { rows: [{ id_venta: ventaPrevia }], rowCount: 1 } : { rows: [], rowCount: 0 };
    }
    if (t.includes("INSERT INTO ventas")) {
      if (errorInsertVenta) throw errorInsertVenta;
      return { rows: [{ id_venta: 201, fecha_venta: "2026-10-04T12:00:00Z", estado: "COMPLETADA" }], rowCount: 1 };
    }
    if (t.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) return { rows: [items.__ultimo || { nombre: "X", es_servicio: false, costo_referencia: null }], rowCount: 1 };
    return { rows: [], rowCount: 1 };
  });
}

function configurarItems(listaPorOrden) {
  let n = 0;
  const base = mockClient.query.getMockImplementation();
  mockClient.query.mockImplementation(async (sql, params) => {
    const t = typeof sql === "string" ? sql : sql?.text || "";
    if (t.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) {
      const fila = listaPorOrden[n++] || listaPorOrden[listaPorOrden.length - 1];
      return { rows: [fila], rowCount: 1 };
    }
    return base(sql, params);
  });
}

const llamadas = (fragmento) =>
  mockClient.query.mock.calls.filter(([sql]) => String(sql).includes(fragmento));

const post = (payload) => request(app).post("/postventa").set(AUTH_HEADER).send(payload);

describe("POST /postventa - subtotal editable como ajuste", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPool.query.mockImplementation(async (sql) => {
      const t = typeof sql === "string" ? sql : sql?.text || "";
      if (t.includes("caja") && t.includes("ABIERTA")) {
        return { rows: [{ id_caja: 1, estado: "ABIERTA", monto_inicial: 0, monto_actual: 0, hora_apertura: "08:00:00" }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
  });

  it("guarda ajuste, motivo y subtotal_neto repartido entre líneas", async () => {
    configurarClient();
    configurarItems([
      { nombre: "Servicio", es_servicio: true },
      { nombre: "Refacción", es_servicio: false },
      { nombre: "Llave", es_servicio: false },
    ]);

    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Efectivo", subtotal: 270, total: 270, motivoAjuste: "Descuento cliente frecuente" },
      carrito: [
        { id: 1, cantidad: 1, precio: 200 },
        { id: 2, cantidad: 1, precio: 0 },
        { id: 3, cantidad: 1, precio: 100 },
      ],
    });

    expect(res.status).toBe(201);
    const [, paramsVenta] = llamadas("INSERT INTO ventas")[0];
    // subtotal, iva, total ... ajuste, motivo, clave
    expect(paramsVenta[2]).toBe(270);
    expect(paramsVenta[7]).toBe(-30);
    expect(paramsVenta[8]).toBe("Descuento cliente frecuente");
    expect(paramsVenta[9]).toBeNull();

    const netos = llamadas("INSERT INTO detalle_ventas").map(([, p]) => p[6]);
    expect(netos).toEqual([180, 0, 90]);
  });

  it("sin subtotal usa la suma de líneas (ajuste 0)", async () => {
    configurarClient();
    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Tarjeta", total: 150 },
      carrito: [{ id: 10, cantidad: 2, precio: 75 }],
    });
    expect(res.status).toBe(201);
    const [, p] = llamadas("INSERT INTO ventas")[0];
    expect(p[2]).toBe(150);
    expect(p[7]).toBe(0);
    expect(p[8]).toBeNull();
    expect(llamadas("INSERT INTO detalle_ventas")[0][1][6]).toBe(150);
  });

  it("con factura calcula IVA 16% sobre el subtotal ajustado", async () => {
    configurarClient();
    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Tarjeta", subtotal: 100, montoIva: 16, total: 116, requiereFactura: true },
      carrito: [{ id: 10, cantidad: 1, precio: 120 }],
    });
    expect(res.status).toBe(201);
    const [, p] = llamadas("INSERT INTO ventas")[0];
    expect(p[3]).toBe(16);
    expect(p[4]).toBe(116);
    expect(p[7]).toBe(-20);
  });

  it("rechaza (400) cuando total != subtotal + IVA", async () => {
    configurarClient();
    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Efectivo", subtotal: 100, total: 130 },
      carrito: [{ id: 10, cantidad: 1, precio: 100 }],
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no coincide con subtotal/);
    expect(llamadas("INSERT INTO ventas")).toHaveLength(0);
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
  });

  it("rechaza (400) un subtotal negativo", async () => {
    configurarClient();
    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Efectivo", subtotal: -5, total: -5 },
      carrito: [{ id: 10, cantidad: 1, precio: 100 }],
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/negativo/);
  });
});

describe("POST /postventa - idempotencia", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPool.query.mockImplementation(async (sql) => {
      const t = typeof sql === "string" ? sql : sql?.text || "";
      return t.includes("caja") && t.includes("ABIERTA")
        ? { rows: [{ id_caja: 1, estado: "ABIERTA", monto_inicial: 0, monto_actual: 0 }], rowCount: 1 }
        : { rows: [], rowCount: 0 };
    });
  });

  const payload = (clave) => ({
    datosVenta: { idUsuario: 1, metodoPago: "Tarjeta", total: 100, claveIdempotencia: clave },
    carrito: [{ id: 10, cantidad: 1, precio: 100 }],
  });

  it("si la clave ya existe devuelve la venta existente sin insertar ni tocar stock/caja", async () => {
    configurarClient({ ventaPrevia: 77 });
    const res = await post(payload("clave-1"));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ idVenta: 77, duplicada: true });
    expect(llamadas("INSERT INTO ventas")).toHaveLength(0);
    expect(llamadas("INSERT INTO detalle_ventas")).toHaveLength(0);
    expect(llamadas("UPDATE items SET stock_actual")).toHaveLength(0);
    expect(llamadas("UPDATE caja")).toHaveLength(0);
    expect(mockClient.query).not.toHaveBeenCalledWith("BEGIN");
    expect(mockClient.release).toHaveBeenCalled();
  });

  it("con clave nueva inserta la venta y guarda la clave", async () => {
    configurarClient();
    const res = await post(payload("clave-2"));
    expect(res.status).toBe(201);
    expect(res.body.duplicada).toBeUndefined();
    expect(llamadas("INSERT INTO ventas")[0][1][9]).toBe("clave-2");
  });

  it("carrera: si el INSERT choca con el índice único (23505) hace ROLLBACK y devuelve la existente", async () => {
    const errUnico = Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" });
    let busquedas = 0;
    configurarClient({ errorInsertVenta: errUnico });
    const base = mockClient.query.getMockImplementation();
    mockClient.query.mockImplementation(async (sql, params) => {
      if (String(sql).includes("FROM ventas WHERE clave_idempotencia")) {
        busquedas++;
        return busquedas === 1 ? { rows: [], rowCount: 0 } : { rows: [{ id_venta: 55 }], rowCount: 1 };
      }
      return base(sql, params);
    });

    const res = await post(payload("clave-3"));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ idVenta: 55, duplicada: true });
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
  });

  it("sin clave mantiene el comportamiento actual (no busca duplicados)", async () => {
    configurarClient();
    const res = await post({
      datosVenta: { idUsuario: 1, metodoPago: "Tarjeta", total: 100 },
      carrito: [{ id: 10, cantidad: 1, precio: 100 }],
    });
    expect(res.status).toBe(201);
    expect(llamadas("FROM ventas WHERE clave_idempotencia")).toHaveLength(0);
  });
});
