const request = require("supertest");
const express = require("express");
const { mockPool, mockClient } = require("pg");
const { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO, mockSesion } = require("./helpers/auth");
const {
    digitoVerificadorEan13,
    generarCodigoInterno,
    idDeCodigoInterno,
} = require("../src/utils/codigoInterno");
const SesionService = require("../src/services/auth/sesion.service");
const itemsRoutes = require("../src/routes/items/items.routes");

const app = express();
app.use(express.json());
app.use("/", itemsRoutes);

let sesionSpy;

beforeEach(() => {
    jest.clearAllMocks();
    sesionSpy = mockSesion(USUARIO_ADMIN);
    mockPool.connect.mockResolvedValue(mockClient);
    mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
    mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 });
    mockClient.release.mockResolvedValue();
});

afterEach(() => {
    if (sesionSpy) sesionSpy.mockRestore();
    jest.restoreAllMocks();
});

describe("Utilidad codigoInterno (EAN-13)", () => {
    test("digitoVerificadorEan13 calcula exactamente los vectores conocidos", () => {
        expect(digitoVerificadorEan13("750123456789")).toBe(3);
        expect(digitoVerificadorEan13("400638133393")).toBe(1);
    });

    test("generarCodigoInterno produce 13 dígitos e idDeCodigoInterno recupera el id", () => {
        const codigo = generarCodigoInterno(459);
        expect(codigo).toHaveLength(13);
        expect(codigo.startsWith("200000000459")).toBe(true);
        expect(idDeCodigoInterno(codigo)).toBe(459);

        const codigo1 = generarCodigoInterno(1);
        expect(codigo1).toHaveLength(13);
        expect(idDeCodigoInterno(codigo1)).toBe(1);
    });

    test("idDeCodigoInterno devuelve null con un dígito alterado o formato inválido", () => {
        const valido = generarCodigoInterno(459);
        const ultimo = Number(valido[12]);
        const alterado = valido.slice(0, 12) + String((ultimo + 1) % 10);
        expect(idDeCodigoInterno(alterado)).toBeNull();

        // Alterar dígito intermedio manteniendo prefijo 20
        const digitoMedio = valido[11] === "9" ? "8" : "9";
        const medioAlterado = valido.slice(0, 11) + digitoMedio + valido[12];
        expect(idDeCodigoInterno(medioAlterado)).toBeNull();

        // Prefijo distinto de 20
        expect(idDeCodigoInterno("7501234567893")).toBeNull();

        // Id cero aunque verificador cuadre (200000000000 + verificador)
        const vCero = digitoVerificadorEan13("200000000000");
        expect(idDeCodigoInterno(`200000000000${vCero}`)).toBeNull();

        expect(idDeCodigoInterno("")).toBeNull();
        expect(idDeCodigoInterno(null)).toBeNull();
        expect(idDeCodigoInterno(2000000004590)).toBeNull();
    });

    test("generarCodigoInterno rechaza ids no enteros, <= 0 o > 10 dígitos", () => {
        expect(() => generarCodigoInterno(0)).toThrow();
        expect(() => generarCodigoInterno(-5)).toThrow();
        expect(() => generarCodigoInterno(1.5)).toThrow();
        expect(() => generarCodigoInterno("459")).toThrow();
        expect(() => generarCodigoInterno(10000000000)).toThrow();
    });
});

