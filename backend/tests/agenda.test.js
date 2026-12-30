const request = require("supertest");
const { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO, mockSesion } = require("./helpers/auth");

const sesionSpy = mockSesion(USUARIO_ADMIN);
const app = require("../src/index");
const pool = require("../src/config/db");
const { SENTENCIAS_ESQUEMA_AGENDA } = require("../src/utils/esquemaAgenda");
const {
  MINUTOS_ANTES_CITA,
  armarAvisos,
  tomarRecordatorios,
} = require("../src/services/agenda/agenda.recordatorios");
const { mockPool } = require("pg");

function sqlDe(sql) {
  return typeof sql === "string" ? sql : sql?.text || "";
}

function crearFilaAgenda(overrides = {}) {
  return {
    id_agenda: 10,
    tipo: "COTIZACION",
    fecha_local: "2026-12-29",
    hora_local: "16:40",
    fecha_hora: new Date("2026-12-29T22:40:00.000Z"),
    cliente: "Carlos Pérez",
    telefono: "5512345678",
    asunto: "Duplicado llave con chip Jetta 2019",
    monto: "1850.00",
    estado: "ABIERTO",
    nombre_usuario: "Admin Pruebas",
    nombre_usuario_cierre: null,
    fecha_registro: new Date("2026-12-29T18:00:00.000Z"),
    fecha_cierre: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  sesionSpy.mockImplementation(async (token) => (token ? USUARIO_ADMIN : null));
});

describe("Agenda: esquema", () => {
  test("ensureDatabaseSchema ejecuta todas las sentencias de SENTENCIAS_ESQUEMA_AGENDA", async () => {
    const client = { query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }) };

    await pool.ensureDatabaseSchema(client);

    const ejecutadas = client.query.mock.calls.map(([sql]) => sql);
    expect(SENTENCIAS_ESQUEMA_AGENDA.length).toBeGreaterThanOrEqual(2);
    for (const sentencia of SENTENCIAS_ESQUEMA_AGENDA) {
      expect(ejecutadas).toContain(sentencia);
    }
    expect(SENTENCIAS_ESQUEMA_AGENDA[0]).toMatch(/CREATE TABLE IF NOT EXISTS agenda/i);
    expect(SENTENCIAS_ESQUEMA_AGENDA[1]).toMatch(/CREATE INDEX IF NOT EXISTS/i);
  });
});

