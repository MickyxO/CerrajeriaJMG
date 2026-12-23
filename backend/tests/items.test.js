const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const express = require("express");
const { mockPool } = require("pg");
const itemsRoutes = require("../src/routes/items/items.routes");
const { validateCreateItem, validateUpdateItem, normalizeText, normalizeLocation } = require("../src/validators/items.validator");

// App de prueba aislada
const app = express();
app.use(express.json());
app.use("/", itemsRoutes);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Validador de Items - Reglas de Negocio y Sanitización", () => {
  test("Normalización de texto colapsa espacios dobles y aplica trim", () => {
    expect(normalizeText("   Carcasa   Honda    City   ")).toBe("Carcasa Honda City");
    expect(normalizeText("   ")).toBeNull();
    expect(normalizeText(null)).toBeNull();
  });

  test("Normalización de ubicación convierte a mayúsculas y limpia espacios", () => {
    expect(normalizeLocation("  b5  ")).toBe("B5");
    expect(normalizeLocation(" 10e  10f ")).toBe("10E 10F");
    expect(normalizeLocation("")).toBeNull();
  });

  test("Stock 0 no debe transformarse en 10 (Fix al bug de coerción)", () => {
    const item = validateCreateItem({
      Nombre: "Carcasa Prueba Stock Cero",
      IdCategoria: 64,
      PrecioVenta: 200,
      StockActual: 0,
      StockMinimo: 0,
      EsServicio: false,
    });

    expect(item.StockActual).toBe(0);
    expect(item.StockMinimo).toBe(0);
  });

  test("Servicio fuerza stock actual a 0, stock mínimo a 0 y alerta a false", () => {
    const servicio = validateCreateItem({
      Nombre: "Programación de Llave",
      IdCategoria: 66,
      PrecioVenta: 450,
      EsServicio: true,
      StockActual: 100, // Debe ignorarse
      StockMinimo: 50,  // Debe ignorarse
      AlertaStock: true, // Debe forzarse a false
    });

    expect(servicio.EsServicio).toBe(true);
    expect(servicio.StockActual).toBe(0);
    expect(servicio.StockMinimo).toBe(0);
    expect(servicio.AlertaStock).toBe(false);
  });

  test("Rechaza nombres vacíos o menores a 2 caracteres", () => {
    expect(() => {
      validateCreateItem({
        Nombre: "   ",
        IdCategoria: 1,
        PrecioVenta: 10,
      });
    }).toThrow("El nombre del producto o servicio es obligatorio.");

    expect(() => {
      validateCreateItem({
        Nombre: "A",
        IdCategoria: 1,
        PrecioVenta: 10,
      });
    }).toThrow("El nombre debe tener al menos 2 caracteres.");
  });

  test("Rechaza precios negativos", () => {
    expect(() => {
      validateCreateItem({
        Nombre: "Producto Valido",
        IdCategoria: 1,
        PrecioVenta: -15,
      });
    }).toThrow("El precio de venta no puede ser menor a 0.");
  });

  test("Al crear, CostoReferencia ausente, vacío, null o 0 se normaliza a null", () => {
    const base = { Nombre: "Llave Honda", IdCategoria: 1, PrecioVenta: 120 };

    expect(validateCreateItem({ ...base }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: null }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: "" }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: "   " }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: 0 }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: "0" }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: "0.00" }).CostoReferencia).toBeNull();
    expect(validateCreateItem({ ...base, CostoReferencia: 45.5 }).CostoReferencia).toBe(45.5);
    expect(validateCreateItem({ ...base, CostoReferencia: "45.50" }).CostoReferencia).toBe(45.5);
  });

  test("Al crear, CostoReferencia negativo o texto inválido lanza error", () => {
    const base = { Nombre: "Llave Honda", IdCategoria: 1, PrecioVenta: 120 };

    expect(() => validateCreateItem({ ...base, CostoReferencia: -5 })).toThrow(
      "El costo de referencia no puede ser menor a 0."
    );
    expect(() => validateCreateItem({ ...base, CostoReferencia: "abc" })).toThrow(
      "El costo de referencia debe ser un valor numérico válido."
    );
  });

  test("Al actualizar, CostoReferencia vacío, null o 0 pasa a null; ausente no se incluye; negativo o texto falla", () => {
    expect(validateUpdateItem({ Nombre: "Llave Actualizada" }).CostoReferencia).toBeUndefined();
    expect(validateUpdateItem({ CostoReferencia: null }).CostoReferencia).toBeNull();
    expect(validateUpdateItem({ CostoReferencia: "" }).CostoReferencia).toBeNull();
    expect(validateUpdateItem({ CostoReferencia: "   " }).CostoReferencia).toBeNull();
    expect(validateUpdateItem({ CostoReferencia: 0 }).CostoReferencia).toBeNull();
    expect(validateUpdateItem({ CostoReferencia: "0.00" }).CostoReferencia).toBeNull();
    expect(validateUpdateItem({ CostoReferencia: 45.5 }).CostoReferencia).toBe(45.5);
    expect(validateUpdateItem({ CostoReferencia: "45.50" }).CostoReferencia).toBe(45.5);

    expect(() => validateUpdateItem({ CostoReferencia: -1 })).toThrow(
      "El costo de referencia no puede ser menor a 0."
    );
    expect(() => validateUpdateItem({ CostoReferencia: "texto" })).toThrow(
      "El costo de referencia debe ser un valor numérico válido."
    );
  });

  test("Los demás campos numéricos conservan su comportamiento previo (parseNumber sin cambios)", () => {
    const creado = validateCreateItem({
      Nombre: "Forja Residencial",
      IdCategoria: 1,
      PrecioVenta: 0,
      StockActual: "",
      StockMinimo: "",
    });
    expect(creado.PrecioVenta).toBe(0);
    expect(creado.StockActual).toBe(0);
    expect(creado.StockMinimo).toBe(2);

    const actualizado = validateUpdateItem({
      PrecioVenta: 0,
      StockMinimo: "",
    });
    expect(actualizado.PrecioVenta).toBe(0);
    expect(actualizado.StockMinimo).toBe(0);
  });
});

