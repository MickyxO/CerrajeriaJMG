// Subtotal editable como ajuste explícito.
//
// El cajero puede cambiar el subtotal global de la venta. La diferencia contra la suma de las líneas
// (Σ precio_unitario × cantidad) se guarda como `ajuste` (+ o −) y se reparte entre las líneas
// (detalle_ventas.subtotal_neto) para que los reportes por producto cuadren con el subtotal de la venta.
//
// Todo el cálculo se hace en centavos enteros para evitar errores de punto flotante.

const aCentavos = (n) => Math.round((Number(n) + Number.EPSILON) * 100);
const aPesos = (c) => c / 100;
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// lineas: [{ importe, esServicio }]  (importe = precio_unitario × cantidad de la línea)
// subtotalRecibido: subtotal final de la venta (null/undefined => se usa la suma de líneas, ajuste 0)
// Devuelve { sumaLineas, subtotal, ajuste, subtotalesNetos } (montos en pesos, 2 decimales).
//
// Reparto: neto = importe + parte proporcional del ajuste según el importe de la línea. Las líneas de $0
// reciben 0; la última línea con importe > 0 absorbe los centavos de redondeo, de modo que
// Σ netos = subtotal exacto. Si todas las líneas son $0 y hay ajuste, se reparte en partes iguales entre
// las líneas de servicio (o, si no hay servicios, todo en la primera línea).
function calcularAjusteVenta(lineas, subtotalRecibido) {
    const importesC = lineas.map((l) => aCentavos(l.importe));
    const sumaC = importesC.reduce((a, b) => a + b, 0);

    const hayRecibido =
        subtotalRecibido !== undefined &&
        subtotalRecibido !== null &&
        subtotalRecibido !== "" &&
        Number.isFinite(Number(subtotalRecibido));
    const subtotalC = hayRecibido ? aCentavos(subtotalRecibido) : sumaC;
    const ajusteC = subtotalC - sumaC;

    const netosC = [...importesC];

    if (ajusteC !== 0 && lineas.length > 0) {
        const indicesPositivos = importesC.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0);

        if (indicesPositivos.length > 0) {
            // Reparto proporcional al importe; la última línea con importe > 0 absorbe el redondeo.
            let repartidoC = 0;
            indicesPositivos.forEach((i, pos) => {
                const esUltima = pos === indicesPositivos.length - 1;
                const parteC = esUltima ? ajusteC - repartidoC : Math.round((ajusteC * importesC[i]) / sumaC);
                repartidoC += parteC;
                netosC[i] = importesC[i] + parteC;
            });
        } else {
            // Todas las líneas valen $0: el ajuste (positivo) va a los servicios, o a la primera línea.
            let destinos = lineas.map((l, i) => (l.esServicio ? i : -1)).filter((i) => i >= 0);
            if (destinos.length === 0) destinos = [0];
            const baseC = Math.trunc(ajusteC / destinos.length);
            let repartidoC = 0;
            destinos.forEach((i, pos) => {
                const esUltima = pos === destinos.length - 1;
                const parteC = esUltima ? ajusteC - repartidoC : baseC;
                repartidoC += parteC;
                netosC[i] = parteC;
            });
        }
    }

    return {
        sumaLineas: aPesos(sumaC),
        subtotal: aPesos(subtotalC),
        ajuste: aPesos(ajusteC),
        subtotalesNetos: netosC.map(aPesos),
    };
}

module.exports = { calcularAjusteVenta, round2 };