describe("Agenda: autenticación y permisos", () => {
  test("todas las rutas devuelven 401 sin sesión", async () => {
    const respuestas = await Promise.all([
      request(app).get("/getagenda"),
      request(app).get("/getagendahistorial"),
      request(app).get("/getcitasatendidas").query({ desde: "2026-12-01", hasta: "2026-12-31" }),
      request(app).post("/postagenda").send({}),
      request(app).put("/putagenda/1").send({}),
      request(app).post("/cerraragenda/1").send({ estado: "HECHO" }),
      request(app).post("/reabriragenda/1"),
    ]);

    for (const res of respuestas) {
      expect(res.status).toBe(401);
    }
  });

  test("un empleado (USUARIO_EMPLEADO) puede usar todas las rutas", async () => {
    sesionSpy.mockImplementation(async (token) => (token ? USUARIO_EMPLEADO : null));

    const fila = crearFilaAgenda({
      id_agenda: 15,
      tipo: "PENDIENTE",
      telefono: null,
      monto: null,
      nombre_usuario: USUARIO_EMPLEADO.nombre_completo,
    });

    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("AS hoy")) {
        return { rows: [{ hoy: "2026-12-29" }], rowCount: 1 };
      }
      if (text.includes("INSERT INTO agenda")) {
        return { rows: [{ id_agenda: 15 }], rowCount: 1 };
      }
      if (text.includes("SELECT a.id_agenda, a.tipo, a.estado")) {
        return { rows: [{ id_agenda: 15, tipo: "PENDIENTE", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }], rowCount: 1 };
      }
      if (text.includes("UPDATE agenda")) {
        return { rows: [{ id_agenda: 15 }], rowCount: 1 };
      }
      if (text.includes("FROM agenda a")) {
        return { rows: [fila], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const rGet = await request(app).get("/getagenda").set(AUTH_HEADER);
    expect(rGet.status).toBe(200);

    const rHist = await request(app).get("/getagendahistorial").set(AUTH_HEADER);
    expect(rHist.status).toBe(200);

    const rAtendidas = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-12-01", hasta: "2026-12-31" })
      .set(AUTH_HEADER);
    expect(rAtendidas.status).toBe(200);

    const rPost = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({
        tipo: "PENDIENTE",
        fecha: "2026-12-29",
        hora: "18:00",
        cliente: "Laura",
        asunto: "Confirmar entrega de chapa",
      });
    expect(rPost.status).toBe(201);

    const rPut = await request(app)
      .put("/putagenda/15")
      .set(AUTH_HEADER)
      .send({ asunto: "Confirmar entrega de chapa y llaves" });
    expect(rPut.status).toBe(200);

    const rCerrar = await request(app)
      .post("/cerraragenda/15")
      .set(AUTH_HEADER)
      .send({ estado: "HECHO" });
    expect(rCerrar.status).toBe(200);

    const rReabrir = await request(app).post("/reabriragenda/15").set(AUTH_HEADER);
    expect(rReabrir.status).toBe(200);
  });

  test("POST /postagenda y POST /cerraragenda/:id usan req.user.id_usuario aunque el cuerpo envíe otro idUsuario", async () => {
    sesionSpy.mockImplementation(async (token) => (token ? USUARIO_EMPLEADO : null));

    const fila = crearFilaAgenda({ id_agenda: 21, tipo: "CITA", monto: null });
    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("INSERT INTO agenda")) {
        return { rows: [{ id_agenda: 21 }], rowCount: 1 };
      }
      if (text.includes("UPDATE agenda")) {
        return { rows: [{ id_agenda: 21 }], rowCount: 1 };
      }
      if (text.includes("FROM agenda a")) {
        return { rows: [fila], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const resCrear = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({
        tipo: "CITA",
        fecha: "2026-12-29",
        hora: "23:30",
        cliente: "Luis",
        asunto: "Cambio de combinación",
        idUsuario: 999,
        id_usuario: 999,
      });

    expect(resCrear.status).toBe(201);
    const insertCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("INSERT INTO agenda"));
    expect(insertCall).toBeDefined();
    expect(insertCall[1][7]).toBe(USUARIO_EMPLEADO.id_usuario);
    expect(sqlDe(insertCall[0])).toContain("timezone('UTC', ($2::timestamp) AT TIME ZONE $3)");
    expect(insertCall[1][1]).toBe("2026-12-29 23:30");

    const resCerrar = await request(app)
      .post("/cerraragenda/21")
      .set(AUTH_HEADER)
      .send({ estado: "HECHO", idUsuario: 999, idUsuarioCierre: 999 });

    expect(resCerrar.status).toBe(200);
    const cerrarCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("UPDATE agenda"));
    expect(cerrarCall).toBeDefined();
    expect(cerrarCall[1][1]).toBe(USUARIO_EMPLEADO.id_usuario);
  });
});