describe("POST /generarcodigosbarras - autenticación, roles y validaciones", () => {
    test("Sin sesión devuelve 401", async () => {
        const res = await request(app).post("/generarcodigosbarras").send({ idsItems: [1] });
        expect(res.status).toBe(401);
    });

    test("todos: true devuelve 200 a empleado, admin y administrador", async () => {
        sesionSpy.mockRestore();
        sesionSpy = mockSesion(USUARIO_EMPLEADO);

        const resEmp = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ todos: true });
        expect(resEmp.status).toBe(200);
        expect(resEmp.body).toEqual({ generados: [], omitidos: [] });

        // Con rol "admin"
        sesionSpy.mockRestore();
        sesionSpy = mockSesion(USUARIO_ADMIN);
        const resAdmin = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ todos: true });
        expect(resAdmin.status).toBe(200);
        expect(resAdmin.body).toEqual({ generados: [], omitidos: [] });

        // Con rol "administrador"
        sesionSpy.mockRestore();
        sesionSpy = jest.spyOn(SesionService, "validar").mockResolvedValue({
            ...USUARIO_ADMIN,
            rol: "administrador",
        });
        const resAdministrador = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ todos: true });
        expect(resAdministrador.status).toBe(200);
    });

    test("Entradas inválidas devuelven 400", async () => {
        const casosInvalidos = [
            {},
            { idsItems: [] },
            { idsItems: [1, 1] },
            { idsItems: [0] },
            { idsItems: [-2] },
            { idsItems: [1.5] },
            { idsItems: ["1"] },
            { idsItems: [2147483648] },
            { idsItems: Array.from({ length: 1001 }, (_, i) => i + 1) },
            { idsItems: [1], todos: true },
            { todos: false },
            { todos: "true" },
        ];

        for (const payload of casosInvalidos) {
            const res = await request(app)
                .post("/generarcodigosbarras")
                .set(AUTH_HEADER)
                .send(payload);
            expect(res.status).toBe(400);
        }
    });
});

