/**
 * Utilidades puras para códigos de barras internos en formato EAN-13.
 * Estructura: "20" + id_item (10 dígitos con ceros a la izquierda) + dígito verificador.
 */

const PREFIJO_INTERNO = "20";
const MAX_ID_ITEM = 9999999999; // 10 dígitos máximo

/**
 * Calcula el dígito verificador estándar EAN-13 para una cadena de 12 dígitos.
 * @param {string} doceDigitos
 * @returns {number} Entero del 0 al 9
 */
function digitoVerificadorEan13(doceDigitos) {
    if (typeof doceDigitos !== "string" || !/^\d{12}$/.test(doceDigitos)) {
        throw new Error("Se requieren exactamente 12 dígitos numéricos para calcular el verificador EAN-13.");
    }

    let suma = 0;
    for (let i = 0; i < 12; i++) {
        const digito = Number(doceDigitos[i]);
        suma += digito * (i % 2 === 0 ? 1 : 3);
    }

    return (10 - (suma % 10)) % 10;
}

/**
 * Genera el código interno EAN-13 (13 dígitos) correspondiente a un id de artículo.
 * @param {number} idItem
 * @returns {string}
 */
function generarCodigoInterno(idItem) {
    if (typeof idItem !== "number" || !Number.isInteger(idItem) || idItem <= 0 || idItem > MAX_ID_ITEM) {
        throw new Error(`El id del artículo debe ser un entero positivo entre 1 y ${MAX_ID_ITEM}.`);
    }

    const base = PREFIJO_INTERNO + String(idItem).padStart(10, "0");
    return `${base}${digitoVerificadorEan13(base)}`;
}

/**
 * Extrae el id de artículo si el código es un código interno bien formado con verificador válido.
 * En caso contrario devuelve null.
 * @param {string} codigo
 * @returns {number|null}
 */
function idDeCodigoInterno(codigo) {
    if (typeof codigo !== "string" || !/^20\d{11}$/.test(codigo)) {
        return null;
    }

    const base = codigo.slice(0, 12);
    const verificadorEsperado = digitoVerificadorEan13(base);
    if (Number(codigo[12]) !== verificadorEsperado) {
        return null;
    }

    const id = Number(codigo.slice(2, 12));
    if (!Number.isInteger(id) || id <= 0) {
        return null;
    }

    return id;
}

module.exports = {
    PREFIJO_INTERNO,
    MAX_ID_ITEM,
    digitoVerificadorEan13,
    generarCodigoInterno,
    idDeCodigoInterno,
};
