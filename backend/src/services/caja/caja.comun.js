const BUSINESS_TZ = process.env.DB_TIMEZONE || process.env.APP_TIMEZONE || 'America/Mexico_City';

function toIsoDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    const raw = String(value);
    const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
}

// El frontend reconoce el código CAJA_CERRADA y pide abrir la caja con su fondo inicial.
function errorCajaCerrada() {
    const err = new Error("La caja está cerrada. Ábrela con su fondo inicial para continuar.");
    err.status = 409;
    err.codigo = "CAJA_CERRADA";
    return err;
}

module.exports = { BUSINESS_TZ, errorCajaCerrada, toIsoDate };
