const request = require("supertest");
const { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO, mockSesion } = require("./helpers/auth");

const sesionSpy = mockSesion(USUARIO_ADMIN);
const app = require("../src/index");
const pool = require("../src/config/db");
const { SENTENCIAS_ESQUEMA_COMPRAS } = require("../src/utils/esquemaCompras");
const { mockPool, mockClient } = require("pg");

function sqlDe(sql) {
  return typeof sql === "string" ? sql : sql?.text || "";
}

function crearFilaCompra(overrides = {}) {
  return {
    id_compra: 10,
    id_item: 5,
    nombre: "Llave Yale R52",
    existencias: 4,
    cantidad: 2,
    nota: "De las doradas",
    cliente: null,
    telefono: null,
    estado: "PENDIENTE",
    nombre_usuario: "Admin Pruebas",
    nombre_usuario_estado: null,
    fecha_registro: new Date("2026-12-29T18:00:00.000Z"),
    fecha_estado: null,
    ...overrides,
  };
}

function errorPg23505(constraint = "ux_compras_item_pendiente") {
  const err = new Error('duplicate key value violates unique constraint "ux_compras_item_pendiente"');
  err.code = "23505";
  err.constraint = constraint;
  return err;
}

beforeEach(() => {
  jest.clearAllMocks();
  sesionSpy.mockImplementation(async (token) => (token ? USUARIO_ADMIN : null));
  mockPool.connect.mockResolvedValue(mockClient);
  mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 });
  mockClient.release.mockResolvedValue();
});

describe("Compras: esquema", () => {
  test("ensureDatabaseSchema ejecuta todas las sentencias de SENTENCIAS_ESQUEMA_COMPRAS después de agenda", async () => {
    const client = { query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }) };

    await pool.ensureDatabaseSchema(client);

    const ejecutadas = client.query.mock.calls.map(([sql]) => sql);
    expect(SENTENCIAS_ESQUEMA_COMPRAS).toHaveLength(3);
    for (const sentencia of SENTENCIAS_ESQUEMA_COMPRAS) {
      expect(ejecutadas).toContain(sentencia);
    }

    const idxAgenda = ejecutadas.findIndex((s) => /CREATE TABLE IF NOT EXISTS agenda/i.test(s));
    const idxCompras = ejecutadas.indexOf(SENTENCIAS_ESQUEMA_COMPRAS[0]);
    expect(idxAgenda).toBeGreaterThanOrEqual(0);
    expect(idxCompras).toBeGreaterThan(idxAgenda);

    expect(SENTENCIAS_ESQUEMA_COMPRAS[0]).toMatch(/CREATE TABLE IF NOT EXISTS compras/i);
    expect(SENTENCIAS_ESQUEMA_COMPRAS[0]).toMatch(/CHECK \(cantidad > 0\)/i);
    expect(SENTENCIAS_ESQUEMA_COMPRAS[0]).toMatch(/'PENDIENTE',\s*'COMPRADO',\s*'RECIBIDO',\s*'CANCELADO'/);
    expect(SENTENCIAS_ESQUEMA_COMPRAS[1]).toMatch(/CREATE INDEX IF NOT EXISTS .* ON compras \(estado, fecha_registro\)/i);
    expect(SENTENCIAS_ESQUEMA_COMPRAS[2]).toMatch(
      /CREATE UNIQUE INDEX IF NOT EXISTS ux_compras_item_pendiente ON compras \(id_item\) WHERE estado = 'PENDIENTE' AND id_item IS NOT NULL AND cliente IS NULL/i
    );
  });
});