describe("Endpoint GET /items/verificar-nombre", () => {
  test("Detecta producto existente sin importar mayúsculas o espacios múltiples", async () => {
    mockPool.query.mockImplementation(async (sql, params) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";
      if (sqlText.includes("LOWER(TRIM(REGEXP_REPLACE")) {
        return {
          rows: [
            {
              id_item: 407,
              nombre: "Carcasa Volkswagen Clasico Abatible 4 BTN",
              codigo_ubicacion: "B5",
              stock_actual: 23,
              precio_venta: 500,
              es_servicio: false,
              activo: true,
              nombre_categoria: "Carcasas",
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/items/verificar-nombre").set(AUTH_HEADER)
      .query({ nombre: "  carcasa   volkswagen  clasico   abatible 4 btn  " });

    expect(res.status).toBe(200);
    expect(res.body.existe).toBe(true);
    expect(res.body.item).toBeDefined();
    expect(res.body.item.IdItem).toBe(407);
    expect(res.body.item.CodigoUbicacion).toBe("B5");
  });

  test("Retorna existe: false para un nombre que no está en la base de datos", async () => {
    mockPool.query.mockImplementation(async () => {
      return { rows: [], rowCount: 0 };
    });

    const res = await request(app)
      .get("/items/verificar-nombre").set(AUTH_HEADER)
      .query({ nombre: "Nombre Producto Inexistente 999999" });

    expect(res.status).toBe(200);
    expect(res.body.existe).toBe(false);
    expect(res.body.item).toBeNull();
  });
});

describe("Endpoint GET /pos/catalogo - sin tope de artículos", () => {
  const filaArticulo = (n) => ({
    id_item: n,
    nombre: `Articulo ${n}`,
    id_categoria: 1,
    precio_venta: 10,
    es_servicio: false,
    stock_actual: 5,
    stock_minimo: 1,
    nombre_categoria: "Cat",
  });

  const montarMock = (total) => {
    const consultas = [];
    mockPool.query.mockImplementation(async (sql, params) => {
      const sqlText = typeof sql === "string" ? sql : sql?.text || "";
      consultas.push({ sqlText, params });
      if (sqlText.includes("FROM items i") && sqlText.includes("INNER JOIN categorias")) {
        return { rows: Array.from({ length: total }, (_, i) => filaArticulo(i + 1)), rowCount: total };
      }
      return { rows: [], rowCount: 0 };
    });
    return consultas;
  };

  test("Sin limit devuelve más de 1500 artículos y la consulta no lleva LIMIT", async () => {
    const consultas = montarMock(2200);
    const res = await request(app).get("/pos/catalogo").set(AUTH_HEADER);

    expect(res.status).toBe(200);
    expect(res.body.articulos).toHaveLength(2200);
    const consultaArticulos = consultas.find((c) => c.sqlText.includes("i.id_item_refaccion"));
    expect(consultaArticulos.sqlText).not.toMatch(/LIMIT/i);
  });

  test("Un limit explícito mayor a 1500 ya no se recorta a 1500", async () => {
    const consultas = montarMock(10);
    await request(app).get("/pos/catalogo").query({ limit: 3000 }).set(AUTH_HEADER);

    const consultaArticulos = consultas.find((c) => c.sqlText.includes("i.id_item_refaccion"));
    expect(consultaArticulos.sqlText).toMatch(/LIMIT/i);
    expect(consultaArticulos.params).toContain(3000);
  });
});
