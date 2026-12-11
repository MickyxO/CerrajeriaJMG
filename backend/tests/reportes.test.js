const request = require("supertest");
const { AUTH_HEADER, mockSesion } = require("./helpers/auth");

mockSesion();
const app = require("../src/index");
const pool = require("../src/config/db");

describe("GET /reportes/stock-estancado - Reporte de Inventario con Menos Movimiento", () => {
  it("Debe devolver productos con stock estancado, cálculo de capital y rotación", async () => {
    const res = await request(app).get("/reportes/stock-estancado?limit=5").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("resumenFinanciero");
    expect(res.body.resumenFinanciero).toHaveProperty("totalCapitalEstancado");
    expect(res.body.resumenFinanciero).toHaveProperty("totalUnidadesEstancadas");

    if (res.body.data.length > 0) {
      const item = res.body.data[0];
      expect(item).toHaveProperty("producto");
      expect(item).toHaveProperty("categoria");
      expect(item).toHaveProperty("stock_actual");
      expect(item).toHaveProperty("capital_estancado");
      expect(item).toHaveProperty("dias_sin_rotacion");
      // Debe ser un número como string o el string 'Nunca'
      expect(typeof item.dias_sin_rotacion).toBe("string");
    }
  });

  it("Debe responder correctamente al filtrar por minDias", async () => {
    const res = await request(app).get("/reportes/stock-estancado?minDias=30&limit=5").set(AUTH_HEADER);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

