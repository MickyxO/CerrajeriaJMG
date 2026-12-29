const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const app = require("../src/index");
const { mockPool } = require("pg");

function sqlDe(sql) {
  return typeof sql === "string" ? sql : sql?.text || "";
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Categorías: símbolos y colores", () => {
  test("GET /getcategorias devuelve Icono y ColorIcono", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("SELECT * FROM categorias")) {
        return {
          rows: [
            {
              id_categoria: 53,
              nombre: "Chapas",
              clasificacion: "Residencial",
              imagen_url: null,
              icono: "chapa",
              color_icono: "naranja",
            },
            {
              id_categoria: 54,
              nombre: "Candados",
              clasificacion: "Residencial",
              imagen_url: null,
              icono: null,
              color_icono: null,
            },
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/getcategorias").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        IdCategoria: 53,
        NombreCategoria: "Chapas",
        Clasificacion: "Residencial",
        ImagenUrl: null,
        Icono: "chapa",
        ColorIcono: "naranja",
      },
      {
        IdCategoria: 54,
        NombreCategoria: "Candados",
        Clasificacion: "Residencial",
        ImagenUrl: null,
        Icono: null,
        ColorIcono: null,
      },
    ]);
  });

  test("POST /postcategoria sin símbolo ni color no menciona esas columnas en el INSERT", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("INSERT INTO categorias")) {
        return { rows: [{ id_categoria: 101 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postcategoria")
      .set(AUTH_HEADER)
      .send({ nombreCategoria: "Llaves Especiales", clasificacion: "Automotriz" });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(101);

    const insertCall = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("INSERT INTO categorias")
    );
    expect(insertCall).toBeDefined();
    expect(sqlDe(insertCall[0])).not.toMatch(/\bicono\b/i);
    expect(sqlDe(insertCall[0])).not.toMatch(/\bcolor_icono\b/i);
    expect(insertCall[1]).toEqual(["Llaves Especiales", "Automotriz"]);
  });

  test("POST /postcategoria sin clasificación conserva el DEFAULT de la base de datos", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("INSERT INTO categorias")) {
        return { rows: [{ id_categoria: 102 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postcategoria")
      .set(AUTH_HEADER)
      .send({ nombreCategoria: "Sin Grupo" });

    expect(res.status).toBe(201);
    const insertCall = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("INSERT INTO categorias")
    );
    expect(insertCall).toBeDefined();
    expect(sqlDe(insertCall[0])).not.toMatch(/\bclasificacion\b/i);
    expect(insertCall[1]).toEqual(["Sin Grupo"]);
  });

  test("POST /postcategoria con símbolo y color los guarda en el INSERT", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("INSERT INTO categorias")) {
        return { rows: [{ id_categoria: 103 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postcategoria")
      .set(AUTH_HEADER)
      .send({
        NombreCategoria: "Controles Honda",
        Clasificacion: "Automotriz",
        Icono: "control",
        ColorIcono: "azul",
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(103);

    const insertCall = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("INSERT INTO categorias")
    );
    expect(insertCall).toBeDefined();
    expect(sqlDe(insertCall[0])).toMatch(/\bicono\b/i);
    expect(sqlDe(insertCall[0])).toMatch(/\bcolor_icono\b/i);
    expect(insertCall[1]).toEqual(["Controles Honda", "Automotriz", "control", "azul"]);
  });

  test("PUT /putcategoria/:id con símbolo y color los guarda", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("UPDATE categorias")) {
        return {
          rows: [
            {
              id_categoria: 53,
              nombre: "Chapas",
              clasificacion: "Residencial",
              imagen_url: null,
              icono: "puerta",
              color_icono: "verde",
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/putcategoria/53")
      .set(AUTH_HEADER)
      .send({
        NombreCategoria: "Chapas",
        icono: "puerta",
        color_icono: "verde",
      });

    expect(res.status).toBe(200);
    expect(res.body.result).toMatchObject({
      IdCategoria: 53,
      Icono: "puerta",
      ColorIcono: "verde",
    });

    const updateCall = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("UPDATE categorias")
    );
    expect(updateCall).toBeDefined();
    expect(sqlDe(updateCall[0])).toMatch(/icono = \$/);
    expect(sqlDe(updateCall[0])).toMatch(/color_icono = \$/);
    expect(updateCall[1]).toEqual(["Chapas", "puerta", "verde", 53]);
  });

  test("PUT /putcategoria/:id con null o texto vacío guarda NULL", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("UPDATE categorias")) {
        return {
          rows: [
            {
              id_categoria: 53,
              nombre: "Chapas",
              clasificacion: "Residencial",
              imagen_url: null,
              icono: null,
              color_icono: null,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const resNull = await request(app)
      .put("/putcategoria/53")
      .set(AUTH_HEADER)
      .send({ Icono: null, ColorIcono: null });

    expect(resNull.status).toBe(200);
    const updateNull = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("UPDATE categorias")
    );
    expect(updateNull).toBeDefined();
    expect(updateNull[1]).toEqual([null, null, 53]);

    jest.clearAllMocks();
    const resVacio = await request(app)
      .put("/putcategoria/53")
      .set(AUTH_HEADER)
      .send({ Icono: "   ", ColorIcono: "" });

    expect(resVacio.status).toBe(200);
    const updateVacio = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("UPDATE categorias")
    );
    expect(updateVacio).toBeDefined();
    expect(updateVacio[1]).toEqual([null, null, 53]);
  });

  test("PUT /putcategoria/:id solo con el nombre no toca símbolo ni color", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      if (sqlDe(sql).includes("UPDATE categorias")) {
        return {
          rows: [
            {
              id_categoria: 53,
              nombre: "Chapas Renombradas",
              clasificacion: "Residencial",
              imagen_url: null,
              icono: "chapa",
              color_icono: "naranja",
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .put("/putcategoria/53")
      .set(AUTH_HEADER)
      .send({ NombreCategoria: "Chapas Renombradas" });

    expect(res.status).toBe(200);
    const updateCall = mockPool.query.mock.calls.find(([sql]) =>
      sqlDe(sql).includes("UPDATE categorias")
    );
    expect(updateCall).toBeDefined();
    expect(sqlDe(updateCall[0])).not.toMatch(/\bicono\b/i);
    expect(sqlDe(updateCall[0])).not.toMatch(/\bcolor_icono\b/i);
    expect(updateCall[1]).toEqual(["Chapas Renombradas", 53]);
  });

  test("Símbolo inválido ('<b>' o 41 letras) responde 400 y no ejecuta INSERT ni UPDATE", async () => {
    const largo41 = "a".repeat(41);

    for (const malo of ["<b>", largo41]) {
      jest.clearAllMocks();

      const resPost = await request(app)
        .post("/postcategoria")
        .set(AUTH_HEADER)
        .send({ NombreCategoria: "Prueba", Clasificacion: "Automotriz", Icono: malo });

      expect(resPost.status).toBe(400);
      expect(resPost.body.error).toBe("El símbolo de la categoría no es válido.");
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("INSERT INTO categorias"))
      ).toBe(false);

      jest.clearAllMocks();

      const resPut = await request(app)
        .put("/putcategoria/53")
        .set(AUTH_HEADER)
        .send({ NombreCategoria: "Prueba", Icono: malo });

      expect(resPut.status).toBe(400);
      expect(resPut.body.error).toBe("El símbolo de la categoría no es válido.");
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE categorias"))
      ).toBe(false);
    }
  });

  test("Color inválido ('azul!' o 21 letras) responde 400 y no ejecuta INSERT ni UPDATE", async () => {
    const largo21 = "c".repeat(21);

    for (const malo of ["azul!", largo21]) {
      jest.clearAllMocks();

      const resPost = await request(app)
        .post("/postcategoria")
        .set(AUTH_HEADER)
        .send({ NombreCategoria: "Prueba", Clasificacion: "Automotriz", ColorIcono: malo });

      expect(resPost.status).toBe(400);
      expect(resPost.body.error).toBe("El color de la categoría no es válido.");
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("INSERT INTO categorias"))
      ).toBe(false);

      jest.clearAllMocks();

      const resPut = await request(app)
        .put("/putcategoria/53")
        .set(AUTH_HEADER)
        .send({ NombreCategoria: "Prueba", ColorIcono: malo });

      expect(resPut.status).toBe(400);
      expect(resPut.body.error).toBe("El color de la categoría no es válido.");
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE categorias"))
      ).toBe(false);
    }
  });

  test("GET /pos/catalogo devuelve Icono y ColorIcono en cada categoría", async () => {
    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM categorias c") && text.includes("GROUP BY")) {
        return {
          rows: [
            {
              id_categoria: 53,
              nombre: "Chapas",
              imagen_url: null,
              clasificacion: "Residencial",
              icono: "puerta",
              color_icono: "naranja",
              total_items: "12",
              total_servicios: "0",
            },
            {
              id_categoria: 54,
              nombre: "Candados",
              imagen_url: null,
              clasificacion: "Residencial",
              icono: null,
              color_icono: null,
              total_items: "5",
              total_servicios: "0",
            },
          ],
          rowCount: 2,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/pos/catalogo").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    const catQuery = mockPool.query.mock.calls.find(
      ([sql]) => sqlDe(sql).includes("FROM categorias c") && sqlDe(sql).includes("GROUP BY")
    );
    expect(catQuery).toBeDefined();
    expect(sqlDe(catQuery[0])).toMatch(/c\.icono/);
    expect(sqlDe(catQuery[0])).toMatch(/c\.color_icono/);

    expect(res.body.categorias).toEqual([
      expect.objectContaining({
        IdCategoria: 53,
        NombreCategoria: "Chapas",
        Icono: "puerta",
        ColorIcono: "naranja",
      }),
      expect.objectContaining({
        IdCategoria: 54,
        NombreCategoria: "Candados",
        Icono: null,
        ColorIcono: null,
      }),
    ]);
  });
});
