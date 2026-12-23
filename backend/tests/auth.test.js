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
    mockPool.query.mockImplementation(async (sql) =>
      sqlDe(sql).includes("ABIERTA")
        ? { rows: [{ id_caja: 1, estado: "ABIERTA", monto_inicial: 0, monto_actual: 0 }], rowCount: 1 }
        : { rows: [], rowCount: 0 }
    );
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("INSERT INTO ventas")) return { rows: [{ id_venta: 77, estado: "COMPLETADA" }], rowCount: 1 };
      if (text.includes("SELECT nombre, es_servicio, costo_referencia FROM items")) return { rows: [{ nombre: "Duplicado", es_servicio: true, costo_referencia: null }], rowCount: 1 };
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

  it("Un empleado no puede crear ni desactivar usuarios (403)", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);

    const crear = await request(app)
      .post("/postusuario")
      .set(AUTH_HEADER)
      .send({ NombreCompleto: "Nuevo", Username: "nuevo", PinAcceso: "clave1.", Rol: "empleado" });
    expect(crear.status).toBe(403);

    const desactivarOtro = await request(app).delete("/deleteusuario/1").set(AUTH_HEADER);
    expect(desactivarOtro.status).toBe(403);

    const desactivarPropio = await request(app).put("/putusuario/2").set(AUTH_HEADER).send({ Activo: false });
    expect(desactivarPropio.status).toBe(403);
  });

  it("Un administrador no puede desactivarse ni quitarse el rol de administrador (400)", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

    const desactivar = await request(app)
      .put("/putusuario/1")
      .set(AUTH_HEADER)
      .send({ Activo: false });
    expect(desactivar.status).toBe(400);
    expect(desactivar.body.error).toMatch(/desactivar/i);

    const quitarRol = await request(app)
      .put("/putusuario/1")
      .set(AUTH_HEADER)
      .send({ Rol: "empleado" });
    expect(quitarRol.status).toBe(400);
    expect(quitarRol.body.error).toMatch(/rol/i);

    const borrarPropio = await request(app).delete("/deleteusuario/1").set(AUTH_HEADER);
    expect(borrarPropio.status).toBe(400);
  });

  it("No se puede dejar cero administradores activos al actualizar o desactivar (400 con bloqueo FOR UPDATE)", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

    const consultas = [];
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      consultas.push(text);
      if (text.includes("FROM usuarios") && text.includes("FOR UPDATE")) {
        // Solo queda el usuario 5 como administrador activo
        return { rows: [{ id_usuario: 5 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const resQuitarRol = await request(app)
      .put("/putusuario/5")
      .set(AUTH_HEADER)
      .send({ Rol: "empleado" });
    expect(resQuitarRol.status).toBe(400);
    expect(resQuitarRol.body.error).toMatch(/administrador activo/i);
    expect(consultas).toContain("BEGIN");
    expect(consultas).toContain("ROLLBACK");
    expect(consultas.some((q) => q.includes("FOR UPDATE"))).toBe(true);
    expect(consultas.some((q) => q.includes("UPDATE usuarios"))).toBe(false);

    consultas.length = 0;
    const resDesactivar = await request(app)
      .put("/putusuario/5")
      .set(AUTH_HEADER)
      .send({ Activo: false });
    expect(resDesactivar.status).toBe(400);
    expect(resDesactivar.body.error).toMatch(/administrador activo/i);
    expect(consultas).toContain("ROLLBACK");

    consultas.length = 0;
    const resDelete = await request(app).delete("/deleteusuario/5").set(AUTH_HEADER);
    expect(resDelete.status).toBe(400);
    expect(resDelete.body.error).toMatch(/administrador activo/i);
    expect(consultas).toContain("BEGIN");
    expect(consultas).toContain("ROLLBACK");
    expect(consultas.some((q) => q.includes("FOR UPDATE"))).toBe(true);
    expect(consultas.some((q) => q.includes("UPDATE usuarios"))).toBe(false);
  });

  it("Permite degradar o desactivar a otro administrador cuando queda al menos otro activo (200)", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM usuarios") && text.includes("FOR UPDATE")) {
        return { rows: [{ id_usuario: 1 }, { id_usuario: 5 }], rowCount: 2 };
      }
      if (text.includes("UPDATE usuarios SET")) {
        return {
          rows: [{ id_usuario: 5, nombre_completo: "Otro Admin", username: "otro", rol: "empleado", activo: true }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const resUpdate = await request(app)
      .put("/putusuario/5")
      .set(AUTH_HEADER)
      .send({ Rol: "empleado" });
    expect(resUpdate.status).toBe(200);
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");

    const resDelete = await request(app).delete("/deleteusuario/5").set(AUTH_HEADER);
    expect(resDelete.status).toBe(200);
  });

  it("Rechaza ID fuera del rango INTEGER con 400 en PUT y DELETE de usuarios", async () => {
    validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

    const resPut = await request(app)
      .put("/putusuario/2147483648")
      .set(AUTH_HEADER)
      .send({ NombreCompleto: "X" });
    expect(resPut.status).toBe(400);

    const resDel = await request(app).delete("/deleteusuario/2147483648").set(AUTH_HEADER);
    expect(resDel.status).toBe(400);
  });

  it.each([false, "false", "FALSE", " false ", 0, "0"])(
    "Rechaza autodesactivación con Activo=%j (400 admin, 403 empleado) sin ejecutar UPDATE",
    async (activo) => {
      jest.clearAllMocks();
      validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

      const resAdmin = await request(app)
        .put("/putusuario/1")
        .set(AUTH_HEADER)
        .send({ Activo: activo });
      expect(resAdmin.status).toBe(400);
      expect(resAdmin.body.error).toMatch(/desactivar/i);
      expect(
        mockClient.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);

      validarSpy.mockRestore();
      jest.clearAllMocks();
      validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);

      const resEmp = await request(app)
        .put("/putusuario/2")
        .set(AUTH_HEADER)
        .send({ Activo: activo });
      expect(resEmp.status).toBe(403);
      expect(resEmp.body.error).toMatch(/desactivar/i);
      expect(
        mockClient.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
    }
  );

  it.each([null, {}, "quizas"])(
    "Rechaza Activo inválido=%j con 400 sin ejecutar UPDATE",
    async (activo) => {
      jest.clearAllMocks();
      validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_ADMIN);

      const resAdmin = await request(app)
        .put("/putusuario/1")
        .set(AUTH_HEADER)
        .send({ Activo: activo });
      expect(resAdmin.status).toBe(400);
      expect(resAdmin.body.error).toBe("El valor de Activo no es válido.");
      expect(
        mockClient.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);

      validarSpy.mockRestore();
      jest.clearAllMocks();
      validarSpy = jest.spyOn(SesionService, "validar").mockResolvedValue(USUARIO_EMPLEADO);

      const resEmp = await request(app)
        .put("/putusuario/2")
        .set(AUTH_HEADER)
        .send({ Activo: activo });
      expect(resEmp.status).toBe(400);
      expect(resEmp.body.error).toBe("El valor de Activo no es válido.");
      expect(
        mockClient.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
      expect(
        mockPool.query.mock.calls.some(([sql]) => sqlDe(sql).includes("UPDATE usuarios"))
      ).toBe(false);
    }
  );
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
