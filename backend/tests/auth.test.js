const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../src/index");
const { mockPool, mockClient } = require("pg");
const SesionService = require("../src/services/auth/sesion.service");
const { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO } = require("./helpers/auth");

function sqlDe(sql) {
  return typeof sql === "string" ? sql : sql?.text || "";
}

describe("Autenticación por sesión", () => {
  let validarSpy;

  afterEach(() => {
    if (validarSpy) validarSpy.mockRestore();
    validarSpy = null;
  });

  it("Rechaza con 401 JSON una ruta protegida sin token", async () => {
    const res = await request(app).get("/getventas");
    expect(res.status).toBe(401);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body.code).toBe("NO_SESSION");
  });

  it("Rechaza con 401 un token vencido o inexistente", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(null);
    const res = await request(app).get("/getventas").set(AUTH_HEADER);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("SESSION_EXPIRED");
  });

  it("/health sigue siendo público", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
  });

  it("Un empleado no puede borrar ventas (403)", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);
    const res = await request(app).delete("/deleteventa/5").set(AUTH_HEADER);
    expect(res.status).toBe(403);
    expect(mockPool.query).not.toHaveBeenCalledWith(expect.stringContaining("DELETE FROM ventas"), expect.anything());
  });

  it("Un administrador sí llega al controlador de borrado de ventas", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);
    mockPool.query.mockImplementation(async (sql) =>
      sqlDe(sql).includes("DELETE FROM ventas") ? { rows: [{ id_venta: 5 }], rowCount: 1 } : { rows: [], rowCount: 0 }
    );
    const res = await request(app).delete("/deleteventa/5").set(AUTH_HEADER);
    expect(res.status).not.toBe(403);
    expect(mockPool.query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM ventas"), [ "5" ]);
  });

  it("La venta queda a nombre del usuario de la sesión, no del idUsuario del body", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("INSERT INTO ventas")) return { rows: [{ id_venta: 77, estado: "COMPLETADA" }], rowCount: 1 };
      if (text.includes("SELECT nombre, es_servicio FROM items")) return { rows: [{ nombre: "Duplicado", es_servicio: true }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/postventa")
      .set(AUTH_HEADER)
      .send({
        datosVenta: { idUsuario: 99, total: 100, metodoPago: "Tarjeta" },
        carrito: [{ id: 10, cantidad: 1, precio: 100 }],
      });

    expect(res.status).toBe(201);
    const insertVenta = mockClient.query.mock.calls.find(([sql]) => sqlDe(sql).includes("INSERT INTO ventas"));
    expect(insertVenta[1][0]).toBe(USUARIO_EMPLEADO.id_usuario);
  });

  it("Un empleado no puede editar a otro usuario ni cambiar su propio rol", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);

    const otro = await request(app).put("/putusuario/1").set(AUTH_HEADER).send({ NombreCompleto: "X" });
    expect(otro.status).toBe(403);

    const rol = await request(app).put("/putusuario/2").set(AUTH_HEADER).send({ Rol: "admin" });
    expect(rol.status).toBe(403);
  });
});

describe("POST /login", () => {
  const pinHash = bcrypt.hashSync("clave-1", 4);

  beforeEach(() => {
    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM usuarios WHERE activo = TRUE AND username")) {
        return {
          rows: [{ id_usuario: 3, nombre_completo: "Cajero", username: "cajero", rol: "empleado", activo: true, pin_acceso: pinHash }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
  });

  it("Con credenciales correctas devuelve el usuario y un token, y guarda solo su hash", async () => {
    const res = await request(app).post("/login").send({ username: "cajero", pin: "clave-1" });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.token.length).toBeGreaterThan(30);
    expect(res.body.usuario.IdUsuario).toBe(3);

    const insert = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("INSERT INTO sesiones"));
    expect(insert).toBeDefined();
    expect(insert[1][0]).not.toBe(res.body.token);
    expect(insert[1][1]).toBe(3);
  });

  it("Bloquea temporalmente tras 5 intentos fallidos (429)", async () => {
    for (let i = 0; i < 5; i++) {
      const fallo = await request(app).post("/login").send({ username: "bloqueado", pin: "incorrecta" });
      expect(fallo.status).toBe(401);
    }
    const res = await request(app).post("/login").send({ username: "bloqueado", pin: "clave-1" });
    expect(res.status).toBe(429);
  });
});