describe("POST /generarcodigosbarras - lógica transaccional y reglas de negocio", () => {
    test("Empleado puede generar por idsItems; nunca reemplaza existente, ni asigna a servicios o inactivos", async () => {
        sesionSpy.mockRestore();
        sesionSpy = mockSesion(USUARIO_EMPLEADO);

        const codigo459 = generarCodigoInterno(459);
        const codigo12 = generarCodigoInterno(12);
        const consultasClient = [];

        mockClient.query.mockImplementation(async (sql, params) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            consultasClient.push({ text, params });

            if (text.includes("WHERE id_item = ANY($1::int[])")) {
                return {
                    rows: [
                        { id_item: 10, activo: true, es_servicio: false, codigo_barras: "7501234567893" }, // ya tiene código
                        { id_item: 11, activo: false, es_servicio: false, codigo_barras: null }, // inactivo
                        { id_item: 12, activo: true, es_servicio: false, codigo_barras: null }, // elegible
                        { id_item: 13, activo: true, es_servicio: true, codigo_barras: null }, // servicio
                        { id_item: 459, activo: true, es_servicio: false, codigo_barras: null }, // elegible pero ocupado
                    ],
                    rowCount: 5,
                };
            }

            if (text.includes("WHERE codigo_barras = ANY($1::text[])")) {
                return {
                    rows: [{ id_item: 999, codigo_barras: codigo459 }],
                    rowCount: 1,
                };
            }

            if (text.includes("UPDATE items AS i")) {
                return {
                    rows: [{ id_item: 12, codigo_barras: codigo12 }],
                    rowCount: 1,
                };
            }

            return { rows: [], rowCount: 0 };
        });

        const res = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ idsItems: [10, 11, 12, 13, 459, 9999] });

        expect(res.status).toBe(200);
        expect(res.body.generados).toEqual([{ IdItem: 12, CodigoBarras: codigo12 }]);
        expect(res.body.omitidos).toEqual([
            { IdItem: 10, Motivo: "ya tiene código" },
            { IdItem: 11, Motivo: "inactivo" },
            { IdItem: 13, Motivo: "es servicio" },
            { IdItem: 9999, Motivo: "no existe" },
            { IdItem: 459, Motivo: "código ocupado por otro artículo" },
        ]);

        const updateCall = consultasClient.find((c) => c.text.includes("UPDATE items AS i"));
        expect(updateCall).toBeDefined();
        expect(updateCall.text).toMatch(/unnest/i);
        expect(updateCall.text).toMatch(/i\.codigo_barras IS NULL OR TRIM\(i\.codigo_barras\) = ''/i);
        expect(updateCall.params).toEqual([[12], [codigo12]]);

        expect(consultasClient.some((c) => c.text === "BEGIN")).toBe(true);
        expect(consultasClient.some((c) => c.text === "COMMIT")).toBe(true);
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });

    test("Repetir la llamada cuando ya tiene código no ejecuta UPDATE y es idempotente", async () => {
        const codigo12 = generarCodigoInterno(12);
        const consultasClient = [];

        mockClient.query.mockImplementation(async (sql) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            consultasClient.push(text);
            if (text.includes("WHERE id_item = ANY($1::int[])")) {
                return {
                    rows: [{ id_item: 12, activo: true, es_servicio: false, codigo_barras: codigo12 }],
                    rowCount: 1,
                };
            }
            return { rows: [], rowCount: 0 };
        });

        const res = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ idsItems: [12] });

        expect(res.status).toBe(200);
        expect(res.body.generados).toEqual([]);
        expect(res.body.omitidos).toEqual([{ IdItem: 12, Motivo: "ya tiene código" }]);
        expect(consultasClient.some((t) => t.includes("UPDATE items"))).toBe(false);
    });

    test("Error en el UPDATE ejecuta ROLLBACK y libera la conexión", async () => {
        const consultasClient = [];

        mockClient.query.mockImplementation(async (sql) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            consultasClient.push(text);
            if (text.includes("WHERE id_item = ANY($1::int[])")) {
                return {
                    rows: [{ id_item: 50, activo: true, es_servicio: false, codigo_barras: null }],
                    rowCount: 1,
                };
            }
            if (text.includes("WHERE codigo_barras = ANY($1::text[])")) {
                return { rows: [], rowCount: 0 };
            }
            if (text.includes("UPDATE items AS i")) {
                throw new Error("fallo simulado de escritura en BD");
            }
            return { rows: [], rowCount: 0 };
        });

        const res = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ idsItems: [50] });

        expect(res.status).toBe(500);
        expect(consultasClient).toContain("BEGIN");
        expect(consultasClient).toContain("ROLLBACK");
        expect(consultasClient).not.toContain("COMMIT");
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });

    test("Error 23505 en el UPDATE ejecuta ROLLBACK, libera la conexión y responde 409 en español", async () => {
        const consultasClient = [];

        mockClient.query.mockImplementation(async (sql) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            consultasClient.push(text);
            if (text.includes("WHERE id_item = ANY($1::int[])")) {
                return {
                    rows: [{ id_item: 51, activo: true, es_servicio: false, codigo_barras: null }],
                    rowCount: 1,
                };
            }
            if (text.includes("WHERE codigo_barras = ANY($1::text[])")) {
                return { rows: [], rowCount: 0 };
            }
            if (text.includes("UPDATE items AS i")) {
                const err = new Error("duplicate key value violates unique constraint ux_items_codigo_barras");
                err.code = "23505";
                throw err;
            }
            return { rows: [], rowCount: 0 };
        });

        const res = await request(app)
            .post("/generarcodigosbarras")
            .set(AUTH_HEADER)
            .send({ idsItems: [51] });

        expect(res.status).toBe(409);
        expect(res.body.error).toMatch(/código/i);
        expect(consultasClient).toContain("BEGIN");
        expect(consultasClient).toContain("ROLLBACK");
        expect(consultasClient).not.toContain("COMMIT");
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });
});