describe("Agenda: listado e historial", () => {
  test("GET /getagenda devuelve hoy y registros mapeados con fecha/hora local en SQL", async () => {
    const fila = crearFilaAgenda({
      id_agenda: 7,
      tipo: "CITA",
      fecha_local: "2026-12-29",
      hora_local: "23:30",
      fecha_hora: new Date("2026-12-30T05:30:00.000Z"),
      monto: null,
    });

    mockPool.query.mockImplementation(async (sql) => {
      const text = sqlDe(sql);
      if (text.includes("AS hoy")) {
        return { rows: [{ hoy: "2026-12-29" }], rowCount: 1 };
      }
      if (text.includes("FROM agenda a")) {
        return { rows: [fila], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app).get("/getagenda").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      hoy: "2026-12-29",
      registros: [
        {
          IdAgenda: 7,
          Tipo: "CITA",
          Fecha: "2026-12-29",
          Hora: "23:30",
          FechaHora: "2026-12-30T05:30:00.000Z",
          Cliente: "Carlos Pérez",
          Telefono: "5512345678",
          Asunto: "Duplicado llave con chip Jetta 2019",
          Monto: null,
          Estado: "ABIERTO",
          NombreUsuario: "Admin Pruebas",
          NombreUsuarioCierre: null,
          FechaRegistro: "2026-12-29T18:00:00.000Z",
          FechaCierre: null,
        },
      ],
    });

    const selectCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("FROM agenda a"));
    expect(sqlDe(selectCall[0])).toContain("AT TIME ZONE 'UTC') AT TIME ZONE $1");
    expect(sqlDe(selectCall[0])).toContain("ORDER BY a.fecha_hora ASC, a.id_agenda ASC");
  });

  test("GET /getagendahistorial pagina de 30 en 30 (pide 31), escapa ILIKE y busca dígitos de teléfono solo si hay", async () => {
    const filas31 = Array.from({ length: 31 }, (_, i) =>
      crearFilaAgenda({
        id_agenda: 100 - i,
        estado: "HECHO",
        nombre_usuario_cierre: "Ana",
        fecha_cierre: new Date("2026-12-29T20:00:00.000Z"),
      })
    );

    mockPool.query.mockResolvedValueOnce({ rows: filas31, rowCount: 31 });

    const resConDigitos = await request(app)
      .get("/getagendahistorial")
      .query({ buscar: "100%_\\ 55-12", pagina: "2" })
      .set(AUTH_HEADER);

    expect(resConDigitos.status).toBe(200);
    expect(resConDigitos.body.registros).toHaveLength(30);
    expect(resConDigitos.body.hayMas).toBe(true);

    const [sqlCon, paramsCon] = mockPool.query.mock.calls[0];
    expect(sqlDe(sqlCon)).toContain("a.telefono ILIKE");
    expect(sqlDe(sqlCon)).toContain("ESCAPE '\\'");
    expect(paramsCon[1]).toBe("%100\\%\\_\\\\ 55-12%");
    expect(paramsCon[2]).toBe("%1005512%");
    expect(paramsCon[3]).toBe(31);
    expect(paramsCon[4]).toBe(30);

    jest.clearAllMocks();
    mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

    const resSinDigitos = await request(app)
      .get("/getagendahistorial")
      .query({ buscar: "Ana_%", pagina: "1" })
      .set(AUTH_HEADER);

    expect(resSinDigitos.status).toBe(200);
    expect(resSinDigitos.body.hayMas).toBe(false);
    const [sqlSin, paramsSin] = mockPool.query.mock.calls[0];
    expect(sqlDe(sqlSin)).not.toContain("a.telefono ILIKE");
    expect(paramsSin[1]).toBe("%Ana\\_\\%%");
    expect(paramsSin[2]).toBe(31);
    expect(paramsSin[3]).toBe(0);
  });

  test("GET /getagendahistorial rechaza pagina inválida o fuera de INTEGER", async () => {
    for (const pagina of ["0", "-2", "abc", "1.5", "2147483648"]) {
      const res = await request(app)
        .get("/getagendahistorial")
        .query({ pagina })
        .set(AUTH_HEADER);
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("GET /getcitasatendidas devuelve citas HECHO en el rango con filtro SQL y parámetros", async () => {
    const fila = crearFilaAgenda({
      id_agenda: 88,
      tipo: "CITA",
      fecha_local: "2026-12-15",
      hora_local: "11:00",
      fecha_hora: new Date("2026-12-15T17:00:00.000Z"),
      monto: null,
      estado: "HECHO",
      nombre_usuario_cierre: "Ana López",
      fecha_cierre: new Date("2026-12-15T17:30:00.000Z"),
    });

    mockPool.query.mockResolvedValueOnce({ rows: [fila], rowCount: 1 });

    const res = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-12-01", hasta: "2026-12-31" })
      .set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      registros: [
        {
          IdAgenda: 88,
          Tipo: "CITA",
          Fecha: "2026-12-15",
          Hora: "11:00",
          FechaHora: "2026-12-15T17:00:00.000Z",
          Cliente: "Carlos Pérez",
          Telefono: "5512345678",
          Asunto: "Duplicado llave con chip Jetta 2019",
          Monto: null,
          Estado: "HECHO",
          NombreUsuario: "Admin Pruebas",
          NombreUsuarioCierre: "Ana López",
          FechaRegistro: "2026-12-29T18:00:00.000Z",
          FechaCierre: "2026-12-15T17:30:00.000Z",
        },
      ],
    });

    const [sql, params] = mockPool.query.mock.calls[0];
    const sqlText = sqlDe(sql);
    expect(sqlText).toContain("a.tipo = 'CITA'");
    expect(sqlText).toContain("a.estado = 'HECHO'");
    expect(sqlText).toContain("to_char((a.fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE $1, 'YYYY-MM-DD') BETWEEN $2 AND $3");
    expect(sqlText).toContain("ORDER BY a.fecha_hora ASC, a.id_agenda ASC");
    expect(params[1]).toBe("2026-12-01");
    expect(params[2]).toBe("2026-12-31");
  });

  test("GET /getcitasatendidas rechaza fechas faltantes, inexistentes, invertidas o rango mayor a 62 días sin consultar BD", async () => {
    const rSinDesde = await request(app)
      .get("/getcitasatendidas")
      .query({ hasta: "2026-12-31" })
      .set(AUTH_HEADER);
    expect(rSinDesde.status).toBe(400);

    const rSinHasta = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-12-01" })
      .set(AUTH_HEADER);
    expect(rSinHasta.status).toBe(400);

    const rInexistente = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-02-01", hasta: "2026-02-30" })
      .set(AUTH_HEADER);
    expect(rInexistente.status).toBe(400);

    const rInvertidas = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-12-31", hasta: "2026-12-01" })
      .set(AUTH_HEADER);
    expect(rInvertidas.status).toBe(400);
    expect(rInvertidas.body.error).toBe("La fecha inicial no puede ser mayor que la final.");

    const rRangoLargo = await request(app)
      .get("/getcitasatendidas")
      .query({ desde: "2026-01-01", hasta: "2026-03-04" })
      .set(AUTH_HEADER);
    expect(rRangoLargo.status).toBe(400);
    expect(rRangoLargo.body.error).toBe("El rango no puede pasar de 62 días.");

    expect(mockPool.query).not.toHaveBeenCalled();
  });
});

describe("Agenda: validaciones", () => {
  const baseValida = {
    tipo: "COTIZACION",
    fecha: "2026-12-29",
    hora: "16:30",
    cliente: "Roberto Gómez",
    telefono: "+52 (55) 1234-5678",
    asunto: "Control Nissan Versa 2020",
    monto: 1250.556,
  };

  test("normaliza teléfono a solo dígitos, redondea monto a 2 decimales y permite fechas pasadas", async () => {
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_agenda: 42 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          crearFilaAgenda({
            id_agenda: 42,
            fecha_local: "2020-01-15",
            hora_local: "08:05",
            telefono: "525512345678",
            monto: "1250.56",
          }),
        ],
        rowCount: 1,
      });

    const res = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({ ...baseValida, fecha: "2020-01-15", hora: "08:05" });

    expect(res.status).toBe(201);
    const insertCall = mockPool.query.mock.calls[0];
    expect(insertCall[1][4]).toBe("525512345678");
    expect(insertCall[1][6]).toBe(1250.56);
    expect(res.body.Monto).toBe(1250.56);
  });

  test("rechaza tipo inválido", async () => {
    const res = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({ ...baseValida, tipo: "OTRO" });
    expect(res.status).toBe(400);
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("rechaza cliente vacío o mayor a 120 caracteres", async () => {
    for (const cliente of ["", "   ", "a".repeat(121)]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, cliente });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("rechaza asunto vacío o mayor a 300 caracteres", async () => {
    for (const asunto of ["", "   ", "x".repeat(301)]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, asunto });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("valida teléfono: obligatorio en COTIZACION, caracteres permitidos y rango 10..15 dígitos", async () => {
    for (const telefono of ["", null, "551234567", "1234567890123456", "55-1234-567a", "55.1234.5678"]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, telefono });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();

    // Opcional en CITA y PENDIENTE -> se guarda NULL
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_agenda: 50 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [crearFilaAgenda({ id_agenda: 50, tipo: "CITA", telefono: null, monto: null })], rowCount: 1 });

    const resCita = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({ tipo: "CITA", fecha: "2026-12-29", hora: "10:00", cliente: "Juan", asunto: "Abrir puerta" });
    expect(resCita.status).toBe(201);
    expect(mockPool.query.mock.calls[0][1][4]).toBeNull();
  });

  test("rechaza fechas inexistentes (2026-02-30) y horas fuera de 00:00..23:59", async () => {
    for (const fecha of ["2026-02-30", "2026-13-01", "2025-02-29", "29-12-2026", ""]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, fecha });
      expect(res.status).toBe(400);
    }
    for (const hora of ["24:00", "25:10", "12:60", "9:00", "abc", ""]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, hora });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("valida monto: solo en COTIZACION, > 0 y <= 9999999.99, vacío o null guarda NULL", async () => {
    // En CITA o PENDIENTE con valor -> 400
    for (const tipo of ["CITA", "PENDIENTE"]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ tipo, fecha: "2026-12-29", hora: "11:00", cliente: "Ana", asunto: "Revisar", monto: 100 });
      expect(res.status).toBe(400);
    }

    // Valores inválidos en COTIZACION -> 400
    for (const monto of [0, -10, 0.001, 10000000, "abc", true]) {
      const res = await request(app)
        .post("/postagenda")
        .set(AUTH_HEADER)
        .send({ ...baseValida, monto });
      expect(res.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();

    // Vacío en COTIZACION -> NULL
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_agenda: 51 }], rowCount: 1 })
      .mockResolvedValueOnce({ rows: [crearFilaAgenda({ id_agenda: 51, monto: null })], rowCount: 1 });

    const resVacio = await request(app)
      .post("/postagenda")
      .set(AUTH_HEADER)
      .send({ ...baseValida, monto: "" });
    expect(resVacio.status).toBe(201);
    expect(mockPool.query.mock.calls[0][1][6]).toBeNull();
  });

  test("id inválido o fuera del rango de INTEGER responde 400 sin consultar BD", async () => {
    const idsMalos = ["0", "-5", "abc", "2147483648", "999999999999"];
    for (const id of idsMalos) {
      const rPut = await request(app).put(`/putagenda/${id}`).set(AUTH_HEADER).send({ cliente: "Ana" });
      expect(rPut.status).toBe(400);

      const rCerrar = await request(app).post(`/cerraragenda/${id}`).set(AUTH_HEADER).send({ estado: "HECHO" });
      expect(rCerrar.status).toBe(400);

      const rReabrir = await request(app).post(`/reabriragenda/${id}`).set(AUTH_HEADER);
      expect(rReabrir.status).toBe(400);
    }
    expect(mockPool.query).not.toHaveBeenCalled();
  });

  test("POST /cerraragenda/:id rechaza estado distinto de HECHO o CANCELADO", async () => {
    const res = await request(app)
      .post("/cerraragenda/10")
      .set(AUTH_HEADER)
      .send({ estado: "ABIERTO" });
    expect(res.status).toBe(400);
    expect(mockPool.query).not.toHaveBeenCalled();
  });
});