describe("Compras: autenticación y permisos", () => {
  test("todas las rutas devuelven 401 sin sesión", async () => {
    const respuestas = await Promise.all([
      request(app).get("/getcompras"),
      request(app).get("/getsugerenciascompras"),
      request(app).post("/postcompra").send({ descripcion: "Candado" }),
      request(app).put("/putcompra/1").send({ cantidad: 2 }),
      request(app).post("/estadocompra/1").send({ estado: "COMPRADO" }),
    ]);

    for (const res of respuestas) {
      expect(res.status).toBe(401);
    }
  });

  test("un empleado (USUARIO_EMPLEADO) puede usar todas las rutas", async () => {
    sesionSpy.mockImplementation(async (token) => (token ? USUARIO_EMPLEADO : null));

    const fila = crearFilaCompra({
      id_compra: 15,
      id_item: null,
      nombre: "Tornillos para chapa",
      existencias: null,
      cantidad: 1,
      nota: null,
      nombre_usuario: USUARIO_EMPLEADO.nombre_completo,
    });

    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("INSERT INTO compras")) {
        return { rows: [{ id_compra: 15 }], rowCount: 1 };
      }
      if (text.includes("c.id_item,") && text.includes("c.cliente,") && text.includes("c.estado,") && !text.includes("COALESCE")) {
        return {
          rows: [
            {
              id_compra: 15,
              id_item: null,
              cliente: null,
              telefono: null,
              estado: "PENDIENTE",
              nombre_usuario_estado: null,
            },
          ],
          rowCount: 1,
        };
      }
      if (text.includes("UPDATE compras")) {
        return { rows: [{ id_compra: 15 }], rowCount: 1 };
      }
      if (text.includes("FROM compras c")) {
        return { rows: [fila], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const rGet = await request(app).get("/getcompras").set(AUTH_HEADER);
    expect(rGet.status).toBe(200);

    const rSug = await request(app).get("/getsugerenciascompras").set(AUTH_HEADER);
    expect(rSug.status).toBe(200);

    const rPost = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ descripcion: "Tornillos para chapa" });
    expect(rPost.status).toBe(201);

    const rPut = await request(app)
      .put("/putcompra/15")
      .set(AUTH_HEADER)
      .send({ cantidad: 3 });
    expect(rPut.status).toBe(200);

    const rEstado = await request(app)
      .post("/estadocompra/15")
      .set(AUTH_HEADER)
      .send({ estado: "COMPRADO" });
    expect(rEstado.status).toBe(200);
  });

  test("POST /postcompra y POST /estadocompra/:id toman el autor de la sesión aunque el cuerpo envíe otro idUsuario", async () => {
    sesionSpy.mockImplementation(async (token) => (token ? USUARIO_EMPLEADO : null));

    const fila = crearFilaCompra({ id_compra: 22, id_item: null, existencias: null });
    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("INSERT INTO compras")) {
        return { rows: [{ id_compra: 22 }], rowCount: 1 };
      }
      if (text.includes("UPDATE compras")) {
        return { rows: [{ id_compra: 22 }], rowCount: 1 };
      }
      if (text.includes("FROM compras c")) {
        return { rows: [fila], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const resCrear = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({
        descripcion: "Chapa de barra",
        idUsuario: 999,
        id_usuario: 999,
      });
    expect(resCrear.status).toBe(201);
    const insertCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("INSERT INTO compras"));
    expect(insertCall).toBeDefined();
    expect(insertCall[1][6]).toBe(USUARIO_EMPLEADO.id_usuario);

    const resEstado = await request(app)
      .post("/estadocompra/22")
      .set(AUTH_HEADER)
      .send({ estado: "COMPRADO", idUsuario: 999, idUsuarioEstado: 999 });
    expect(resEstado.status).toBe(200);
    const updateCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("UPDATE compras"));
    expect(updateCall).toBeDefined();
    expect(updateCall[1][1]).toBe(USUARIO_EMPLEADO.id_usuario);
  });
});

describe("Compras: listado", () => {
  test("GET /getcompras devuelve PENDIENTE y COMPRADO ordenados correctamente y conserva existencias 0, negativas y null", async () => {
    const filas = [
      crearFilaCompra({
        id_compra: 30,
        id_item: 8,
        nombre: "Llave sin stock",
        existencias: 0,
        cantidad: 5,
        estado: "PENDIENTE",
      }),
      crearFilaCompra({
        id_compra: 29,
        id_item: 9,
        nombre: "Llave negativa",
        existencias: -3,
        cantidad: 2,
        cliente: "Doña Tere",
        telefono: "5500000024",
        estado: "PENDIENTE",
      }),
      crearFilaCompra({
        id_compra: 28,
        id_item: null,
        nombre: "Lubricante grafito",
        existencias: null,
        cantidad: 1,
        nota: null,
        estado: "COMPRADO",
        nombre_usuario_estado: "Ana",
        fecha_estado: new Date("2026-12-29T19:00:00.000Z"),
      }),
    ];

    mockPool.query.mockResolvedValueOnce({ rows: filas, rowCount: filas.length });

    const res = await request(app).get("/getcompras").set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      compras: [
        {
          IdCompra: 30,
          IdItem: 8,
          Nombre: "Llave sin stock",
          Existencias: 0,
          Cantidad: 5,
          Nota: "De las doradas",
          Cliente: null,
          Telefono: null,
          Estado: "PENDIENTE",
          NombreUsuario: "Admin Pruebas",
          NombreUsuarioEstado: null,
          FechaRegistro: "2026-12-29T18:00:00.000Z",
          FechaEstado: null,
        },
        {
          IdCompra: 29,
          IdItem: 9,
          Nombre: "Llave negativa",
          Existencias: -3,
          Cantidad: 2,
          Nota: "De las doradas",
          Cliente: "Doña Tere",
          Telefono: "5500000024",
          Estado: "PENDIENTE",
          NombreUsuario: "Admin Pruebas",
          NombreUsuarioEstado: null,
          FechaRegistro: "2026-12-29T18:00:00.000Z",
          FechaEstado: null,
        },
        {
          IdCompra: 28,
          IdItem: null,
          Nombre: "Lubricante grafito",
          Existencias: null,
          Cantidad: 1,
          Nota: null,
          Cliente: null,
          Telefono: null,
          Estado: "COMPRADO",
          NombreUsuario: "Admin Pruebas",
          NombreUsuarioEstado: "Ana",
          FechaRegistro: "2026-12-29T18:00:00.000Z",
          FechaEstado: "2026-12-29T19:00:00.000Z",
        },
      ],
    });

    const sql = sqlDe(mockPool.query.mock.calls[0][0]);
    expect(sql).toContain("c.estado IN ('PENDIENTE', 'COMPRADO')");
    expect(sql).toContain("CASE WHEN c.estado = 'PENDIENTE' THEN 0 ELSE 1 END");
    expect(sql).toContain("CASE WHEN c.estado = 'PENDIENTE' THEN c.fecha_registro ELSE c.fecha_estado END DESC");
    expect(sql).toContain("c.id_compra DESC");
  });
});

