const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool, mockClient } = require("pg");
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
  mockPool.connect.mockResolvedValue(mockClient);
  mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 });
  mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

describe("Compatibilidad vehicular - GET/PUT /itemcompatibilidad/:id", () => {
  test("GET devuelve la lista de compatibilidades de un artículo", async () => {
    mockPool.query.mockResolvedValueOnce({
      rows: [
        { id: 1, id_item: 7, marca: "Honda", modelo: "Civic", anio_desde: 2006, anio_hasta: 2011 },
        { id: 2, id_item: 7, marca: "Honda", modelo: "CR-V", anio_desde: 2007, anio_hasta: 2011 },
      ],
      rowCount: 2,
    });

    const res = await request(app).get("/itemcompatibilidad/7").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { Id: 1, IdItem: 7, Marca: "Honda", Modelo: "Civic", AnioDesde: 2006, AnioHasta: 2011 },
      { Id: 2, IdItem: 7, Marca: "Honda", Modelo: "CR-V", AnioDesde: 2007, AnioHasta: 2011 },
    ]);
  });

  test("PUT reemplaza compatibilidades en transacción", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 7 }], rowCount: 1 };
      }
      if (sql.includes("SELECT id, id_item, marca, modelo, anio_desde, anio_hasta")) {
        return {
          rows: [{ id: 10, id_item: 7, marca: "Honda", modelo: "Civic", anio_desde: 2006, anio_hasta: 2011 }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .put("/itemcompatibilidad/7")
      .set(AUTH_HEADER)
      .send({
        compatibilidades: [{ marca: "Honda", modelo: "Civic", anioDesde: 2006, anioHasta: 2011 }],
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    const llamadas = mockClient.query.mock.calls.map(([s]) => s);
    expect(llamadas[0]).toBe("BEGIN");
    expect(llamadas).toContain("DELETE FROM item_compatibilidad WHERE id_item = $1");
    expect(llamadas[llamadas.length - 1]).toBe("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("valida años (1950..actual+2) y desde <= hasta", async () => {
    const anioFuturo = new Date().getFullYear() + 5;

    const rMenor = await request(app)
      .put("/itemcompatibilidad/7")
      .set(AUTH_HEADER)
      .send({ compatibilidades: [{ marca: "Ford", modelo: "F-150", anioDesde: 1940, anioHasta: 1960 }] });
    expect(rMenor.status).toBe(400);
    expect(rMenor.body.error).toMatch(/1950/);

    const rMayor = await request(app)
      .put("/itemcompatibilidad/7")
      .set(AUTH_HEADER)
      .send({ compatibilidades: [{ marca: "Ford", modelo: "F-150", anioDesde: 2020, anioHasta: anioFuturo }] });
    expect(rMayor.status).toBe(400);

    const rInvertido = await request(app)
      .put("/itemcompatibilidad/7")
      .set(AUTH_HEADER)
      .send({ compatibilidades: [{ marca: "Honda", modelo: "Civic", anioDesde: 2015, anioHasta: 2010 }] });
    expect(rInvertido.status).toBe(400);
    expect(rInvertido.body.error).toMatch(/no puede ser mayor/i);

    const rSinMarca = await request(app)
      .put("/itemcompatibilidad/7")
      .set(AUTH_HEADER)
      .send({ compatibilidades: [{ marca: "   ", modelo: "Civic" }] });
    expect(rSinMarca.status).toBe(400);
    expect(rSinMarca.body.error).toMatch(/marca/i);
  });

  test("hace ROLLBACK si el artículo no existe (404)", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item FROM items WHERE id_item = $1")) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/itemcompatibilidad/999")
      .set(AUTH_HEADER)
      .send({ compatibilidades: [{ marca: "Honda" }] });

    expect(res.status).toBe(404);
    expect(mockClient.query.mock.calls.some(([s]) => s === "ROLLBACK")).toBe(true);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });
});

describe("Catálogo de vehículos - GET /vehiculos/marcas y /vehiculos/modelos", () => {
  test("devuelve marcas distintas ordenadas", async () => {
    mockPool.query.mockResolvedValueOnce({
      rows: [{ marca: "Chevrolet" }, { marca: "Honda" }, { marca: "Nissan" }],
      rowCount: 3,
    });

    const res = await request(app).get("/vehiculos/marcas").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(["Chevrolet", "Honda", "Nissan"]);
  });

  test("devuelve modelos filtrados por marca", async () => {
    mockPool.query.mockResolvedValueOnce({
      rows: [{ modelo: "Accord" }, { modelo: "Civic" }],
      rowCount: 2,
    });

    const res = await request(app).get("/vehiculos/modelos").query({ marca: "Honda" }).set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(["Accord", "Civic"]);
    expect(mockPool.query.mock.calls[0][1]).toEqual(["Honda"]);
  });
});

describe("Búsqueda de refacciones con filtro y bonus vehicular", () => {
  const fila = (id, nombre, extra = {}) => ({
    id_item: id,
    nombre,
    descripcion: null,
    id_categoria: 1,
    precio_venta: 250,
    es_servicio: false,
    stock_actual: 4,
    stock_minimo: 1,
    compatibilidad_marca: "Honda",
    codigo_ubicacion: "A1",
    codigo_barras: null,
    id_item_refaccion: null,
    cantidad_refaccion: 1,
    nombre_categoria: "Carcasas",
    clasificacion_categoria: "Automotriz",
    imagen_categoria: null,
    compatibilidades: [{ Id: 1, Marca: "Honda", Modelo: "Civic", AnioDesde: 2006, AnioHasta: 2011 }],
    ...extra,
  });

  test("filtra a compatibles o sin compatibilidad registrada y prioriza compatibles con bonus", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM pg_extension")) return { rows: [] };
      if (sql.includes("FROM items i")) {
        return {
          rows: [
            fila(1, "Carcasa Honda Civic", { es_compatible: true, relevancia: 6.5 }),
            fila(2, "Pila CR1616 Universal", { es_compatible: false, compatibilidades: [], relevancia: 1.5 }),
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/buscarrefacciones")
      .query({ q: "carcasa", marca: "Honda", modelo: "Civic", anio: 2008 })
      .set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ IdItem: 1, CompatibleVehiculo: true });
    expect(res.body[1]).toMatchObject({ IdItem: 2, CompatibleVehiculo: false });

    const consulta = mockPool.query.mock.calls.find(([sql]) => sql.includes("FROM items i"));
    const [sql, params] = consulta;
    expect(sql).toContain("item_compatibilidad ic_v");
    expect(sql).toContain("OR NOT EXISTS (SELECT 1 FROM item_compatibilidad ic_any");
    expect(sql).toContain("ORDER BY es_codigo_exacto DESC, es_compatible DESC, relevancia DESC");
    expect(sql).toContain("ic_v.anio_desde <= ");
    expect(sql).toContain("ic_v.anio_hasta >= ");
    expect(params).toEqual(expect.arrayContaining(["Honda", "Civic", "%Civic%", 2008]));
  });

  test("permite buscar únicamente por vehículo (sin texto q)", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM items i")) {
        return { rows: [fila(1, "Carcasa Honda Civic", { es_compatible: true, relevancia: 4.0 })], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/buscarrefacciones")
      .query({ marca: "Honda", anio: 2008 })
      .set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].CompatibleVehiculo).toBe(true);
  });

  test("rechaza anio inválido con 400", async () => {
    const res = await request(app)
      .get("/buscarrefacciones")
      .query({ q: "carcasa", marca: "Honda", anio: 1899 })
      .set(AUTH_HEADER);
    expect(res.status).toBe(400);
  });
});