describe("Agenda: edición parcial, cierre, reapertura y conflictos", () => {
  test("PUT /putagenda/:id solo actualiza los campos enviados y lleva AND estado = 'ABIERTO'", async () => {
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 10, tipo: "COTIZACION", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_agenda: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaAgenda({ id_agenda: 10, monto: "950.00" })],
        rowCount: 1,
      });

    const res = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ monto: 950 });

    expect(res.status).toBe(200);
    expect(res.body.Monto).toBe(950);

    const updateCall = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("UPDATE agenda"));
    expect(updateCall).toBeDefined();
    const updateSql = sqlDe(updateCall[0]);
    expect(updateSql).toContain("monto = $1");
    expect(updateSql).toContain("AND estado = 'ABIERTO'");
    expect(updateSql).not.toMatch(/\bcliente\s*=/i);
    expect(updateSql).not.toMatch(/\basunto\s*=/i);
    expect(updateSql).not.toMatch(/\btelefono\s*=/i);
    expect(updateSql).not.toMatch(/\bfecha_hora\s*=/i);
    expect(updateCall[1]).toEqual([950, 10]);
  });

  test("PUT /putagenda/:id rechaza cambiar tipo, enviar solo fecha o solo hora, o vaciar teléfono de COTIZACION", async () => {
    // Solo fecha sin hora -> 400 sin tocar BD
    const rSoloFecha = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ fecha: "2026-12-30" });
    expect(rSoloFecha.status).toBe(400);
    expect(mockPool.query).not.toHaveBeenCalled();

    // Cambiar tipo -> 400
    mockPool.query.mockResolvedValueOnce({
      rows: [{ id_agenda: 10, tipo: "CITA", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
      rowCount: 1,
    });
    const rTipo = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ tipo: "COTIZACION", cliente: "Nuevo" });
    expect(rTipo.status).toBe(400);

    // Vaciar teléfono en COTIZACION -> 400
    mockPool.query.mockResolvedValueOnce({
      rows: [{ id_agenda: 10, tipo: "COTIZACION", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
      rowCount: 1,
    });
    const rTel = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ telefono: "" });
    expect(rTel.status).toBe(400);
  });

  test("404 cuando el id no existe en editar, cerrar y reabrir", async () => {
    mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });

    const rPut = await request(app).put("/putagenda/999").set(AUTH_HEADER).send({ cliente: "Ana" });
    expect(rPut.status).toBe(404);

    const rCerrar = await request(app).post("/cerraragenda/999").set(AUTH_HEADER).send({ estado: "HECHO" });
    expect(rCerrar.status).toBe(404);

    const rReabrir = await request(app).post("/reabriragenda/999").set(AUTH_HEADER);
    expect(rReabrir.status).toBe(404);
  });

  test("COTIZACION sin monto no se puede cerrar como HECHO (400), pero sí cancelar (200)", async () => {
    // Intento cerrar como HECHO: UPDATE no afecta filas por condición de monto
    mockPool.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 12, tipo: "COTIZACION", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      });

    const resHecho = await request(app)
      .post("/cerraragenda/12")
      .set(AUTH_HEADER)
      .send({ estado: "HECHO" });

    expect(resHecho.status).toBe(400);
    expect(resHecho.body.error).toBe("Ponle precio antes de marcarla como avisada.");
    expect(sqlDe(mockPool.query.mock.calls[0][0])).toContain("monto IS NOT NULL");

    // Cancelar sí se permite
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({ rows: [{ id_agenda: 12 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaAgenda({ id_agenda: 12, monto: null, estado: "CANCELADO", nombre_usuario_cierre: "Admin Pruebas" })],
        rowCount: 1,
      });

    const resCancel = await request(app)
      .post("/cerraragenda/12")
      .set(AUTH_HEADER)
      .send({ estado: "CANCELADO" });

    expect(resCancel.status).toBe(200);
    expect(resCancel.body.Estado).toBe("CANCELADO");
  });

  test("409 cuando el UPDATE no afecta filas en editar, cerrar y reabrir (con y sin nombre)", async () => {
    // 1) Editar con carrera: SELECT vio ABIERTO pero UPDATE devolvió 0 filas porque alguien ya lo marcó hecho
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 30, tipo: "CITA", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 30, tipo: "CITA", estado: "HECHO", monto: null, nombre_usuario_cierre: "Ana López" }],
        rowCount: 1,
      });

    const resEditRace = await request(app)
      .put("/putagenda/30")
      .set(AUTH_HEADER)
      .send({ asunto: "Ajuste" });
    expect(resEditRace.status).toBe(409);
    expect(resEditRace.body.error).toBe("Ya estaba marcado como hecho por Ana López.");

    // 2) Cerrar ya cancelado sin nombre de usuario cierre
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 31, tipo: "PENDIENTE", estado: "CANCELADO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      });

    const resCerrarCancel = await request(app)
      .post("/cerraragenda/31")
      .set(AUTH_HEADER)
      .send({ estado: "HECHO" });
    expect(resCerrarCancel.status).toBe(409);
    expect(resCerrarCancel.body.error).toBe("Ya estaba cancelado.");

    // 3) Reabrir uno que ya estaba ABIERTO -> 409
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 })
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 32, tipo: "CITA", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      });

    const resReabrir = await request(app).post("/reabriragenda/32").set(AUTH_HEADER);
    expect(resReabrir.status).toBe(409);
    expect(sqlDe(mockPool.query.mock.calls[0][0])).toContain("estado <> 'ABIERTO'");
  });

  test("error inesperado de BD responde 500 sin texto interno y escribe en console.error", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPool.query.mockRejectedValueOnce(new Error("FATAL: password authentication failed for user postgres"));

    const res = await request(app).get("/getagenda").set(AUTH_HEADER);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "No se pudo completar la operación." });
    expect(JSON.stringify(res.body)).not.toContain("password");
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});

