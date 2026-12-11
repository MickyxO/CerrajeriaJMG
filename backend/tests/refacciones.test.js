const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool } = require("pg");
const refaccionesRoutes = require("../src/routes/refacciones/refacciones.routes");
const RefaccionesService = require("../src/services/refacciones/refacciones.service");
const {
  normalizarTextoBusqueda,
  SENTENCIAS_ESQUEMA_BUSQUEDA,
} = require("../src/utils/busquedaRefacciones");

const app = express();
app.use(express.json());
app.use("/", refaccionesRoutes);

const fila = (id, nombre, extra = {}) => ({
  id_item: id,
  nombre,
  descripcion: null,
  id_categoria: 1,
  precio_venta: 100,
  es_servicio: false,
  stock_actual: 3,
  stock_minimo: 1,
  compatibilidad_marca: "Honda",
  codigo_ubicacion: "A1",
  id_item_refaccion: null,
  cantidad_refaccion: 1,
  nombre_categoria: "Llaves",
  clasificacion_categoria: "Automotriz",
  imagen_categoria: "/uploads/categorias/llaves.png",
  ...extra,
});

// Simula la BD: `extensiones` son los nombres que devuelve la detección; `respuestas` mapean un fragmento de SQL a filas.
function simularBD({ extensiones = [], respuestas = {} } = {}) {
  mockPool.query.mockImplementation((sql) => {
    if (sql.includes("FROM pg_extension")) {
      return Promise.resolve({ rows: extensiones.map((nombre) => ({ nombre })) });
    }
    for (const [fragmento, rows] of Object.entries(respuestas)) {
      if (sql.includes(fragmento)) return Promise.resolve({ rows });
    }
    return Promise.resolve({ rows: [] });
  });
}

const consultasDeBusqueda = () =>
  mockPool.query.mock.calls.filter(([sql]) => !sql.includes("FROM pg_extension"));

beforeEach(() => {
  jest.clearAllMocks();
  RefaccionesService._reiniciarCache();
});

describe("normalizarTextoBusqueda y esquema", () => {
  test("quita acentos, ñ, signos y pasa a minúsculas", () => {
    expect(normalizarTextoBusqueda("  Carcasa-ÁÉÍ  Llave, Nº5 Año ")).toBe("carcasa aei llave n 5 ano");
    expect(normalizarTextoBusqueda(null)).toBe("");
  });

  test("las sentencias de esquema crean pg_trgm, unaccent, f_unaccent e índice GIN válido", () => {
    const todas = SENTENCIAS_ESQUEMA_BUSQUEDA.join("\n");
    expect(todas).toContain("CREATE EXTENSION IF NOT EXISTS pg_trgm");
    expect(todas).toContain("CREATE EXTENSION IF NOT EXISTS unaccent");
    expect(todas).toContain("CREATE OR REPLACE FUNCTION f_unaccent(text)");
    expect(todas).toContain("CREATE INDEX IF NOT EXISTS ix_items_busqueda_trgm ON items USING GIN");
    // En CREATE INDEX de PostgreSQL no se debe calificar columnas con `items.`
    expect(todas).not.toContain("items.nombre");
  });
});