describe("Compras: creación y validaciones", () => {
  test("POST /postcompra con idItem toma el nombre del artículo y usa cantidad 1 por defecto", async () => {
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_item: 5, nombre: "Llave Yale R52", es_servicio: false, activo: true }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_compra: 41 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 41, id_item: 5, cantidad: 1, nota: null })],
        rowCount: 1,
      });

    const res = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: "5" });

    expect(res.status).toBe(201);
    const insertCall = mockPool.query.mock.calls[1];
    expect(insertCall[1]).toEqual([5, "Llave Yale R52", 1, null, null, null, USUARIO_ADMIN.id_usuario]);
  });

  test("POST /postcompra con descripcion libre normaliza espacios, teléfono y guarda vacíos como NULL", async () => {
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_compra: 42 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          crearFilaCompra({
            id_compra: 42,
            id_item: null,
            nombre: "Carcasa Ford Fiesta",
            existencias: null,
            cantidad: 3,
            nota: null,
            cliente: "Doña Tere",
            telefono: "525500000024",
          }),
        ],
        rowCount: 1,
      });

    const res = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({
        descripcion: "  Carcasa Ford Fiesta  ",
        cantidad: "3",
        nota: "   ",
        cliente: " Doña Tere ",
        telefono: "+52 (55) 0000-0024",
      });

    expect(res.status).toBe(201);
    const insertCall = mockPool.query.mock.calls[0];
    expect(insertCall[1]).toEqual([
      null,
      "Carcasa Ford Fiesta",
      3,
      null,
      "Doña Tere",
      "525500000024",
      USUARIO_ADMIN.id_usuario,
    ]);
  });

  test("POST /postcompra rechaza cuando llegan ambos (idItem y descripcion) o ninguno", async () => {
    const rAmbos = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: 5, descripcion: "Llave" });
    expect(rAmbos.status).toBe(400);

    const rNinguno = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ cantidad: 2 });
    expect(rNinguno.status).toBe(400);

    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("POST /postcompra rechaza artículo inexistente (404), inactivo (404) y servicio (400)", async () => {
    // No existe
    mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const rNoExiste = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: 999 });
    expect(rNoExiste.status).toBe(404);

    // Inactivo
    mockPool.query.mockResolvedValueOnce({
      rows: [{ id_item: 7, nombre: "Vieja", es_servicio: false, activo: false }],
      rowCount: 1,
    });
    const rInactivo = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: 7 });
    expect(rInactivo.status).toBe(404);

    // Servicio
    mockPool.query.mockResolvedValueOnce({
      rows: [{ id_item: 8, nombre: "Apertura de auto", es_servicio: true, activo: true }],
      rowCount: 1,
    });
    const rServicio = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: 8 });
    expect(rServicio.status).toBe(400);
    expect(rServicio.body.error).toBe("Los servicios no se compran.");
  });

  test("POST /postcompra valida cantidad, descripcion, nota, cliente, telefono y idItem", async () => {
    // cantidad inválida
    for (const cantidad of [0, -1, 10000, 1.5, "0", "10000", "abc", "", true]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ descripcion: "Candado", cantidad });
      expect(res.status).toBe(400);
    }

    // descripcion vacía o > 200
    for (const descripcion of ["   ", "a".repeat(201), 123]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ descripcion });
      expect(res.status).toBe(400);
    }

    // nota > 200 o no string
    for (const nota of ["n".repeat(201), 123]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ descripcion: "Candado", nota });
      expect(res.status).toBe(400);
    }

    // cliente > 120 o no string
    for (const cliente of ["c".repeat(121), 123]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ descripcion: "Candado", cliente });
      expect(res.status).toBe(400);
    }

    // telefono inválido
    for (const telefono of ["551234567", "1234567890123456", "55-1234-567a", "55.1234.5678"]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ descripcion: "Candado", cliente: "Ana", telefono });
      expect(res.status).toBe(400);
    }

    // telefono sin cliente
    const rTelSinCliente = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ descripcion: "Candado", telefono: "5512345678" });
    expect(rTelSinCliente.status).toBe(400);
    expect(rTelSinCliente.body.error).toBe("Escribe el nombre del cliente.");

    // idItem fuera de rango o inválido
    for (const idItem of [0, -5, "abc", 1.5, 2147483648, "2147483648", true]) {
      const res = await request(app)
        .post("/postcompra")
        .set(AUTH_HEADER)
        .send({ idItem });
      expect(res.status).toBe(400);
    }

    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("id fuera del rango de INTEGER o inválido responde 400 sin consultar BD", async () => {
    for (const id of ["0", "-1", "abc", "2147483648", "999999999999"]) {
      const rPut = await request(app).put(`/putcompra/${id}`).set(AUTH_HEADER).send({ cantidad: 2 });
      expect(rPut.status).toBe(400);

      const rEstado = await request(app)
        .post(`/estadocompra/${id}`)
        .set(AUTH_HEADER)
        .send({ estado: "COMPRADO" });
      expect(rEstado.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("POST /estadocompra/:id rechaza cualquier estado no permitido en la API", async () => {
    for (const estado of ["HECHO", "", null, 123]) {
      const res = await request(app)
        .post("/estadocompra/10")
        .set(AUTH_HEADER)
        .send({ estado });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
    expect(mockPool.connect).not.toHaveBeenCalled();
  });
});

describe("Compras: edición parcial", () => {
  test("PUT /putcompra/:id actualiza solo campos enviados y lleva AND estado = 'PENDIENTE'", async () => {
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 10,
            id_item: 5,
            cliente: null,
            telefono: null,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_compra: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 10, cantidad: 7 })],
        rowCount: 1,
      });

    const res = await request(app)
      .put("/putcompra/10")
      .set(AUTH_HEADER)
      .send({ cantidad: "7" });

    expect(res.status).toBe(200);
    expect(res.body.Cantidad).toBe(7);

    const updateCall = mockPool.query.mock.calls[1];
    const updateSql = sqlDe(updateCall[0]);
    expect(updateSql).toContain("cantidad = $1");
    expect(updateSql).toContain("AND estado = 'PENDIENTE'");
    expect(updateSql).not.toMatch(/\bnota\s*=/i);
    expect(updateSql).not.toMatch(/\bcliente\s*=/i);
    expect(updateSql).not.toMatch(/\bdescripcion\s*=/i);
    expect(updateCall[1]).toEqual([7, 10]);
  });

  test("PUT /putcompra/:id rechaza editar descripcion en pieza del catálogo (400), pero la permite si no tiene id_item", async () => {
    // Del catálogo -> 400
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_compra: 10,
          id_item: 5,
          cliente: null,
          telefono: null,
          estado: "PENDIENTE",
          nombre_usuario_estado: null,
        },
      ],
      rowCount: 1,
    });
    const rCatalogo = await request(app)
      .put("/putcompra/10")
      .set(AUTH_HEADER)
      .send({ descripcion: "Otro nombre" });
    expect(rCatalogo.status).toBe(400);

    // Texto libre -> 200
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 11,
            id_item: null,
            cliente: null,
            telefono: null,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_compra: 11 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 11, id_item: null, nombre: "Nombre nuevo", existencias: null })],
        rowCount: 1,
      });

    const rLibre = await request(app)
      .put("/putcompra/11")
      .set(AUTH_HEADER)
      .send({ descripcion: "  Nombre nuevo  " });
    expect(rLibre.status).toBe(200);
    expect(rLibre.body.Nombre).toBe("Nombre nuevo");
  });

  test("PUT /putcompra/:id valida teléfono contra el estado final y vacía teléfono al vaciar cliente si no se mandó teléfono", async () => {
    // 1) Sin cliente actual, enviar solo telefono -> 400
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_compra: 12,
          id_item: 5,
          cliente: null,
          telefono: null,
          estado: "PENDIENTE",
          nombre_usuario_estado: null,
        },
      ],
      rowCount: 1,
    });
    const rTelSinCliente = await request(app)
      .put("/putcompra/12")
      .set(AUTH_HEADER)
      .send({ telefono: "5512345678" });
    expect(rTelSinCliente.status).toBe(400);
    expect(rTelSinCliente.body.error).toBe("Escribe el nombre del cliente.");

    // 2) Con cliente y teléfono, vaciar cliente y mandar teléfono -> 400
    jest.clearAllMocks();
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_compra: 12,
          id_item: 5,
          cliente: "Doña Tere",
          telefono: "5512345678",
          estado: "PENDIENTE",
          nombre_usuario_estado: null,
        },
      ],
      rowCount: 1,
    });
    const rVaciarClienteConTel = await request(app)
      .put("/putcompra/12")
      .set(AUTH_HEADER)
      .send({ cliente: "", telefono: "5599999999" });
    expect(rVaciarClienteConTel.status).toBe(400);
    expect(rVaciarClienteConTel.body.error).toBe("Escribe el nombre del cliente.");

    // 3) Con cliente y teléfono, vaciar cliente sin mandar teléfono -> vacía ambos en el UPDATE
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 12,
            id_item: 5,
            cliente: "Doña Tere",
            telefono: "5512345678",
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_compra: 12 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 12, cliente: null, telefono: null })],
        rowCount: 1,
      });

    const rVaciarAmbos = await request(app)
      .put("/putcompra/12")
      .set(AUTH_HEADER)
      .send({ cliente: "" });
    expect(rVaciarAmbos.status).toBe(200);
    const updateCall = mockPool.query.mock.calls[1];
    expect(sqlDe(updateCall[0])).toContain("cliente = $1");
    expect(sqlDe(updateCall[0])).toContain("telefono = $2");
    expect(updateCall[1]).toEqual([null, null, 12]);

    // 4) Con cliente actual, actualizar solo teléfono -> 200
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 12,
            id_item: 5,
            cliente: "Doña Tere",
            telefono: null,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_compra: 12 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 12, cliente: "Doña Tere", telefono: "5512345678" })],
        rowCount: 1,
      });

    const rSoloTelConCliente = await request(app)
      .put("/putcompra/12")
      .set(AUTH_HEADER)
      .send({ telefono: "55 1234 5678" });
    expect(rSoloTelConCliente.status).toBe(200);
    expect(rSoloTelConCliente.body.Telefono).toBe("5512345678");
  });

  test("PUT /putcompra/:id rechaza cuerpo vacío (400) y registro inexistente (404)", async () => {
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_compra: 10,
          id_item: 5,
          cliente: null,
          telefono: null,
          estado: "PENDIENTE",
          nombre_usuario_estado: null,
        },
      ],
      rowCount: 1,
    });
    const rVacio = await request(app).put("/putcompra/10").set(AUTH_HEADER).send({});
    expect(rVacio.status).toBe(400);

    jest.clearAllMocks();
    mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });
    const r404 = await request(app).put("/putcompra/999").set(AUTH_HEADER).send({ cantidad: 2 });
    expect(r404.status).toBe(404);
  });
});

