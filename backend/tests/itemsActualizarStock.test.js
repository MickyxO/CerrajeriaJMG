const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool } = require("pg");
const itemsRoutes = require("../src/routes/items/items.routes");

const app = express();
app.use(express.json());
app.use("/", itemsRoutes);

beforeEach(() => {
  jest.clearAllMocks();
  mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("Protección de StockActual en PUT /putitem/:id y alta en POST /postitem", () => {
  test("PUT /putitem/:id ignora StockActual en producto físico y no incluye stock_actual en el UPDATE", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("LOWER(TRIM(REGEXP_REPLACE")) return { rows: [], rowCount: 0 };
      if (sql.includes("UPDATE items SET")) {
        return {
          rows: [
            {
              id_item: 10,
              nombre: "Llave Nissan Editada",
              descripcion: null,
              id_categoria: 1,
              precio_venta: 149.9,
              costo_referencia: 37.25,
              es_servicio: false,
              stock_actual: -2,
              stock_minimo: 3,
              compatibilidad_marca: "Nissan",
              tipo_chip: null,
              frecuencia: null,
              activo: true,
              imagen_url: null,
              codigo_ubicacion: "A1",
              alerta_stock: true,
              id_item_refaccion: null,
              cantidad_refaccion: 1,
              codigo_barras: null,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/putitem/10")
      .set(AUTH_HEADER)
      .send({
        Nombre: "Llave Nissan Editada",
        PrecioVenta: 149.9,
        CostoReferencia: 37.25,
        EsServicio: false,
        StockActual: 99,
        StockMinimo: 3,
        AlertaStock: true,
      });

    expect(res.status).toBe(200);

    const updateCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("UPDATE items SET"));
    expect(updateCall).toBeDefined();
    expect(updateCall[0]).not.toContain("stock_actual");
    expect(updateCall[0]).toContain("stock_minimo");
    expect(updateCall[0]).toContain("precio_venta");
    expect(updateCall[0]).toContain("costo_referencia");
    expect(updateCall[1]).toContain(149.9);
    expect(updateCall[1]).toContain(37.25);
    expect(updateCall[1]).not.toContain(99);
  });

  test("PUT /putitem/:id con EsServicio: true sigue forzando stock_actual = 0, stock_minimo = 0 y alerta_stock = false", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("UPDATE items SET")) {
        return {
          rows: [
            {
              id_item: 12,
              nombre: "Duplicado domicilio",
              descripcion: null,
              id_categoria: 2,
              precio_venta: 250,
              costo_referencia: 0,
              es_servicio: true,
              stock_actual: 0,
              stock_minimo: 0,
              compatibilidad_marca: null,
              tipo_chip: null,
              frecuencia: null,
              activo: true,
              imagen_url: null,
              codigo_ubicacion: null,
              alerta_stock: false,
              id_item_refaccion: null,
              cantidad_refaccion: 1,
              codigo_barras: null,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/putitem/12")
      .set(AUTH_HEADER)
      .send({
        EsServicio: true,
        StockActual: 15,
        StockMinimo: 5,
        AlertaStock: true,
      });

    expect(res.status).toBe(200);

    const updateCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("UPDATE items SET"));
    expect(updateCall).toBeDefined();
    expect(updateCall[0]).toContain("es_servicio =");
    expect(updateCall[0]).toContain("stock_actual =");
    expect(updateCall[0]).toContain("stock_minimo =");
    expect(updateCall[0]).toContain("alerta_stock =");
    expect(updateCall[1]).toEqual(expect.arrayContaining([true, 0, 0, false, 12]));
    expect(updateCall[1]).not.toContain(15);
  });

  test("POST /postitem sigue guardando el StockActual inicial al crear un producto físico", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("LOWER(TRIM(REGEXP_REPLACE")) return { rows: [], rowCount: 0 };
      if (sql.includes("SELECT 1 FROM categorias")) return { rows: [{ "?column?": 1 }], rowCount: 1 };
      if (sql.includes("INSERT INTO items")) return { rows: [{ id_item: 77 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postitem")
      .set(AUTH_HEADER)
      .send({
        Nombre: "Carcasa VW 3 Botones",
        IdCategoria: 1,
        PrecioVenta: 149.9,
        CostoReferencia: 37.25,
        EsServicio: false,
        StockActual: 8,
        StockMinimo: 2,
        AlertaStock: true,
        CodigoBarras: "7509876543210",
      });

    expect(res.status).toBe(201);

    const insertCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("INSERT INTO items"));
    expect(insertCall).toBeDefined();
    expect(insertCall[1][3]).toBe(149.9);
    expect(insertCall[1][4]).toBe(37.25);
    expect(insertCall[1][6]).toBe(8);
  });
});
