export function nombreMes(clave) {
  const [anio, mes] = String(clave || "").split("-").map(Number);
  if (!anio || !mes) return "-";
  const texto = new Date(anio, mes - 1, 1).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Conceptos que se comparan entre meses. `masEsMejor` decide el color de la diferencia.
export const CONCEPTOS_COMPARACION = [
  { clave: "ventas", nombre: "Ventas", dinero: true, masEsMejor: true },
  { clave: "tickets", nombre: "Tickets", dinero: false, masEsMejor: true },
  { clave: "ticketPromedio", nombre: "Venta promedio por ticket", dinero: true, masEsMejor: true },
  { clave: "devoluciones", nombre: "Devoluciones", dinero: true, masEsMejor: false },
  { clave: "gastos", nombre: "Gastos de caja", dinero: true, masEsMejor: false },
  { clave: "ventasMenosGastos", nombre: "Ventas menos gastos", dinero: true, masEsMejor: true },
];

/** Diferencia de A respecto a B. `porcentaje` es null cuando B no sirve de base (cero o negativo). */
export function calcularDiferencia(valorA, valorB) {
  const a = Number(valorA) || 0;
  const b = Number(valorB) || 0;
  const diferencia = Math.round((a - b) * 100) / 100;
  return { diferencia, porcentaje: b > 0 ? (diferencia / b) * 100 : null };
}

export function textoPeriodoComparado(datos) {
  if (!datos) return "";
  if (!datos.diaCorte) return "Meses completos";
  return `Del 1 al ${datos.diaCorte} de cada mes`;
}