describe("Compras: transiciones de estado y conflictos (409 / 404)", () => {
  test("transiciones permitidas: PENDIENTE->COMPRADO, PENDIENTE->CANCELADO, COMPRADO->PENDIENTE y CANCELADO->PENDIENTE", async () => {
    // PENDIENTE -> COMPRADO
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_compra: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          crearFilaCompra({
            id_compra: 10,
            estado: "COMPRADO",
            nombre_usuario_estado: "Admin Pruebas",
            fecha_estado: new Date("2026-12-29T19:00:00.000Z"),
          }),
        ],
        rowCount: 1,
      });

    const rComp = await request(app)
      .post("/estadocompra/10")
      .set(AUTH_HEADER)
      .send({ estado: "COMPRADO" });
    expect(rComp.status).toBe(200);
    expect(rComp.body.Estado).toBe("COMPRADO");
    expect(sqlDe(mockPool.query.mock.calls[0][0])).toContain("AND estado = 'PENDIENTE'");

    // PENDIENTE -> CANCELADO
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_compra: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaCompra({ id_compra: 10, estado: "CANCELADO" })],
        rowCount: 1,
      });

    const rCanc = await request(app)
      .post("/estadocompra/10")
      .set(AUTH_HEADER)
      .send({ estado: "CANCELADO" });
    expect(rCanc.status).toBe(200);
    expect(rCanc.body.Estado).toBe("CANCELADO");
    expect(sqlDe(mockPool.query.mock.calls[0][0])).toContain("AND estado = 'PENDIENTE'");

    // COMPRADO -> PENDIENTE y CANCELADO -> PENDIENTE (limpian id_usuario_estado y fecha_estado)
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_compra: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          crearFilaCompra({
            id_compra: 10,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
            fecha_estado: null,
          }),
        ],
        rowCount: 1,
      });

    const rPend = await request(app)
      .post("/estadocompra/10")
      .set(AUTH_HEADER)
      .send({ estado: "PENDIENTE" });
    expect(rPend.status).toBe(200);
    expect(rPend.body.Estado).toBe("PENDIENTE");
    expect(rPend.body.NombreUsuarioEstado).toBeNull();
    expect(rPend.body.FechaEstado).toBeNull();
    const sqlPend = sqlDe(mockPool.query.mock.calls[0][0]);
    expect(sqlPend).toContain("id_usuario_estado = NULL");
    expect(sqlPend).toContain("fecha_estado = NULL");
    expect(sqlPend).toContain("AND estado IN ('COMPRADO', 'CANCELADO')");
  });

  test("transiciones no permitidas y edición de no pendientes devuelven 409 con mensaje exacto (con y sin nombre)", async () => {
    const casos = [
      // PENDIENTE -> PENDIENTE
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "PENDIENTE" },
        actual: { estado: "PENDIENTE", nombre_usuario_estado: null },
        esperado: "Ya estaba en la lista.",
      },
      // COMPRADO -> COMPRADO (con nombre)
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "COMPRADO" },
        actual: { estado: "COMPRADO", nombre_usuario_estado: "Ana López" },
        esperado: "Ya estaba marcado como comprado por Ana López.",
      },
      // COMPRADO -> CANCELADO (sin nombre)
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "CANCELADO" },
        actual: { estado: "COMPRADO", nombre_usuario_estado: null },
        esperado: "Ya estaba marcado como comprado.",
      },
      // CANCELADO -> COMPRADO (con nombre)
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "COMPRADO" },
        actual: { estado: "CANCELADO", nombre_usuario_estado: "Luis" },
        esperado: "Ya lo había quitado Luis.",
      },
      // CANCELADO -> CANCELADO (sin nombre)
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "CANCELADO" },
        actual: { estado: "CANCELADO", nombre_usuario_estado: null },
        esperado: "Ya lo habían quitado.",
      },
      // RECIBIDO -> PENDIENTE
      {
        metodo: "post",
        ruta: "/estadocompra/20",
        body: { estado: "PENDIENTE" },
        actual: { estado: "RECIBIDO", nombre_usuario_estado: "Ana" },
        esperado: "Ya estaba marcado como recibido por Ana.",
      },
    ];

    for (const caso of casos) {
      jest.clearAllMocks();
      mockPool.query
        .mockResolvedValueOnce({ rows: [], rowCount: 0 })
        .mockResolvedValueOnce({
          rows: [{ id_compra: 20, id_item: 5, cliente: null, telefono: null, ...caso.actual }],
          rowCount: 1,
        });

      const res = await request(app)[caso.metodo](caso.ruta).set(AUTH_HEADER).send(caso.body);
      expect(res.status).toBe(409);
      expect(res.body.error).toBe(caso.esperado);
    }

    // Editar ya comprado (directo)
    jest.clearAllMocks();
    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_compra: 21,
          id_item: 5,
          cliente: null,
          telefono: null,
          estado: "COMPRADO",
          nombre_usuario_estado: "Ana",
        },
      ],
      rowCount: 1,
    });
    const rEditComp = await request(app)
      .put("/putcompra/21")
      .set(AUTH_HEADER)
      .send({ cantidad: 4 });
    expect(rEditComp.status).toBe(409);
    expect(rEditComp.body.error).toBe("Ya estaba marcado como comprado por Ana.");

    // Editar con carrera (SELECT vio PENDIENTE, UPDATE afectó 0 filas porque alguien la quitó)
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 21,
            id_item: 5,
            cliente: null,
            telefono: null,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 21,
            id_item: 5,
            cliente: null,
            telefono: null,
            estado: "CANCELADO",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      });
    const rEditCarrera = await request(app)
      .put("/putcompra/21")
      .set(AUTH_HEADER)
      .send({ cantidad: 4 });
    expect(rEditCarrera.status).toBe(409);
    expect(rEditCarrera.body.error).toBe("Ya lo habían quitado.");
  });

  test("404 cuando el registro no existe en POST /estadocompra/:id", async () => {
    mockPool.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({ rows: [], rowCount: 0 });

    const res = await request(app)
      .post("/estadocompra/999")
      .set(AUTH_HEADER)
      .send({ estado: "COMPRADO" });
    expect(res.status).toBe(404);
  });

  test("POST /estadocompra/:id con RECIBIDO funciona sin artículo y crea aviso si tiene cliente", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM compras c") && text.includes("FOR UPDATE OF c")) {
        return {
          rows: [
            {
              id_compra: 60,
              id_item: null,
              descripcion: "Lubricante grafito",
              nombre: "Lubricante grafito",
              cantidad: 2,
              cliente: "Doña Tere",
              telefono: "5512345678",
              estado: "COMPRADO",
              nombre_usuario_estado: "Ana",
              item_existe: null,
              item_activo: null,
              item_es_servicio: null,
            },
          ],
          rowCount: 1,
        };
      }
      if (text.includes("INSERT INTO agenda")) {
        return { rows: [{ id_agenda: 801 }], rowCount: 1 };
      }
      if (text.includes("FROM compras c") && text.includes("WHERE c.id_compra = $1")) {
        return {
          rows: [
            crearFilaCompra({
              id_compra: 60,
              id_item: null,
              nombre: "Lubricante grafito",
              existencias: null,
              cantidad: 2,
              cliente: "Doña Tere",
              telefono: "5512345678",
              estado: "RECIBIDO",
              nombre_usuario_estado: "Admin Pruebas",
              fecha_estado: new Date("2026-12-29T20:00:00.000Z"),
            }),
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/estadocompra/60")
      .set(AUTH_HEADER)
      .send({ estado: "RECIBIDO" });

    expect(res.status).toBe(200);
    expect(res.body.Estado).toBe("RECIBIDO");
    expect(res.body.avisos).toEqual([{ IdAgenda: 801, Cliente: "Doña Tere" }]);
    expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.query).not.toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("POST /estadocompra/:id con RECIBIDO rechaza artículo activo del catálogo con 409 y hace ROLLBACK", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM compras c") && text.includes("FOR UPDATE OF c")) {
        return {
          rows: [
            {
              id_compra: 61,
              id_item: 5,
              descripcion: "Llave Yale R52",
              nombre: "Llave Yale R52",
              cantidad: 3,
              cliente: null,
              telefono: null,
              estado: "COMPRADO",
              nombre_usuario_estado: "Ana",
              item_existe: 5,
              item_activo: true,
              item_es_servicio: false,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .post("/estadocompra/61")
      .set(AUTH_HEADER)
      .send({ estado: "RECIBIDO" });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe(
      "Llave Yale R52 está en el catálogo: recíbelo con «Registrar entrada»."
    );
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("POST /estadocompra/:id con RECIBIDO permite artículo inactivo del catálogo", async () => {
    mockClient.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("FROM compras c") && text.includes("FOR UPDATE OF c")) {
        return {
          rows: [
            {
              id_compra: 62,
              id_item: 7,
              descripcion: "Llave descontinuada",
              nombre: "Llave descontinuada",
              cantidad: 1,
              cliente: null,
              telefono: null,
              estado: "COMPRADO",
              nombre_usuario_estado: "Ana",
              item_existe: 7,
              item_activo: false,
              item_es_servicio: false,
            },
          ],
          rowCount: 1,
        };
      }
      if (text.includes("FROM compras c") && text.includes("WHERE c.id_compra = $1")) {
        return {
          rows: [
            crearFilaCompra({
              id_compra: 62,
              id_item: 7,
              nombre: "Llave descontinuada",
              cantidad: 1,
              estado: "RECIBIDO",
              nombre_usuario_estado: "Admin Pruebas",
            }),
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });

    const res = await request(app)
      .post("/estadocompra/62")
      .set(AUTH_HEADER)
      .send({ estado: "RECIBIDO" });

    expect(res.status).toBe(200);
    expect(res.body.Estado).toBe("RECIBIDO");
    expect(res.body.avisos).toEqual([]);
    expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  test("error 23505 (ux_compras_item_pendiente) devuelve 409 en los tres casos, e incluye IdCompra al crear", async () => {
    // Caso 1: al crear (incluye IdCompra de la existente)
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_item: 5, nombre: "Llave Yale R52", es_servicio: false, activo: true }],
        rowCount: 1,
      })
      .mockRejectedValueOnce(errorPg23505())
      .mockResolvedValueOnce({ rows: [{ id_compra: 77 }], rowCount: 1 });

    const rCrear = await request(app)
      .post("/postcompra")
      .set(AUTH_HEADER)
      .send({ idItem: 5 });
    expect(rCrear.status).toBe(409);
    expect(rCrear.body).toEqual({
      error: "Esa pieza ya está en la lista.",
      IdCompra: 77,
    });

    // Caso 2: al editar quitando cliente
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [
          {
            id_compra: 88,
            id_item: 5,
            cliente: "Doña Tere",
            telefono: null,
            estado: "PENDIENTE",
            nombre_usuario_estado: null,
          },
        ],
        rowCount: 1,
      })
      .mockRejectedValueOnce(errorPg23505());

    const rEditar = await request(app)
      .put("/putcompra/88")
      .set(AUTH_HEADER)
      .send({ cliente: "" });
    expect(rEditar.status).toBe(409);
    expect(rEditar.body).toEqual({ error: "Esa pieza ya está en la lista." });

    // Caso 3: al volver a PENDIENTE
    jest.clearAllMocks();
    mockPool.query.mockRejectedValueOnce(errorPg23505());

    const rVolver = await request(app)
      .post("/estadocompra/89")
      .set(AUTH_HEADER)
      .send({ estado: "PENDIENTE" });
    expect(rVolver.status).toBe(409);
    expect(rVolver.body).toEqual({ error: "Esa pieza ya está en la lista." });
  });

  test("error inesperado de BD responde 500 sin texto interno y escribe en console.error", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPool.query.mockRejectedValueOnce(
      new Error("FATAL: password authentication failed for user postgres")
    );

    const res = await request(app).get("/getcompras").set(AUTH_HEADER);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "No se pudo completar la operación." });
    expect(JSON.stringify(res.body)).not.toContain("password");
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});

