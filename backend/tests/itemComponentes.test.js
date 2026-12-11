const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool, mockClient } = require("pg");
const itemsRoutes = require("../src/routes/items/items.routes");
const refaccionesRoutes = require("../src/routes/refacciones/refacciones.routes");
const RefaccionesService = require("../src/services/refacciones/refacciones.service");
const { SENTENCIAS_ESQUEMA_CATALOGO } = require("../src/utils/esquemaCatalogo");
const pool = require("../src/config/db");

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

describe("Esquema y migraciones idempotentes (item_componentes, item_compatibilidad, codigo_barras)", () => {
  test("SENTENCIAS_ESQUEMA_CATALOGO contiene DDL y migraciones idempotentes esperadas", () => {
    const todas = SENTENCIAS_ESQUEMA_CATALOGO.join("\n");
    expect(todas).toContain("CREATE TABLE IF NOT EXISTS item_componentes");
    expect(todas).toContain("UNIQUE (id_item_padre, id_item_hijo)");
    expect(todas).toContain("ON DELETE CASCADE");
    expect(todas).toContain("INSERT INTO item_componentes");
    expect(todas).toContain("i.id_item_refaccion");
    expect(todas).toContain("ON CONFLICT (id_item_padre, id_item_hijo) DO NOTHING");
    expect(todas).toContain("CREATE TABLE IF NOT EXISTS item_compatibilidad");
    expect(todas).toContain("ix_item_compatibilidad_item");
    expect(todas).toContain("ix_item_compatibilidad_marca");
    expect(todas).toContain("lower(marca)");
    expect(todas).toContain("string_to_array(i.compatibilidad_marca, ',')");
    expect(todas).toContain("ALTER TABLE items ADD COLUMN IF NOT EXISTS codigo_barras TEXT");
    expect(todas).toContain("CREATE UNIQUE INDEX IF NOT EXISTS ux_items_codigo_barras");
    expect(todas).toContain("WHERE codigo_barras IS NOT NULL AND codigo_barras <> ''");
  });

  test("ensureDatabaseSchema ejecuta las sentencias una por una en el cliente", async () => {
    const clientePrueba = { query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }) };
    await pool.ensureDatabaseSchema(clientePrueba);

    const llamadas = clientePrueba.query.mock.calls.map(([sql]) => sql);
    for (const sentencia of SENTENCIAS_ESQUEMA_CATALOGO) {
      expect(llamadas).toContain(sentencia);
    }
  });
});

describe("Kits de refacciones - GET /itemcomponentes/:id", () => {
  test("devuelve los componentes ordenados de un servicio", async () => {
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_item_componente: 1,
          id_item_padre: 50,
          id_item_hijo: 10,
          cantidad: 1,
          orden: 0,
          nombre: "Carcasa Honda",
          stock_actual: 8,
          codigo_ubicacion: "A1",
          precio_venta: 180,
          es_servicio: false,
          compatibilidad_marca: "Honda",
          imagen_url: null,
        },
        {
          id_item_componente: 2,
          id_item_padre: 50,
          id_item_hijo: 11,
          cantidad: 2,
          orden: 1,
          nombre: "Pila CR2032",
          stock_actual: 15,
          codigo_ubicacion: "B2",
          precio_venta: 35,
          es_servicio: false,
          compatibilidad_marca: null,
          imagen_url: null,
        },
      ],
      rowCount: 2,
    });

    const res = await request(app).get("/itemcomponentes/50").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ IdItem: 10, IdItemHijo: 10, Nombre: "Carcasa Honda", Cantidad: 1, Orden: 0 });
    expect(res.body[1]).toMatchObject({ IdItem: 11, IdItemHijo: 11, Nombre: "Pila CR2032", Cantidad: 2, Orden: 1 });
  });

  test("rechaza ID inválido con 400 y sin token con 401", async () => {
    const r400 = await request(app).get("/itemcomponentes/abc").set(AUTH_HEADER);
    expect(r400.status).toBe(400);
    const r401 = await request(app).get("/itemcomponentes/50");
    expect(r401.status).toBe(401);
  });
});