describe("Alta y edición de items con códigos internos", () => {
    const baseItem = {
        Nombre: "Llave Virgen Prueba",
        IdCategoria: 1,
        PrecioVenta: 85,
        EsServicio: false,
        StockActual: 10,
        StockMinimo: 2,
    };

    function stubPoolParaAlta(insertId = 77) {
        mockPool.query.mockImplementation(async (sql) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            if (text.includes("LOWER(TRIM(REGEXP_REPLACE")) {
                return { rows: [], rowCount: 0 };
            }
            if (text.includes("FROM categorias WHERE id_categoria")) {
                return { rows: [{ "?column?": 1 }], rowCount: 1 };
            }
            if (text.includes("INSERT INTO items")) {
                return { rows: [{ id_item: insertId }], rowCount: 1 };
            }
            return { rows: [], rowCount: 0 };
        });
    }

    test("Alta de producto físico sin código asigna su código interno tras el INSERT", async () => {
        stubPoolParaAlta(77);
        const codigo77 = generarCodigoInterno(77);
        const consultasClient = [];

        mockClient.query.mockImplementation(async (sql, params) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            consultasClient.push({ text, params });
            if (text.includes("WHERE id_item = ANY($1::int[])")) {
                return {
                    rows: [{ id_item: 77, activo: true, es_servicio: false, codigo_barras: null }],
                    rowCount: 1,
                };
            }
            if (text.includes("WHERE codigo_barras = ANY($1::text[])")) {
                return { rows: [], rowCount: 0 };
            }
            if (text.includes("UPDATE items AS i")) {
                return { rows: [{ id_item: 77, codigo_barras: codigo77 }], rowCount: 1 };
            }
            return { rows: [], rowCount: 0 };
        });

        const res = await request(app).post("/postitem").set(AUTH_HEADER).send(baseItem);

        expect(res.status).toBe(201);
        expect(res.body.insertId).toBe(77);
        const updateCall = consultasClient.find((c) => c.text.includes("UPDATE items AS i"));
        expect(updateCall).toBeDefined();
        expect(updateCall.params).toEqual([[77], [codigo77]]);
    });

    test("Alta de producto físico con código de fabricante lo respeta y no genera código interno", async () => {
        stubPoolParaAlta(78);

        const res = await request(app)
            .post("/postitem")
            .set(AUTH_HEADER)
            .send({ ...baseItem, Nombre: "Llave Con Codigo Fab", CodigoBarras: "7501234567893" });

        expect(res.status).toBe(201);
        expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("Alta de servicio queda sin código y no intenta asignar código interno", async () => {
        stubPoolParaAlta(79);

        const res = await request(app)
            .post("/postitem")
            .set(AUTH_HEADER)
            .send({ ...baseItem, Nombre: "Corte de Llave", EsServicio: true });

        expect(res.status).toBe(201);
        expect(mockPool.connect).not.toHaveBeenCalled();
    });

    test("Alta de producto físico responde 201 aunque falle la asignación de código interno", async () => {
        stubPoolParaAlta(80);
        const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        mockPool.connect.mockRejectedValue(new Error("Falla al asignar código"));

        const res = await request(app)
            .post("/postitem")
            .set(AUTH_HEADER)
            .send({ ...baseItem, Nombre: "Llave Resiliente" });

        expect(res.status).toBe(201);
        expect(res.body.insertId).toBe(80);
        expect(consoleSpy).toHaveBeenCalled();
    });

    test("Guardar a mano un código interno en alta o el de otro artículo al editar da 409; reenviar el propio funciona", async () => {
        const codigoOtro = generarCodigoInterno(459);

        const resAlta = await request(app)
            .post("/postitem")
            .set(AUTH_HEADER)
            .send({ ...baseItem, Nombre: "Intento Codigo Interno", CodigoBarras: codigoOtro });
        expect(resAlta.status).toBe(409);

        const resEditAjeno = await request(app)
            .put("/putitem/10")
            .set(AUTH_HEADER)
            .send({ CodigoBarras: codigoOtro });
        expect(resEditAjeno.status).toBe(409);

        mockPool.query.mockImplementation(async (sql) => {
            const text = typeof sql === "string" ? sql : sql?.text || "";
            if (text.includes("UPDATE items SET")) {
                return {
                    rowCount: 1,
                    rows: [
                        {
                            id_item: 459,
                            nombre: "Llave 459",
                            id_categoria: 1,
                            precio_venta: 100,
                            es_servicio: false,
                            stock_actual: 5,
                            stock_minimo: 2,
                            activo: true,
                            codigo_barras: codigoOtro,
                        },
                    ],
                };
            }
            return { rows: [], rowCount: 0 };
        });

        const resEditPropio = await request(app)
            .put("/putitem/459")
            .set(AUTH_HEADER)
            .send({ CodigoBarras: codigoOtro });
        expect(resEditPropio.status).toBe(200);
        expect(resEditPropio.body.result.CodigoBarras).toBe(codigoOtro);
    });
});
