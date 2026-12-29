const {
  MAX_INTEGER,
  MAX_CLIENTE,
  crearError,
  validarId,
  validarTelefono,
} = require("./agenda.validator");

const MAX_DESCRIPCION = 200;
const MAX_NOTA = 200;
const MAX_CANTIDAD = 9999;

const ESTADOS_API = new Set(["PENDIENTE", "COMPRADO", "RECIBIDO", "CANCELADO"]);

function tienePropiedad(obj, clave) {
  return Object.prototype.hasOwnProperty.call(obj, clave) && obj[clave] !== undefined;
}

function validarEnteroEnRango(valor, min, max, mensajeError) {
  if (typeof valor === "boolean" || valor === null || valor === undefined) {
    throw crearError(mensajeError);
  }
  if (typeof valor === "string") {
    const limpio = valor.trim();
    if (!/^\d+$/.test(limpio)) {
      throw crearError(mensajeError);
    }
    const n = Number(limpio);
    if (!Number.isSafeInteger(n) || n < min || n > max) {
      throw crearError(mensajeError);
    }
    return n;
  }
  if (typeof valor === "number") {
    if (!Number.isInteger(valor) || valor < min || valor > max) {
      throw crearError(mensajeError);
    }
    return valor;
  }
  throw crearError(mensajeError);
}

function validarIdCompra(valor) {
  return validarId(valor);
}

function validarIdItem(valor) {
  return validarEnteroEnRango(valor, 1, MAX_INTEGER, "El identificador del artículo no es válido.");
}

function validarCantidad(valor, { porDefecto } = {}) {
  if ((valor === undefined || valor === null) && porDefecto !== undefined) {
    return porDefecto;
  }
  return validarEnteroEnRango(
    valor,
    1,
    MAX_CANTIDAD,
    `La cantidad debe ser un número entero entre 1 y ${MAX_CANTIDAD}.`
  );
}

function validarDescripcion(valor) {
  if (typeof valor !== "string") {
    throw crearError("Escribe qué hace falta.");
  }
  const limpio = valor.trim();
  if (!limpio) {
    throw crearError("Escribe qué hace falta.");
  }
  if (limpio.length > MAX_DESCRIPCION) {
    throw crearError(`La descripción no puede superar ${MAX_DESCRIPCION} caracteres.`);
  }
  return limpio;
}

function validarTextoOpcional(valor, maxLen, nombreCampo) {
  if (valor === undefined || valor === null) {
    return null;
  }
  if (typeof valor !== "string") {
    throw crearError(`${nombreCampo} no es válido.`);
  }
  const limpio = valor.trim();
  if (!limpio) {
    return null;
  }
  if (limpio.length > maxLen) {
    throw crearError(`${nombreCampo} no puede superar ${maxLen} caracteres.`);
  }
  return limpio;
}

function validarNota(valor) {
  return validarTextoOpcional(valor, MAX_NOTA, "La nota");
}

function validarClienteOpcional(valor) {
  return validarTextoOpcional(valor, MAX_CLIENTE, "El nombre del cliente");
}

function validarEstadoCompra(valor) {
  if (typeof valor !== "string") {
    throw crearError("El estado debe ser PENDIENTE, COMPRADO, RECIBIDO o CANCELADO.");
  }
  const limpio = valor.trim().toUpperCase();
  if (!ESTADOS_API.has(limpio)) {
    throw crearError("El estado debe ser PENDIENTE, COMPRADO, RECIBIDO o CANCELADO.");
  }
  return limpio;
}

function validarCrearCompra(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw crearError("Los datos enviados no son válidos.");
  }

  const tieneIdItem =
    tienePropiedad(body, "idItem") && body.idItem !== null && body.idItem !== "";
  const tieneDescripcion =
    tienePropiedad(body, "descripcion") && body.descripcion !== null && body.descripcion !== "";

  if (tieneIdItem && tieneDescripcion) {
    throw crearError("Envía solo idItem o descripcion, no ambos.");
  }
  if (!tieneIdItem && !tieneDescripcion) {
    throw crearError("Indica una pieza del catálogo o escribe qué hace falta.");
  }

  const idItem = tieneIdItem ? validarIdItem(body.idItem) : null;
  const descripcion = tieneDescripcion ? validarDescripcion(body.descripcion) : null;
  const cantidad = validarCantidad(body.cantidad, { porDefecto: 1 });
  const nota = validarNota(body.nota);
  const cliente = validarClienteOpcional(body.cliente);
  const telefono = validarTelefono(body.telefono, { obligatorio: false });

  if (telefono && !cliente) {
    throw crearError("Escribe el nombre del cliente.");
  }

  return {
    idItem,
    descripcion,
    cantidad,
    nota,
    cliente,
    telefono,
  };
}

function validarSintaxisEdicionCompra(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw crearError("Los datos enviados no son válidos.");
  }

  if (tienePropiedad(body, "descripcion")) {
    validarDescripcion(body.descripcion);
  }
  if (tienePropiedad(body, "cantidad")) {
    validarCantidad(body.cantidad);
  }
  if (tienePropiedad(body, "nota")) {
    validarNota(body.nota);
  }
  if (tienePropiedad(body, "cliente")) {
    validarClienteOpcional(body.cliente);
  }
  if (tienePropiedad(body, "telefono")) {
    validarTelefono(body.telefono, { obligatorio: false });
  }
}

function validarEditarCompra(body, actual) {
  validarSintaxisEdicionCompra(body);

  const esDelCatalogo = actual && actual.id_item !== null && actual.id_item !== undefined;
  if (tienePropiedad(body, "descripcion") && esDelCatalogo) {
    throw crearError("No se puede editar el nombre de una pieza del catálogo.");
  }

  const cambios = {};

  if (tienePropiedad(body, "descripcion")) {
    cambios.descripcion = validarDescripcion(body.descripcion);
  }
  if (tienePropiedad(body, "cantidad")) {
    cambios.cantidad = validarCantidad(body.cantidad);
  }
  if (tienePropiedad(body, "nota")) {
    cambios.nota = validarNota(body.nota);
  }

  const mandoCliente = tienePropiedad(body, "cliente");
  const mandoTelefono = tienePropiedad(body, "telefono");

  if (mandoCliente) {
    cambios.cliente = validarClienteOpcional(body.cliente);
  }
  if (mandoTelefono) {
    cambios.telefono = validarTelefono(body.telefono, { obligatorio: false });
  } else if (mandoCliente && cambios.cliente === null) {
    cambios.telefono = null;
  }

  const clienteFinal = mandoCliente ? cambios.cliente : actual?.cliente ?? null;
  const telefonoFinal =
    Object.prototype.hasOwnProperty.call(cambios, "telefono")
      ? cambios.telefono
      : actual?.telefono ?? null;

  if (telefonoFinal && !clienteFinal) {
    throw crearError("Escribe el nombre del cliente.");
  }

  if (Object.keys(cambios).length === 0) {
    throw crearError("Envía al menos un campo para actualizar.");
  }

  return cambios;
}

module.exports = {
  MAX_INTEGER,
  MAX_DESCRIPCION,
  MAX_NOTA,
  MAX_CLIENTE,
  MAX_CANTIDAD,
  crearError,
  validarIdCompra,
  validarIdItem,
  validarCantidad,
  validarDescripcion,
  validarNota,
  validarClienteOpcional,
  validarTelefono,
  validarEstadoCompra,
  validarCrearCompra,
  validarSintaxisEdicionCompra,
  validarEditarCompra,
};