describe("Kits de refacciones - PUT /itemcomponentes/:id", () => {
  test("reemplaza lista en transacción y sincroniza el primer componente con items.id_item_refaccion", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item, es_servicio FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 50, es_servicio: true }], rowCount: 1 };
      }
      if (sql.includes("SELECT id_item, nombre, es_servicio FROM items WHERE id_item = ANY")) {
        return {
          rows: [
            { id_item: 10, nombre: "Carcasa Honda", es_servicio: false },
            { id_item: 11, nombre: "Chip ID46", es_servicio: false },
          ],
          rowCount: 2,
        };
      }
      if (sql.includes("FROM item_componentes ic")) {
        return {
          rows: [
            { id_item_componente: 1, id_item_padre: 50, id_item_hijo: 10, cantidad: 1, orden: 0, nombre: "Carcasa Honda", stock_actual: 5, codigo_ubicacion: "A1", precio_venta: 100, es_servicio: false },
            { id_item_componente: 2, id_item_padre: 50, id_item_hijo: 11, cantidad: 2, orden: 1, nombre: "Chip ID46", stock_actual: 9, codigo_ubicacion: "C3", precio_venta: 200, es_servicio: false },
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({
        componentes: [
          { idItemHijo: 10, cantidad: 1, orden: 0 },
          { idItemHijo: 11, cantidad: 2, orden: 1 },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);

    const llamadasSql = mockClient.query.mock.calls.map(([sql]) => sql);
    expect(llamadasSql[0]).toBe("BEGIN");
    expect(llamadasSql).toContain("DELETE FROM item_componentes WHERE id_item_padre = $1");
    expect(llamadasSql[llamadasSql.length - 1]).toBe("COMMIT");

    const syncCall = mockClient.query.mock.calls.find(([sql]) =>
      sql.includes("UPDATE items SET id_item_refaccion = $1, cantidad_refaccion = $2")
    );
    expect(syncCall).toBeDefined();
    expect(syncCall[1]).toEqual([10, 1, 50]);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("lista vacía limpia componentes y pone id_item_refaccion = NULL", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item, es_servicio FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 50, es_servicio: true }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [] });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    const syncCall = mockClient.query.mock.calls.find(([sql]) =>
      sql.includes("UPDATE items SET id_item_refaccion = NULL")
    );
    expect(syncCall).toBeDefined();
    expect(syncCall[1]).toEqual([50]);
  });

  test("valida que el hijo no sea el mismo padre ni tenga cantidad <= 0 ni repetidos", async () => {
    const rSelf = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 50, cantidad: 1 }] });
    expect(rSelf.status).toBe(400);
    expect(rSelf.body.error).toMatch(/sí mismo/i);

    const rCant = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 10, cantidad: 0 }] });
    expect(rCant.status).toBe(400);
    expect(rCant.body.error).toMatch(/mayor a 0/i);

    const rDup = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 10, cantidad: 1 }, { idItemHijo: 10, cantidad: 2 }] });
    expect(rDup.status).toBe(400);
    expect(rDup.body.error).toMatch(/repetir/i);
  });

  test("rechaza hijo inexistente o que sea servicio haciendo ROLLBACK", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item, es_servicio FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 50, es_servicio: true }], rowCount: 1 };
      }
      if (sql.includes("SELECT id_item, nombre, es_servicio FROM items WHERE id_item = ANY")) {
        return { rows: [{ id_item: 12, nombre: "Apertura", es_servicio: true }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const rServicio = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 12, cantidad: 1 }] });
    expect(rServicio.status).toBe(400);
    expect(rServicio.body.error).toMatch(/es un servicio/i);
    expect(mockClient.query.mock.calls.some(([s]) => s === "ROLLBACK")).toBe(true);
    expect(mockClient.release).toHaveBeenCalledTimes(1);

    jest.clearAllMocks();
    mockPool.connect.mockResolvedValue(mockClient);
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item, es_servicio FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 50, es_servicio: true }], rowCount: 1 };
      }
      if (sql.includes("SELECT id_item, nombre, es_servicio FROM items WHERE id_item = ANY")) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    });

    const rInexistente = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 999, cantidad: 1 }] });
    expect(rInexistente.status).toBe(400);
    expect(rInexistente.body.error).toMatch(/no existe/i);
    expect(mockClient.query.mock.calls.some(([s]) => s === "ROLLBACK")).toBe(true);
  });

  test("hace ROLLBACK y libera el cliente cuando falla un INSERT dentro de la transacción", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      if (sql.includes("SELECT id_item, es_servicio FROM items WHERE id_item = $1")) {
        return { rows: [{ id_item: 50, es_servicio: true }], rowCount: 1 };
      }
      if (sql.includes("SELECT id_item, nombre, es_servicio FROM items WHERE id_item = ANY")) {
        return { rows: [{ id_item: 10, nombre: "Carcasa", es_servicio: false }], rowCount: 1 };
      }
      if (sql.includes("INSERT INTO item_componentes")) {
        throw new Error("fallo simulado de escritura");
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .put("/itemcomponentes/50")
      .set(AUTH_HEADER)
      .send({ componentes: [{ idItemHijo: 10, cantidad: 1 }] });

    expect(res.status).toBe(500);
    expect(mockClient.query.mock.calls.some(([s]) => s === "BEGIN")).toBe(true);
    expect(mockClient.query.mock.calls.some(([s]) => s === "ROLLBACK")).toBe(true);
    expect(mockClient.query.mock.calls.some(([s]) => s === "COMMIT")).toBe(false);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });
});

