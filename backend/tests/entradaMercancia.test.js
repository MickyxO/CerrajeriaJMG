const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool, mockClient } = require("pg");
const inventarioRoutes = require("../src/routes/inventario/inventario.routes");

const app = express();
app.use(express.json());
app.use("/", inventarioRoutes);

beforeEach(() => {
  jest.clearAllMocks();
  mockPool.connect.mockResolvedValue(mockClient);
  mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 });
  mockClient.release.mockResolvedValue();
});

describe("POST /postentradamercancia - Entrada de mercancía", () => {
  test("registra una entrada válida de 2 productos (incluyendo stock previo negativo) en una sola transacción", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 10,
              nombre: "Llave Nissan",
              stock_actual: 3,
              costo_referencia: "25.00",
              es_servicio: false,
              activo: true,
            },
            {
              id_item: 20,
              nombre: "Carcasa VW",
              stock_actual: -2,
              costo_referencia: "40.50",
              es_servicio: false,
              activo: true,
            },
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [
          { idItem: 10, cantidad: 5 },
          { idItem: 20, cantidad: 10 },
        ],
        nota: "Pedido proveedor semanal",
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: "Entrada de mercancía registrada",
      result: {
        lineas: [
          {
            IdItem: 10,
            Nombre: "Llave Nissan",
            Cantidad: 5,
            StockAnterior: 3,
            StockActual: 8,
            CostoAnterior: 25,
            CostoNuevo: 25,
          },
          {
            IdItem: 20,
            Nombre: "Carcasa VW",
            Cantidad: 10,
            StockAnterior: -2,
            StockActual: 8,
            CostoAnterior: 40.5,
            CostoNuevo: 40.5,
          },
        ],
        totalPiezas: 15,
      },
    });

    expect(mockPool.connect).toHaveBeenCalledTimes(1);
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.query).not.toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalledTimes(1);

    const selectCall = mockClient.query.mock.calls.find(([sql]) =>
      sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")
    );
    expect(selectCall).toBeDefined();
    expect(selectCall[1]).toEqual([[10, 20]]);

    const updateCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("UPDATE items SET")
    );
    expect(updateCalls).toHaveLength(2);
    expect(updateCalls[0][0]).toContain("stock_actual = stock_actual + $1");
    expect(updateCalls[0][0]).not.toContain("costo_referencia");
    expect(updateCalls[0][1]).toEqual([5, 10]);
    expect(updateCalls[1][0]).toContain("stock_actual = stock_actual + $1");
    expect(updateCalls[1][0]).not.toContain("costo_referencia");
    expect(updateCalls[1][1]).toEqual([10, 20]);

    const insertCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("INSERT INTO movimientos_inventario")
    );
    expect(insertCalls).toHaveLength(2);
    expect(insertCalls[0][0]).toContain("'ENTRADA'");
    expect(insertCalls[0][1]).toEqual([
      10,
      5,
      1,
      "Entrada de mercancía · Pedido proveedor semanal",
    ]);
    expect(insertCalls[1][0]).toContain("'ENTRADA'");
    expect(insertCalls[1][1]).toEqual([
      20,
      10,
      1,
      "Entrada de mercancía · Pedido proveedor semanal",
    ]);
  });

  test("combina renglones repetidos del mismo producto en un solo UPDATE e INSERT con la suma y el último costo informado", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 15,
              nombre: "Forja Y11",
              stock_actual: 4,
              costo_referencia: "10.00",
              es_servicio: false,
              activo: true,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [
          { idItem: 15, cantidad: 3, costo: 11.5 },
          { idItem: 15, cantidad: 7, costo: 12.25 },
          { idItem: 15, cantidad: 2, costo: "" },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.result).toEqual({
      lineas: [
        {
          IdItem: 15,
          Nombre: "Forja Y11",
          Cantidad: 12,
          StockAnterior: 4,
          StockActual: 16,
          CostoAnterior: 10,
          CostoNuevo: 12.25,
        },
      ],
      totalPiezas: 12,
    });

    const updateCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("UPDATE items SET")
    );
    expect(updateCalls).toHaveLength(1);
    expect(updateCalls[0][0]).toContain("stock_actual = stock_actual + $1");
    expect(updateCalls[0][0]).toContain("costo_referencia = $2");
    expect(updateCalls[0][1]).toEqual([12, 12.25, 15]);

    const insertCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("INSERT INTO movimientos_inventario")
    );
    expect(insertCalls).toHaveLength(1);
    expect(insertCalls[0][1]).toEqual([
      15,
      12,
      1,
      "Entrada de mercancía · Costo: $10.00 → $12.25",
    ]);
  });

  test("con costo distinto actualiza costo_referencia y lo menciona en el comentario; sin costo no toca costo_referencia", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 1,
              nombre: "Chip TPX",
              stock_actual: 2,
              costo_referencia: "80.00",
              es_servicio: false,
              activo: true,
            },
            {
              id_item: 2,
              nombre: "Batería CR2032",
              stock_actual: 10,
              costo_referencia: "15.00",
              es_servicio: false,
              activo: true,
            },
            {
              id_item: 3,
              nombre: "Control Genérico",
              stock_actual: 5,
              costo_referencia: "120.00",
              es_servicio: false,
              activo: true,
            },
          ],
          rowCount: 3,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [
          { idItem: 1, cantidad: 4, costo: 92.346 },
          { idItem: 2, cantidad: 20, costo: null },
          { idItem: 3, cantidad: 2, costo: 120 },
        ],
        nota: "Factura 445",
      });

    expect(res.status).toBe(200);
    expect(res.body.result.lineas[0]).toMatchObject({
      IdItem: 1,
      CostoAnterior: 80,
      CostoNuevo: 92.35,
    });
    expect(res.body.result.lineas[1]).toMatchObject({
      IdItem: 2,
      CostoAnterior: 15,
      CostoNuevo: 15,
    });
    expect(res.body.result.lineas[2]).toMatchObject({
      IdItem: 3,
      CostoAnterior: 120,
      CostoNuevo: 120,
    });

    const updateCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("UPDATE items SET")
    );
    expect(updateCalls).toHaveLength(3);
    expect(updateCalls[0][0]).toContain("costo_referencia = $2");
    expect(updateCalls[0][1]).toEqual([4, 92.35, 1]);
    expect(updateCalls[1][0]).not.toContain("costo_referencia");
    expect(updateCalls[1][1]).toEqual([20, 2]);
    expect(updateCalls[2][0]).not.toContain("costo_referencia");
    expect(updateCalls[2][1]).toEqual([2, 3]);

    const insertCalls = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes("INSERT INTO movimientos_inventario")
    );
    expect(insertCalls[0][1][3]).toBe("Entrada de mercancía · Factura 445 · Costo: $80.00 → $92.35");
    expect(insertCalls[1][1][3]).toBe("Entrada de mercancía · Factura 445");
    expect(insertCalls[2][1][3]).toBe("Entrada de mercancía · Factura 445");
  });

  test("devuelve 400, hace ROLLBACK y no ejecuta UPDATE si falta un producto", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 10,
              nombre: "Llave Nissan",
              stock_actual: 5,
              costo_referencia: "25.00",
              es_servicio: false,
              activo: true,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [
          { idItem: 10, cantidad: 2 },
          { idItem: 999, cantidad: 3 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("No existe el producto #999.");
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(
      mockClient.query.mock.calls.some(([sql]) => sql.includes("UPDATE items"))
    ).toBe(false);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("devuelve 400, hace ROLLBACK y no ejecuta UPDATE si algún producto es un servicio", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 10,
              nombre: "Llave Nissan",
              stock_actual: 5,
              costo_referencia: "25.00",
              es_servicio: false,
              activo: true,
            },
            {
              id_item: 30,
              nombre: "Apertura a domicilio",
              stock_actual: 0,
              costo_referencia: "0.00",
              es_servicio: true,
              activo: true,
            },
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [
          { idItem: 10, cantidad: 2 },
          { idItem: 30, cantidad: 1 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("«Apertura a domicilio» es un servicio y no lleva existencias.");
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(
      mockClient.query.mock.calls.some(([sql]) => sql.includes("UPDATE items"))
    ).toBe(false);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("devuelve 400, hace ROLLBACK y no ejecuta UPDATE si algún producto está inactivo", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items WHERE id_item = ANY($1) FOR UPDATE")) {
        return {
          rows: [
            {
              id_item: 40,
              nombre: "Llave Descontinuada",
              stock_actual: 1,
              costo_referencia: "15.00",
              es_servicio: false,
              activo: false,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postentradamercancia")
      .set(AUTH_HEADER)
      .send({
        lineas: [{ idItem: 40, cantidad: 5 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("«Llave Descontinuada» está desactivado.");
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(
      mockClient.query.mock.calls.some(([sql]) => sql.includes("UPDATE items"))
    ).toBe(false);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  describe("Validaciones previas sin abrir transacción", () => {
    test("rechaza lista vacía con 400 sin abrir transacción", async () => {
      const res = await request(app)
        .post("/postentradamercancia")
        .set(AUTH_HEADER)
        .send({ lineas: [] });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
      expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("rechaza más de 200 renglones con 400 sin abrir transacción", async () => {
      const lineas = Array.from({ length: 201 }, (_, idx) => ({
        idItem: idx + 1,
        cantidad: 1,
      }));

      const res = await request(app)
        .post("/postentradamercancia")
        .set(AUTH_HEADER)
        .send({ lineas });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("200");
      expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("rechaza cantidad 0 indicando el renglón sin abrir transacción", async () => {
      const res = await request(app)
        .post("/postentradamercancia")
        .set(AUTH_HEADER)
        .send({
          lineas: [
            { idItem: 1, cantidad: 2 },
            { idItem: 2, cantidad: 0 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Renglón 2");
      expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("rechaza cantidad decimal indicando el renglón sin abrir transacción", async () => {
      const res = await request(app)
        .post("/postentradamercancia")
        .set(AUTH_HEADER)
        .send({
          lineas: [
            { idItem: 1, cantidad: 2 },
            { idItem: 2, cantidad: 1.5 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Renglón 2");
      expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("rechaza costo negativo indicando el renglón sin abrir transacción", async () => {
      const res = await request(app)
        .post("/postentradamercancia")
        .set(AUTH_HEADER)
        .send({
          lineas: [
            { idItem: 1, cantidad: 2, costo: 10 },
            { idItem: 2, cantidad: 3, costo: -5 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Renglón 2");
      expect(mockPool.connect).not.toHaveBeenCalled();
    });
  });
});
