const os = require("os");
const fs = require("fs");
const path = require("path");

// Carpeta temporal para no escribir en backend/uploads durante las pruebas.
const TMP_UPLOADS = fs.mkdtempSync(path.join(os.tmpdir(), "jmg-miniaturas-"));
process.env.UPLOADS_PATH = TMP_UPLOADS;

const request = require("supertest");
const sharp = require("sharp");
const { AUTH_HEADER, USUARIO_EMPLEADO, mockSesion } = require("./helpers/auth");

mockSesion();
const { mockPool } = require("pg");
const app = require("../src/index");

const ITEMS_DIR = path.join(TMP_UPLOADS, "items");
const CATS_DIR = path.join(TMP_UPLOADS, "categorias");

async function crearImagen(ancho, alto, formato = "png") {
  return sharp({ create: { width: ancho, height: alto, channels: 3, background: { r: 200, g: 30, b: 30 } } })
    [formato]()
    .toBuffer();
}

function mockItem(imagenUrl = null) {
  const fila = { id_item: 5, nombre: "Llave", imagen_url: imagenUrl, activo: true, es_servicio: false };
  mockPool.query.mockImplementation(async (text) => {
    const sql = String(text);
    if (sql.includes("FROM items") && sql.includes("WHERE")) return { rows: [fila], rowCount: 1 };
    if (sql.startsWith("UPDATE items")) return { rows: [{ ...fila }], rowCount: 1 };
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

describe("Miniaturas al subir imágenes", () => {
  test("Subir una imagen de item genera la miniatura .thumb.webp de máx. 320 px", async () => {
    mockItem();
    const buf = await crearImagen(800, 600);
    const res = await request(app).put("/putitemimagen/5").set(AUTH_HEADER).attach("imagen", buf, { filename: "a.png", contentType: "image/png" });
    expect(res.status).toBe(200);

    const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE items"));
    const url = update[1].find((v) => typeof v === "string" && v.startsWith("/uploads/items/"));
    const base = path.basename(url, path.extname(url));
    const thumb = path.join(ITEMS_DIR, `${base}.thumb.webp`);
    expect(fs.existsSync(thumb)).toBe(true);
    const meta = await sharp(thumb).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(meta.width, meta.height)).toBe(320);
  });

  test("No agranda imágenes pequeñas y limita la principal a 1400 px", async () => {
    mockItem();
    const pequena = await crearImagen(100, 80);
    const grande = await crearImagen(2800, 1400, "jpeg");

    for (const [buf, nombre, tipo] of [[pequena, "p.png", "image/png"], [grande, "g.jpg", "image/jpeg"]]) {
      mockPool.query.mockClear();
      const res = await request(app).put("/putitemimagen/5").set(AUTH_HEADER).attach("imagen", buf, { filename: nombre, contentType: tipo });
      expect(res.status).toBe(200);
      const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE items"));
      const url = update[1].find((v) => typeof v === "string" && v.startsWith("/uploads/items/"));
      const principal = path.join(ITEMS_DIR, path.basename(url));
      const thumb = path.join(ITEMS_DIR, `${path.basename(url, path.extname(url))}.thumb.webp`);
      const mp = await sharp(principal).metadata();
      const mt = await sharp(thumb).metadata();
      if (nombre === "p.png") {
        expect(mt.width).toBe(100);
        expect(mp.width).toBe(100);
      } else {
        expect(mp.width).toBe(1400);
        expect(mt.width).toBe(320);
      }
    }
  });

  test("Subir imagen de categoría también genera miniatura", async () => {
    mockPool.query.mockImplementation(async (text) => {
      const sql = String(text);
      if (sql.includes("FROM categorias")) return { rows: [{ id_categoria: 3, nombre: "Llaves", imagen_url: null }], rowCount: 1 };
      if (sql.startsWith("UPDATE categorias")) return { rows: [{ id_categoria: 3 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });
    const buf = await crearImagen(640, 640);
    const res = await request(app).put("/putcategoriaimagen/3").set(AUTH_HEADER).attach("imagen", buf, { filename: "c.png", contentType: "image/png" });
    expect(res.status).toBe(200);
    const thumbs = fs.readdirSync(CATS_DIR).filter((f) => f.endsWith(".thumb.webp"));
    expect(thumbs.length).toBe(1);
  });

  test("Reemplazar la imagen borra el archivo anterior y su miniatura", async () => {
    const viejo = "viejo-111.png";
    fs.writeFileSync(path.join(ITEMS_DIR, viejo), await crearImagen(50, 50));
    fs.writeFileSync(path.join(ITEMS_DIR, "viejo-111.thumb.webp"), "x");
    mockItem(`/uploads/items/${viejo}`);

    const buf = await crearImagen(300, 300);
    const res = await request(app).put("/putitemimagen/5").set(AUTH_HEADER).attach("imagen", buf, { filename: "n.png", contentType: "image/png" });
    expect(res.status).toBe(200);
    expect(fs.existsSync(path.join(ITEMS_DIR, viejo))).toBe(false);
    expect(fs.existsSync(path.join(ITEMS_DIR, "viejo-111.thumb.webp"))).toBe(false);
  });

  test("Eliminar la imagen del item borra también la miniatura", async () => {
    fs.writeFileSync(path.join(ITEMS_DIR, "del-222.png"), await crearImagen(50, 50));
    fs.writeFileSync(path.join(ITEMS_DIR, "del-222.thumb.webp"), "x");
    mockItem("/uploads/items/del-222.png");
    const res = await request(app).delete("/deleteitemimagen/5").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(fs.existsSync(path.join(ITEMS_DIR, "del-222.thumb.webp"))).toBe(false);
  });

  test("Guardar imagen de item desde URL genera miniatura y borra la anterior", async () => {
    const vieja = "url-vieja.png";
    fs.writeFileSync(path.join(ITEMS_DIR, vieja), await crearImagen(60, 60));
    fs.writeFileSync(path.join(ITEMS_DIR, "url-vieja.thumb.webp"), "x");
    mockItem(`/uploads/items/${vieja}`);

    const buf = await crearImagen(600, 400);
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response(buf, { status: 200, headers: { "content-type": "image/png" } })
    );

    const res = await request(app).put("/putitemimagenurl/5").set(AUTH_HEADER).send({ url: "https://ejemplo.com/llave.png" });
    expect(res.status).toBe(200);
    expect(fs.existsSync(path.join(ITEMS_DIR, vieja))).toBe(false);
    expect(fs.existsSync(path.join(ITEMS_DIR, "url-vieja.thumb.webp"))).toBe(false);

    const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE items"));
    const nuevaUrl = update[1].find((v) => typeof v === "string" && v.startsWith("/uploads/items/"));
    const nuevaThumb = path.join(ITEMS_DIR, `${path.basename(nuevaUrl, path.extname(nuevaUrl))}.thumb.webp`);
    expect(fs.existsSync(nuevaThumb)).toBe(true);
  });

  test("Reemplazar y eliminar imagen de categoría borra su miniatura anterior", async () => {
    const vieja = "cat-vieja.png";
    fs.writeFileSync(path.join(CATS_DIR, vieja), await crearImagen(80, 80));
    fs.writeFileSync(path.join(CATS_DIR, "cat-vieja.thumb.webp"), "x");
    mockPool.query.mockImplementation(async (text) => {
      const sql = String(text);
      if (sql.includes("FROM categorias")) return { rows: [{ id_categoria: 3, nombre: "Llaves", imagen_url: `/uploads/categorias/${vieja}` }], rowCount: 1 };
      if (sql.startsWith("UPDATE categorias")) return { rows: [{ id_categoria: 3 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });

    const buf = await crearImagen(400, 400);
    const resSubida = await request(app).put("/putcategoriaimagen/3").set(AUTH_HEADER).attach("imagen", buf, { filename: "cat2.png", contentType: "image/png" });
    expect(resSubida.status).toBe(200);
    expect(fs.existsSync(path.join(CATS_DIR, vieja))).toBe(false);
    expect(fs.existsSync(path.join(CATS_DIR, "cat-vieja.thumb.webp"))).toBe(false);

    const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE categorias"));
    const nuevaUrl = update[1].find((v) => typeof v === "string" && v.startsWith("/uploads/categorias/"));
    const nuevaBase = path.basename(nuevaUrl, path.extname(nuevaUrl));
    expect(fs.existsSync(path.join(CATS_DIR, `${nuevaBase}.thumb.webp`))).toBe(true);

    mockPool.query.mockImplementation(async (text) => {
      const sql = String(text);
      if (sql.includes("FROM categorias")) return { rows: [{ id_categoria: 3, nombre: "Llaves", imagen_url: nuevaUrl }], rowCount: 1 };
      if (sql.startsWith("UPDATE categorias")) return { rows: [{ id_categoria: 3 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });
    const resDel = await request(app).delete("/deletecategoriaimagen/3").set(AUTH_HEADER);
    expect(resDel.status).toBe(200);
    expect(fs.existsSync(path.join(CATS_DIR, `${nuevaBase}.thumb.webp`))).toBe(false);
  });
});

describe("Tolerancia cuando sharp no carga", () => {
  test("Registra un warning una sola vez y sigue sin miniatura", async () => {
    const archivo = path.join(ITEMS_DIR, "sin-sharp.png");
    fs.writeFileSync(archivo, await crearImagen(500, 500));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    let modulo;
    jest.isolateModules(() => {
      jest.doMock("sharp", () => {
        throw new Error("binario no disponible");
      });
      modulo = require("../src/services/imagenes/miniaturas");
    });

    const r1 = await modulo.procesarImagen(archivo);
    const r2 = await modulo.procesarImagen(archivo);
    expect(r1).toEqual({ miniatura: false, principalReducida: false });
    expect(r2.miniatura).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(fs.existsSync(path.join(ITEMS_DIR, "sin-sharp.thumb.webp"))).toBe(false);

    const stats = await modulo.regenerarFaltantes([ITEMS_DIR]);
    expect(stats.sharpDisponible).toBe(false);
    jest.dontMock("sharp");
  });

  test("La subida responde 200 aunque la imagen no sea procesable", async () => {
    mockItem();
    jest.spyOn(console, "warn").mockImplementation(() => {});
    const res = await request(app)
      .put("/putitemimagen/5")
      .set(AUTH_HEADER)
      .attach("imagen", Buffer.from([0xff, 0xd8, 0xff]), { filename: "roto.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(200);
    const update = mockPool.query.mock.calls.find(([sql]) => String(sql).startsWith("UPDATE items"));
    const url = update?.[1]?.find((v) => typeof v === "string" && v.startsWith("/uploads/items/"));
    if (url) fs.rmSync(path.join(ITEMS_DIR, path.basename(url)), { force: true });
  });
});

describe("POST /regenerarminiaturas", () => {
  test("Requiere sesión", async () => {
    const res = await request(app).post("/regenerarminiaturas");
    expect(res.status).toBe(401);
  });

  test("Un empleado recibe 403", async () => {
    mockSesion(USUARIO_EMPLEADO);
    const res = await request(app).post("/regenerarminiaturas").set(AUTH_HEADER);
    expect(res.status).toBe(403);
  });

  test("Un administrador genera las faltantes y es idempotente", async () => {
    fs.writeFileSync(path.join(ITEMS_DIR, "legacy-1.png"), await crearImagen(900, 700));
    fs.writeFileSync(path.join(CATS_DIR, "legacy-2.jpg"), await crearImagen(500, 500, "jpeg"));

    const r1 = await request(app).post("/regenerarminiaturas").set(AUTH_HEADER);
    expect(r1.status).toBe(200);
    expect(r1.body.sharpDisponible).toBe(true);
    expect(r1.body.generadas).toBeGreaterThanOrEqual(2);
    expect(fs.existsSync(path.join(ITEMS_DIR, "legacy-1.thumb.webp"))).toBe(true);
    expect(fs.existsSync(path.join(CATS_DIR, "legacy-2.thumb.webp"))).toBe(true);

    const r2 = await request(app).post("/regenerarminiaturas").set(AUTH_HEADER);
    expect(r2.body.generadas).toBe(0);
    expect(r2.body.existentes).toBeGreaterThanOrEqual(2);
  });
});