describe("Refacciones frecuentes con kit primero (/refaccionesfrecuentes/:idServicio)", () => {
  const fila = (id, nombre, extra = {}) => ({
    id_item: id,
    nombre,
    descripcion: null,
    id_categoria: 1,
    precio_venta: 100,
    es_servicio: false,
    stock_actual: 4,
    stock_minimo: 1,
    compatibilidad_marca: "Honda",
    codigo_ubicacion: "A1",
    id_item_refaccion: null,
    cantidad_refaccion: 1,
    nombre_categoria: "Llaves",
    clasificacion_categoria: "Automotriz",
    imagen_categoria: null,
    compatibilidades: [],
    ...extra,
  });

  test("pone primero todos los componentes del kit y luego las frecuentes de ventas sin duplicados", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sql.includes("FROM item_componentes ic")) {
        return {
          rows: [
            fila(20, "Carcasa Honda 3 BTN", { es_vinculada: true, es_componente_kit: true, cantidad_kit: 1 }),
            fila(21, "Chip ID46", { es_vinculada: true, es_componente_kit: true, cantidad_kit: 1 }),
          ],
          rowCount: 2,
        };
      }
      if (sql.includes("COUNT(DISTINCT v.id_venta)")) {
        return {
          rows: [
            fila(21, "Chip ID46", { veces_juntos: "8", es_frecuente: true }),
            fila(22, "Pila CR1616", { veces_juntos: "4", es_frecuente: true }),
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/refaccionesfrecuentes/50").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body.map((r) => r.IdItem)).toEqual([20, 21, 22]);
    expect(res.body[0]).toMatchObject({ EsKit: true, Vinculada: true, CantidadKit: 1 });
    expect(res.body[1]).toMatchObject({ EsKit: true, Vinculada: true, CantidadKit: 1 });
    expect(res.body[2]).toMatchObject({ EsKit: false, Frecuente: true, VecesJuntos: 4 });

    const coCall = mockPool.query.mock.calls.find(([sql]) => sql.includes("COUNT(DISTINCT v.id_venta)"));
    expect(coCall[1]).toEqual([50, [20, 21], 28]);
  });
});
