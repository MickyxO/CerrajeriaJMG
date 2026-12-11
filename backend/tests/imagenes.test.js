const os = require("os");
const fs = require("fs");
const path = require("path");

// Carpeta temporal para no escribir en backend/uploads durante las pruebas.
const TMP_UPLOADS = fs.mkdtempSync(path.join(os.tmpdir(), "jmg-uploads-"));
process.env.UPLOADS_PATH = TMP_UPLOADS;

const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockPool } = require("pg");
const app = require("../src/index");

const ITEM_ROW = { id_item: 5, nombre: "Llave Prueba", imagen_url: null, activo: true, es_servicio: false };

function mockItemExistente() {
  mockPool.query.mockImplementation(async (text) => {
    const sql = String(text);
    if (sql.includes("FROM items") && sql.includes("WHERE")) return { rows: [ITEM_ROW], rowCount: 1 };
    if (sql.startsWith("UPDATE items")) return { rows: [{ ...ITEM_ROW, imagen_url: "/uploads/items/x.jpg" }], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  });
}

afterEach(() => {
  jest.restoreAllMocks();
  mockSesion();
  mockPool.query.mockReset();
  mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
});

afterAll(() => {
  fs.rmSync(TMP_UPLOADS, { recursive: true, force: true });
});

describe("Errores siempre en JSON (B5)", () => {
  test("Subir un formato no permitido responde 400 en JSON, no HTML", async () => {
    mockItemExistente();
    const res = await request(app)
      .put("/putitemimagen/5")
      .set(AUTH_HEADER)
      .attach("imagen", Buffer.from("GIF89a"), { filename: "foto.gif", contentType: "image/gif" });

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body.error).toMatch(/JPG, PNG o WEBP/);
  });

  test("image/pjpeg se acepta como JPG", async () => {
    mockItemExistente();
    const res = await request(app)
      .put("/putitemimagen/5")
      .set(AUTH_HEADER)
      .attach("imagen", Buffer.from([0xff, 0xd8, 0xff]), { filename: "foto.jpg", contentType: "image/pjpeg" });

    expect(res.status).toBe(200);
  });

  test("Una ruta inexistente responde 404 en JSON", async () => {
    const res = await request(app).put("/rutaquenoexiste/1").set(AUTH_HEADER).send({});
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/json/);
  });

  test("JSON mal formado responde 400 en JSON", async () => {
    const res = await request(app)
      .post("/login")
      .set("Content-Type", "application/json")
      .send("{malformado");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/JSON/);
  });
});

describe("Imagen desde URL (B5)", () => {
  test("Rechaza una URL que no es http(s)", async () => {
    mockItemExistente();
    const res = await request(app).put("/putitemimagenurl/5").set(AUTH_HEADER).send({ url: "file:///C:/foto.jpg" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/http/);
  });

  test("Rechaza una URL que no es imagen (p. ej. una página HTML)", async () => {
    mockItemExistente();
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } })
    );
    const res = await request(app).put("/putitemimagenurl/5").set(AUTH_HEADER).send({ url: "https://ejemplo.com/pagina" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no apunta a una imagen/);
  });

  test("Descarga la imagen, la guarda localmente y actualiza el item", async () => {
    mockItemExistente();
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), { status: 200, headers: { "content-type": "image/jpeg" } })
    );
    const res = await request(app).put("/putitemimagenurl/5").set(AUTH_HEADER).send({ url: "https://ejemplo.com/llave.jpg" });

    expect(res.status).toBe(200);
    const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE items"));
    expect(update).toBeDefined();
    const urlGuardada = update[1].find((v) => typeof v === "string" && v.startsWith("/uploads/items/"));
    expect(urlGuardada).toMatch(/\.jpg$/);
    const archivo = path.join(TMP_UPLOADS, "items", path.basename(urlGuardada));
    expect(fs.existsSync(archivo)).toBe(true);
  });

  test("Item inexistente responde 404", async () => {
    const res = await request(app).put("/putitemimagenurl/999").set(AUTH_HEADER).send({ url: "https://ejemplo.com/x.jpg" });
    expect(res.status).toBe(404);
  });
});
