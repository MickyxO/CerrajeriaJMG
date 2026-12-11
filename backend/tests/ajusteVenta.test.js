const { calcularAjusteVenta } = require("../src/utils/ajusteVenta");

const suma = (arr) => Math.round(arr.reduce((a, b) => a + b, 0) * 100) / 100;

describe("calcularAjusteVenta - reparto del ajuste del subtotal", () => {
  it("sin subtotal recibido: ajuste 0 y netos = importes", () => {
    const r = calcularAjusteVenta([{ importe: 100 }, { importe: 50 }], undefined);
    expect(r.ajuste).toBe(0);
    expect(r.subtotal).toBe(150);
    expect(r.subtotalesNetos).toEqual([100, 50]);
  });

  it("reparte proporcionalmente (descuento negativo)", () => {
    const r = calcularAjusteVenta([{ importe: 100 }, { importe: 300 }], 360);
    expect(r.sumaLineas).toBe(400);
    expect(r.ajuste).toBe(-40);
    expect(r.subtotalesNetos).toEqual([90, 270]);
  });

  it("reparte un ajuste positivo", () => {
    const r = calcularAjusteVenta([{ importe: 100 }, { importe: 100 }], 250);
    expect(r.ajuste).toBe(50);
    expect(r.subtotalesNetos).toEqual([125, 125]);
  });

  it("la última línea con importe > 0 absorbe los centavos de redondeo", () => {
    const r = calcularAjusteVenta([{ importe: 10 }, { importe: 10 }, { importe: 10 }], 40);
    expect(r.ajuste).toBe(10);
    expect(suma(r.subtotalesNetos)).toBe(40);
    expect(r.subtotalesNetos[0]).toBe(13.33);
    expect(r.subtotalesNetos[1]).toBe(13.33);
    expect(r.subtotalesNetos[2]).toBe(13.34);
  });

  it("las líneas de $0 (refacciones) reciben 0 y no participan", () => {
    const r = calcularAjusteVenta([{ importe: 200, esServicio: true }, { importe: 0 }, { importe: 100 }], 270);
    expect(r.subtotalesNetos[1]).toBe(0);
    expect(suma(r.subtotalesNetos)).toBe(270);
    expect(r.subtotalesNetos).toEqual([180, 0, 90]);
  });

  it("la última línea $0 no absorbe el redondeo aunque sea la última", () => {
    const r = calcularAjusteVenta([{ importe: 10 }, { importe: 10 }, { importe: 0 }], 20.01);
    expect(r.subtotalesNetos[2]).toBe(0);
    expect(suma(r.subtotalesNetos)).toBe(20.01);
  });

  it("todo en $0 con ajuste positivo: se reparte entre los servicios", () => {
    const r = calcularAjusteVenta(
      [{ importe: 0, esServicio: false }, { importe: 0, esServicio: true }, { importe: 0, esServicio: true }],
      100.01
    );
    expect(r.ajuste).toBe(100.01);
    expect(r.subtotalesNetos[0]).toBe(0);
    expect(suma(r.subtotalesNetos)).toBe(100.01);
    expect(r.subtotalesNetos[1]).toBe(50);
    expect(r.subtotalesNetos[2]).toBe(50.01);
  });

  it("todo en $0 sin servicios: todo a la primera línea", () => {
    const r = calcularAjusteVenta([{ importe: 0, esServicio: false }, { importe: 0, esServicio: false }], 80);
    expect(r.subtotalesNetos).toEqual([80, 0]);
  });

  it("todo en $0 y subtotal 0: sin ajuste", () => {
    const r = calcularAjusteVenta([{ importe: 0 }], 0);
    expect(r.ajuste).toBe(0);
    expect(r.subtotalesNetos).toEqual([0]);
  });
});