describe("Búsqueda de refacciones - estrategia de respaldo (sin extensiones)", () => {
  test("usa OR de palabras con translate de acentos y nunca exige todas las palabras", async () => {
    simularBD({ extensiones: [], respuestas: { "FROM items i": [fila(7, "Carcasa Honda", { relevancia: 2.5 })] } });

    const res = await request(app).get("/buscarrefacciones").query({ q: "Cárcasa HONDA civic" }).set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      IdItem: 7,
      Nombre: "Carcasa Honda",
      ImagenCategoria: "/uploads/categorias/llaves.png",
      Frecuente: false,
    });

    const [sql, params] = consultasDeBusqueda()[0];
    expect(sql).toContain("translate(");
    expect(sql).not.toContain("similarity(");
    expect(sql).not.toContain("f_unaccent");
    expect(sql).toContain("es_servicio = FALSE");
    expect(sql).toContain("activo = TRUE");
    // Condición de cobertura: coincide por cualquier palabra (OR), no AND entre palabras.
    expect(sql).toMatch(/\) > 0 OR position\(/);
    expect(params).toEqual(expect.arrayContaining(["carcasa", "honda", "civic"]));
  });

  test("limit por defecto 30 y máximo 100", async () => {
    simularBD();
    await request(app).get("/buscarrefacciones").query({ q: "chapa" }).set(AUTH_HEADER);
    let params = consultasDeBusqueda()[0][1];
    expect(params[params.length - 1]).toBe(30);

    mockPool.query.mockClear();
    await request(app).get("/buscarrefacciones").query({ q: "chapa", limit: 5000 }).set(AUTH_HEADER);
    params = consultasDeBusqueda()[0][1];
    expect(params[params.length - 1]).toBe(100);
  });

  test("q vacío sin servicio devuelve lista vacía sin consultar artículos", async () => {
    simularBD();
    const res = await request(app).get("/buscarrefacciones").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(consultasDeBusqueda()).toHaveLength(0);
  });

  test("q con solo símbolos devuelve lista vacía aun con idServicio", async () => {
    simularBD();
    const res = await request(app).get("/buscarrefacciones").query({ q: "---!!!", idServicio: 55 }).set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(consultasDeBusqueda()).toHaveLength(0);
  });
});

describe("Búsqueda de refacciones - estrategia trigram", () => {
  test("con pg_trgm, unaccent y f_unaccent el SQL usa similarity y word_similarity", async () => {
    simularBD({
      extensiones: ["pg_trgm", "unaccent", "f_unaccent"],
      respuestas: { "FROM items i": [fila(9, "Carcasa Nissan", { relevancia: 3.1 })] },
    });

    const res = await request(app).get("/buscarrefacciones").query({ q: "carcaza" }).set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body[0].IdItem).toBe(9);
    const [sql, params] = consultasDeBusqueda()[0];
    expect(sql).toContain("f_unaccent(lower(");
    expect(sql).toContain("similarity(");
    expect(sql).toContain("word_similarity(");
    expect(sql).not.toContain("translate(");
    expect(params).toContain("carcaza");
  });

  test("detecta las extensiones una sola vez (cache)", async () => {
    simularBD({ extensiones: ["pg_trgm", "unaccent", "f_unaccent"] });
    await request(app).get("/buscarrefacciones").query({ q: "uno" }).set(AUTH_HEADER);
    await request(app).get("/buscarrefacciones").query({ q: "dos" }).set(AUTH_HEADER);
    const detecciones = mockPool.query.mock.calls.filter(([sql]) => sql.includes("FROM pg_extension"));
    expect(detecciones).toHaveLength(1);
  });

  test("si la consulta trigram falla, degrada a la búsqueda simple", async () => {
    mockPool.query.mockImplementation((sql) => {
      if (sql.includes("FROM pg_extension")) {
        return Promise.resolve({ rows: ["pg_trgm", "unaccent", "f_unaccent"].map((nombre) => ({ nombre })) });
      }
      if (sql.includes("similarity(")) return Promise.reject(new Error("function f_unaccent does not exist"));
      return Promise.resolve({ rows: [fila(3, "Chapa")] });
    });

    const res = await request(app).get("/buscarrefacciones").query({ q: "chapa" }).set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body[0].IdItem).toBe(3);
  });

  test("con idServicio y q incluye el bonus de frecuentes en ventas vigentes", async () => {
    simularBD({
      extensiones: ["pg_trgm", "unaccent", "f_unaccent"],
      respuestas: { "FROM items i": [fila(4, "Forja", { es_frecuente: true, veces_juntos: "6", relevancia: 4 })] },
    });
    const res = await request(app).get("/buscarrefacciones").query({ q: "forja", idServicio: 12 }).set(AUTH_HEADER);
    expect(res.body[0]).toMatchObject({ Frecuente: true, VecesJuntos: 6 });
    const [sql, params] = consultasDeBusqueda()[0];
    expect(sql).toContain("detalle_ventas");
    expect(sql).toContain("v.estado = 'COMPLETADA'");
    expect(params).toContain(12);
  });
});