describe("Compras: sugerencias", () => {
  test("GET /getsugerenciascompras devuelve sugerencias con números convertidos, categoría por defecto y SQL completo", async () => {
    const filas = [
      {
        id_item: "12",
        nombre: "Llave KW1 latón",
        nombre_categoria: "Llaves residenciales",
        existencias: "2",
        minimo: "10",
        vendidas_90: "14",
      },
      {
        id_item: 15,
        nombre: "Candado 40 mm",
        nombre_categoria: null,
        existencias: "0",
        minimo: "3",
        vendidas_90: "0",
      },
      {
        id_item: "18",
        nombre: "Cilindro 70 mm",
        nombre_categoria: "   ",
        existencias: "-2",
        minimo: "2",
        vendidas_90: null,
      },
    ];

    mockPool.query.mockResolvedValueOnce({ rows: filas, rowCount: filas.length });

    const res = await request(app).get("/getsugerenciascompras").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      sugerencias: [
        {
          IdItem: 12,
          Nombre: "Llave KW1 latón",
          NombreCategoria: "Llaves residenciales",
          Existencias: 2,
          Minimo: 10,
          Vendidas90: 14,
        },
        {
          IdItem: 15,
          Nombre: "Candado 40 mm",
          NombreCategoria: "Sin categoría",
          Existencias: 0,
          Minimo: 3,
          Vendidas90: 0,
        },
        {
          IdItem: 18,
          Nombre: "Cilindro 70 mm",
          NombreCategoria: "Sin categoría",
          Existencias: -2,
          Minimo: 2,
          Vendidas90: 0,
        },
      ],
    });

    const sql = sqlDe(mockPool.query.mock.calls[0][0]);
    expect(sql).toContain("i.activo = TRUE");
    expect(sql).toMatch(/es_servicio.*FALSE/i);
    expect(sql).toContain("i.alerta_stock = TRUE");
    expect(sql).toMatch(/stock_actual.*<=.*stock_minimo/i);
    expect(sql).toContain("v.estado = 'COMPLETADA'");
    expect(sql).toContain("v.anulada_con_devolucion = TRUE");
    expect(sql).toContain("COALESCE(v.total, 0) <> 0");
    expect(sql).toMatch(/INTERVAL '90 days'/i);
    expect(sql).toMatch(/GROUP BY dv\.id_item/i);
    expect(sql).toMatch(/ORDER BY[\s\S]*vendidas_90[\s\S]*DESC[\s\S]*stock_actual[\s\S]*ASC[\s\S]*i\.nombre ASC/i);
  });

  test("GET /getsugerenciascompras responde 500 sin texto interno ante error inesperado de BD", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPool.query.mockRejectedValueOnce(new Error("relation detalle_ventas does not exist"));

    const res = await request(app).get("/getsugerenciascompras").set(AUTH_HEADER);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "No se pudo completar la operación." });
    expect(JSON.stringify(res.body)).not.toContain("detalle_ventas");
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
