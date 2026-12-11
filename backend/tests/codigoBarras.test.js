const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool } = require("pg");
const itemsRoutes = require("../src/routes/items/items.routes");
const refaccionesRoutes = require("../src/routes/refacciones/refacciones.routes");
const RefaccionesService = require("../src/services/refacciones/refacciones.service");

const app = express();
app.use(express.json());
app.use("/", itemsRoutes);
app.use("/", refaccionesRoutes);

beforeEach(() => {
  jest.clearAllMocks();
  RefaccionesService._reiniciarCache();
  mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("Código de barras en POST /postitem y PUT /putitem/:id", () => {
  test("POST /postitem normaliza CodigoBarras con trim y devuelve 409 ante duplicado (23505)", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("LOWER(TRIM(REGEXP_REPLACE")) return { rows: [], rowCount: 0 };
      if (sql.includes("SELECT 1 FROM categorias")) return { rows: [{ "?column?": 1 }], rowCount: 1 };
      if (sql.includes("INSERT INTO items")) {
        const err = new Error('duplicate key value violates unique constraint "ux_items_codigo_barras"');
        err.code = "23505";
        throw err;
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postitem")
      .set(AUTH_HEADER)
      .send({
        Nombre: "Llave Con Codigo Repetido",
        IdCategoria: 1,
        PrecioVenta: 120,
        CodigoBarras: "  7501234567890  ",
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain("7501234567890");

    const insertCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("INSERT INTO items"));
    expect(insertCall[1][16]).toBe("7501234567890");
  });

  test("PUT /putitem/:id devuelve 409 ante código de barras duplicado (23505)", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("UPDATE items SET")) {
        const err = new Error('duplicate key value violates unique constraint "ux_items_codigo_barras"');
        err.code = "23505";
        throw err;
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/putitem/15")
      .set(AUTH_HEADER)
      .send({ CodigoBarras: "  ABC-9999  " });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain("ABC-9999");

    const updateCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("UPDATE items SET"));
    expect(updateCall[0]).toContain("codigo_barras = $1");
    expect(updateCall[1][0]).toBe("ABC-9999");
  });
});

describe("Endpoint GET /itemporcodigo/:codigo", () => {
  test("devuelve 200 con el artículo en formato catálogo POS", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("WHERE i.activo = TRUE AND i.codigo_barras = $1")) {
        return {
          rows: [
            {
              id_item: 42,
              nombre: "Pila CR2032 Panasonic",
              descripcion: "Litio 3V",
              id_categoria: 3,
              precio_venta: 45,
              es_servicio: false,
              stock_actual: 12,
              stock_minimo: 3,
              compatibilidad_marca: null,
              tipo_chip: null,
              frecuencia: null,
              imagen_url: null,
              codigo_ubicacion: "P1",
              codigo_barras: "7501234567890",
              alerta_stock: true,
              id_item_refaccion: null,
              cantidad_refaccion: 1,
              nombre_categoria: "Pilas",
              clasificacion_categoria: "Accesorios",
              imagen_categoria: null,
              componentes: [],
              compatibilidades: [],
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/itemporcodigo/7501234567890").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      IdItem: 42,
      Nombre: "Pila CR2032 Panasonic",
      CodigoBarras: "7501234567890",
      CodigoUbicacion: "P1",
      Componentes: [],
      Compatibilidades: [],
    });
  });

  test("devuelve 404 cuando el código no existe y 401 sin autenticación", async () => {
    const res404 = await request(app).get("/itemporcodigo/NOEXISTE123").set(AUTH_HEADER);
    expect(res404.status).toBe(404);

    const res401 = await request(app).get("/itemporcodigo/7501234567890");
    expect(res401.status).toBe(401);
  });
});

describe("Coincidencia exacta de código de barras primero en búsquedas", () => {
  test("GET /buscarrefacciones pone es_codigo_exacto DESC primero y agrega condición por i.codigo_barras", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM pg_extension")) return { rows: [] };
      if (sql.includes("FROM items i")) {
        return {
          rows: [
            {
              id_item: 42,
              nombre: "Pila CR2032",
              id_categoria: 3,
              precio_venta: 45,
              es_servicio: false,
              stock_actual: 12,
              stock_minimo: 3,
              codigo_barras: "7501234567890",
              es_codigo_exacto: true,
              relevancia: 100,
              nombre_categoria: "Pilas",
              clasificacion_categoria: "Accesorios",
              compatibilidades: [],
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/buscarrefacciones")
      .query({ q: "7501234567890" })
      .set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({
      IdItem: 42,
      CodigoBarras: "7501234567890",
      CoincidenciaCodigoBarras: true,
    });

    const consulta = mockPool.query.mock.calls.find(([sql]) => sql.includes("FROM items i"));
    expect(consulta[0]).toContain("i.codigo_barras = ");
    expect(consulta[0]).toContain("ORDER BY es_codigo_exacto DESC");
    expect(consulta[1]).toContain("7501234567890");
  });

  test("GET /pos/catalogo con q prioriza coincidencia exacta de codigo_barras en ORDER BY", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items i") && sql.includes("INNER JOIN categorias")) {
        return {
          rows: [
            {
              id_item: 42,
              nombre: "Pila CR2032",
              id_categoria: 3,
              precio_venta: 45,
              es_servicio: false,
              stock_actual: 12,
              stock_minimo: 3,
              codigo_barras: "7501234567890",
              nombre_categoria: "Pilas",
              clasificacion_categoria: "Accesorios",
              componentes: [],
              compatibilidades: [],
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/pos/catalogo")
      .query({ q: "7501234567890" })
      .set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body.articulos[0].CodigoBarras).toBe("7501234567890");

    const consultaArticulos = mockPool.query.mock.calls.find(([sql]) =>
      sql.includes("i.codigo_barras") && sql.includes("FROM items i")
    );
    expect(consultaArticulos[0]).toContain("ORDER BY (COALESCE(i.codigo_barras, '') =");
  });
});
