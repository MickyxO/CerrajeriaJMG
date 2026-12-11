// Fachada de CajaService: conserva la API pública y reparte la lógica en módulos cohesivos.
// Los métodos se mezclan en el prototipo para conservar `this.metodo()` (y los spies de Jest).
const efectivo = require("./caja.efectivo");
const aperturaCierre = require("./caja.apertura-cierre");
const consultas = require("./caja.consultas");
const gastos = require("./caja.gastos");
const movimientos = require("./caja.movimientos");
const resumen = require("./caja.resumen");

class CajaService {}

Object.assign(
    CajaService.prototype,
    efectivo,
    aperturaCierre,
    consultas,
    gastos,
    movimientos,
    resumen
);

module.exports = new CajaService();