describe("Agenda: recordatorios", () => {
  test("el esquema agrega recordado_en al final de SENTENCIAS_ESQUEMA_AGENDA", () => {
    const ultima = SENTENCIAS_ESQUEMA_AGENDA[SENTENCIAS_ESQUEMA_AGENDA.length - 1];
    expect(ultima).toBe("ALTER TABLE agenda ADD COLUMN IF NOT EXISTS recordado_en TIMESTAMP");
  });

  test("armarAvisos devuelve arreglo vacío con 0 filas", () => {
    expect(armarAvisos([])).toEqual([]);
  });

  test("armarAvisos construye textos por tipo y ordena hasta 3 avisos por fecha_hora", () => {
    const avisos3 = armarAvisos([
      {
        id_agenda: 3,
        tipo: "PENDIENTE",
        fecha_hora: new Date("2026-12-29T23:00:00.000Z"),
        cliente: "Doña Tere",
        asunto: "Llevar duplicado de candado",
        monto: null,
      },
      {
        id_agenda: 1,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T22:40:00.000Z"),
        hora_local: "16:40",
        cliente: "Laura Mendoza",
        asunto: "Duplicado de llave",
        monto: null,
      },
      {
        id_agenda: 2,
        tipo: "COTIZACION",
        fecha_hora: new Date("2026-12-29T22:50:00.000Z"),
        cliente: "Sofía",
        asunto: "Control Nissan Versa",
        monto: null,
      },
    ]);

    expect(avisos3).toEqual([
      {
        titulo: "Cita a las 4:40 pm",
        cuerpo: "Laura Mendoza: Duplicado de llave",
      },
      {
        titulo: "Falta cotizar a Sofía",
        cuerpo: "Control Nissan Versa",
      },
      {
        titulo: "Pendiente con Doña Tere",
        cuerpo: "Llevar duplicado de candado",
      },
    ]);

    const cotizacionConMonto = armarAvisos([
      {
        id_agenda: 4,
        tipo: "COTIZACION",
        fecha_hora: new Date("2026-12-29T22:50:00.000Z"),
        cliente: "Juan",
        asunto: "Llave con chip Jetta",
        monto: "1450.00",
      },
    ]);

    expect(cotizacionConMonto).toEqual([
      {
        titulo: "Falta avisar a Juan",
        cuerpo: "Llave con chip Jetta",
      },
    ]);
  });

  test("armarAvisos formatea horas en 12 h incluyendo 00:05 y 12:00", () => {
    const conHoraLocal = armarAvisos([
      {
        id_agenda: 1,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T06:05:00.000Z"),
        hora_local: "00:05",
        cliente: "Ana",
        asunto: "Apertura nocturna",
      },
      {
        id_agenda: 2,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T18:00:00.000Z"),
        hora_local: "12:00",
        cliente: "Luis",
        asunto: "Cambio de chapa",
      },
    ]);

    expect(conHoraLocal[0].titulo).toBe("Cita a las 12:05 am");
    expect(conHoraLocal[1].titulo).toBe("Cita a las 12:00 pm");

    const sinHoraLocal = armarAvisos([
      {
        id_agenda: 3,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T06:05:00.000Z"),
        cliente: "Ana",
        asunto: "Apertura nocturna",
      },
      {
        id_agenda: 4,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T18:00:00.000Z"),
        cliente: "Luis",
        asunto: "Cambio de chapa",
      },
    ]);

    expect(sinHoraLocal[0].titulo).toBe("Cita a las 12:05 am");
    expect(sinHoraLocal[1].titulo).toBe("Cita a las 12:00 pm");
  });

  test("armarAvisos usa 'a la' cuando la hora de 12 h es 1 y 'a las' en 10, 11 y 12", () => {
    const una = armarAvisos([
      {
        id_agenda: 1,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T07:30:00.000Z"),
        hora_local: "01:30",
        cliente: "Ana",
        asunto: "Apertura de madrugada",
      },
      {
        id_agenda: 2,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T19:00:00.000Z"),
        hora_local: "13:00",
        cliente: "Pedro",
        asunto: "Duplicado de llave",
      },
    ]);

    expect(una[0].titulo).toBe("Cita a la 1:30 am");
    expect(una[1].titulo).toBe("Cita a la 1:00 pm");

    const diezOnceDoce = armarAvisos([
      {
        id_agenda: 3,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T16:00:00.000Z"),
        hora_local: "10:00",
        cliente: "Sofía",
        asunto: "Revisión de chapa",
      },
      {
        id_agenda: 4,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T17:00:00.000Z"),
        hora_local: "11:00",
        cliente: "Carlos",
        asunto: "Cambio de combinación",
      },
      {
        id_agenda: 5,
        tipo: "CITA",
        fecha_hora: new Date("2026-12-29T18:00:00.000Z"),
        hora_local: "12:00",
        cliente: "Luis",
        asunto: "Control automotriz",
      },
    ]);

    expect(diezOnceDoce[0].titulo).toBe("Cita a las 10:00 am");
    expect(diezOnceDoce[1].titulo).toBe("Cita a las 11:00 am");
    expect(diezOnceDoce[2].titulo).toBe("Cita a las 12:00 pm");
  });

  test("armarAvisos agrupa cuando hay 4 o más filas y omite la parte en 0", () => {
    const mixto = armarAvisos([
      { id_agenda: 1, tipo: "CITA", cliente: "A", asunto: "1" },
      { id_agenda: 2, tipo: "COTIZACION", cliente: "B", asunto: "2", monto: null },
      { id_agenda: 3, tipo: "COTIZACION", cliente: "C", asunto: "3", monto: 500 },
      { id_agenda: 4, tipo: "PENDIENTE", cliente: "D", asunto: "4" },
      { id_agenda: 5, tipo: "PENDIENTE", cliente: "E", asunto: "5" },
    ]);
    expect(mixto).toEqual([
      {
        titulo: "Agenda: 5 avisos",
        cuerpo: "Citas próximas: 1. Pendientes por atender: 4.",
      },
    ]);

    const soloCitas = armarAvisos([
      { id_agenda: 1, tipo: "CITA", cliente: "A", asunto: "1" },
      { id_agenda: 2, tipo: "CITA", cliente: "B", asunto: "2" },
      { id_agenda: 3, tipo: "CITA", cliente: "C", asunto: "3" },
      { id_agenda: 4, tipo: "CITA", cliente: "D", asunto: "4" },
    ]);
    expect(soloCitas).toEqual([
      {
        titulo: "Agenda: 4 avisos",
        cuerpo: "Citas próximas: 4.",
      },
    ]);

    const soloPendientes = armarAvisos([
      { id_agenda: 1, tipo: "PENDIENTE", cliente: "A", asunto: "1" },
      { id_agenda: 2, tipo: "COTIZACION", cliente: "B", asunto: "2", monto: null },
      { id_agenda: 3, tipo: "PENDIENTE", cliente: "C", asunto: "3" },
      { id_agenda: 4, tipo: "COTIZACION", cliente: "D", asunto: "4", monto: 200 },
    ]);
    expect(soloPendientes).toEqual([
      {
        titulo: "Agenda: 4 avisos",
        cuerpo: "Pendientes por atender: 4.",
      },
    ]);
  });

  test("tomarRecordatorios ejecuta un solo UPDATE condicionado a ABIERTO, recordado_en IS NULL y ventana de 30 minutos", async () => {
    expect(MINUTOS_ANTES_CITA).toBe(30);

    mockPool.query.mockResolvedValueOnce({
      rows: [
        {
          id_agenda: 8,
          tipo: "PENDIENTE",
          fecha_hora: new Date("2026-12-29T22:50:00.000Z"),
          hora_local: "16:50",
          cliente: "Doña Tere",
          asunto: "Entregar llaves",
          monto: null,
        },
        {
          id_agenda: 7,
          tipo: "CITA",
          fecha_hora: new Date("2026-12-29T22:40:00.000Z"),
          hora_local: "16:40",
          cliente: "Laura Mendoza",
          asunto: "Duplicado de llave",
          monto: null,
        },
      ],
      rowCount: 2,
    });

    const avisos = await tomarRecordatorios();

    expect(mockPool.query).toHaveBeenCalledTimes(1);
    const [sql, params] = mockPool.query.mock.calls[0];
    const textoSql = sqlDe(sql);
    expect(textoSql).toMatch(/UPDATE\s+agenda/i);
    expect(textoSql).toMatch(/SET\s+recordado_en\s*=\s*timezone\('UTC',\s*now\(\)\)/i);
    expect(textoSql).toMatch(/estado\s*=\s*'ABIERTO'/i);
    expect(textoSql).toMatch(/recordado_en\s+IS\s+NULL/i);
    expect(textoSql).toMatch(/tipo\s*=\s*'CITA'/i);
    expect(textoSql).toMatch(/fecha_hora\s*>\s*timezone\('UTC',\s*now\(\)\)/i);
    expect(textoSql).toMatch(/make_interval\(mins\s*=>\s*\$2\)/i);
    expect(textoSql).toMatch(/tipo\s+IN\s*\('COTIZACION',\s*'PENDIENTE'\)/i);
    expect(textoSql).toMatch(/fecha_hora\s*<=\s*timezone\('UTC',\s*now\(\)\)/i);
    expect(textoSql).toMatch(/RETURNING/i);
    expect(params[1]).toBe(30);

    expect(avisos).toEqual([
      {
        titulo: "Cita a las 4:40 pm",
        cuerpo: "Laura Mendoza: Duplicado de llave",
      },
      {
        titulo: "Pendiente con Doña Tere",
        cuerpo: "Entregar llaves",
      },
    ]);
  });

  test("PUT /putagenda/:id borra recordado_en al cambiar fecha y hora, y no lo menciona al editar solo monto", async () => {
    // 1) Editar fecha y hora -> pone recordado_en = NULL en el mismo UPDATE y no lo devuelve en la API
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 10, tipo: "CITA", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_agenda: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [
          crearFilaAgenda({
            id_agenda: 10,
            tipo: "CITA",
            fecha_local: "2026-12-30",
            hora_local: "11:15",
            monto: null,
          }),
        ],
        rowCount: 1,
      });

    const resFecha = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ fecha: "2026-12-30", hora: "11:15" });

    expect(resFecha.status).toBe(200);
    expect(resFecha.body).not.toHaveProperty("recordado_en");
    expect(resFecha.body).not.toHaveProperty("RecordadoEn");

    const updateFecha = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("UPDATE agenda"));
    expect(updateFecha).toBeDefined();
    expect(sqlDe(updateFecha[0])).toMatch(/fecha_hora\s*=/i);
    expect(sqlDe(updateFecha[0])).toMatch(/recordado_en\s*=\s*NULL/i);

    // 2) Editar solo monto -> no toca ni menciona recordado_en
    jest.clearAllMocks();
    mockPool.query
      .mockResolvedValueOnce({
        rows: [{ id_agenda: 10, tipo: "COTIZACION", estado: "ABIERTO", monto: null, nombre_usuario_cierre: null }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({ rows: [{ id_agenda: 10 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [crearFilaAgenda({ id_agenda: 10, monto: "1200.00" })],
        rowCount: 1,
      });

    const resMonto = await request(app)
      .put("/putagenda/10")
      .set(AUTH_HEADER)
      .send({ monto: 1200 });

    expect(resMonto.status).toBe(200);
    const updateMonto = mockPool.query.mock.calls.find(([sql]) => sqlDe(sql).includes("UPDATE agenda"));
    expect(updateMonto).toBeDefined();
    expect(sqlDe(updateMonto[0])).not.toMatch(/recordado_en/i);
  });
});