describe("Refacciones frecuentes por servicio", () => {
  test("devuelve primero la vinculada, luego la co-ocurrencia sin duplicados", async () => {
    simularBD({
      respuestas: {
        "INNER JOIN items i ON i.id_item = s.id_item_refaccion": [fila(10, "Chip 4D", { es_vinculada: true, es_frecuente: false })],
        "COUNT(DISTINCT v.id_venta)": [
          fila(10, "Chip 4D", { veces_juntos: "9", es_frecuente: true }),
          fila(11, "Forja Honda", { veces_juntos: "5", es_frecuente: true }),
          fila(12, "Pila", { veces_juntos: "2", es_frecuente: true }),
        ],
      },
    });

    const res = await request(app).get("/refaccionesfrecuentes/55").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body.map((r) => r.IdItem)).toEqual([10, 11, 12]);
    expect(res.body[0]).toMatchObject({ Vinculada: true, Frecuente: false });
    expect(res.body[1]).toMatchObject({ Frecuente: true, VecesJuntos: 5, Vinculada: false });
    expect(res.body[2]).toMatchObject({ Frecuente: true, VecesJuntos: 2, Vinculada: false });

    const co = mockPool.query.mock.calls.find(([sql]) => sql.includes("COUNT(DISTINCT v.id_venta)"));
    expect(co[0]).toContain("v.estado = 'COMPLETADA'");
    expect(co[0]).toContain("anulada_con_devolucion = TRUE");
    expect(co[0]).toContain("365 days");
    expect(co[0]).toContain("es_servicio = FALSE");
    expect(co[1]).toEqual([55, 10, 29]);
  });

  test("sin vinculada solo regresa la co-ocurrencia", async () => {
    simularBD({ respuestas: { "COUNT(DISTINCT v.id_venta)": [fila(11, "Forja", { veces_juntos: 3, es_frecuente: true })] } });
    const res = await request(app).get("/refaccionesfrecuentes/55").query({ limit: 5 }).set(AUTH_HEADER);
    expect(res.body.map((r) => r.IdItem)).toEqual([11]);
    expect(res.body[0]).toMatchObject({ Frecuente: true, VecesJuntos: 3, Vinculada: false });
    const co = mockPool.query.mock.calls.find(([sql]) => sql.includes("COUNT(DISTINCT v.id_venta)"));
    expect(co[1]).toEqual([55, null, 5]);
  });

  test("q vacío con idServicio devuelve las frecuentes", async () => {
    simularBD({ respuestas: { "COUNT(DISTINCT v.id_venta)": [fila(11, "Forja", { veces_juntos: 3, es_frecuente: true })] } });
    const res = await request(app).get("/buscarrefacciones").query({ idServicio: 55 }).set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ IdItem: 11, Frecuente: true, VecesJuntos: 3 });
  });
});

describe("Validación y autenticación", () => {
  test("idServicio inválido responde 400", async () => {
    simularBD();
    for (const ruta of ["/refaccionesfrecuentes/abc", "/refaccionesfrecuentes/0", "/refaccionesfrecuentes/-3"]) {
      const res = await request(app).get(ruta).set(AUTH_HEADER);
      expect(res.status).toBe(400);
    }
    const res = await request(app).get("/buscarrefacciones").query({ q: "x", idServicio: "uno" }).set(AUTH_HEADER);
    expect(res.status).toBe(400);
  });

  test("limit inválido responde 400", async () => {
    simularBD();
    const res = await request(app).get("/buscarrefacciones").query({ q: "x", limit: "abc" }).set(AUTH_HEADER);
    expect(res.status).toBe(400);
    const res2 = await request(app).get("/refaccionesfrecuentes/5").query({ limit: 0 }).set(AUTH_HEADER);
    expect(res2.status).toBe(400);
  });

  test("sin token responde 401", async () => {
    const res = await request(app).get("/buscarrefacciones").query({ q: "x" });
    expect(res.status).toBe(401);
  });
});
