const MAX_INTEGER = 2147483647;
const MAX_CLIENTE = 120;
const MAX_ASUNTO = 300;
const MAX_MONTO = 9999999.99;
const MAX_DIAS_RANGO_CITAS = 62;

const TIPOS_VALIDOS = new Set(["CITA", "COTIZACION", "PENDIENTE"]);
const ESTADOS_CIERRE = new Set(["HECHO", "CANCELADO"]);

function crearError(mensaje, status = 400) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

function validarEnteroPositivo(valor, mensajeError) {
  if (typeof valor === "boolean" || valor === null || valor === undefined) {
    throw crearError(mensajeError);
  }
  if (typeof valor === "string") {
    const limpio = valor.trim();
    if (!/^\d+$/.test(limpio)) {
      throw crearError(mensajeError);
    }
    const n = Number(limpio);
    if (!Number.isSafeInteger(n) || n < 1 || n > MAX_INTEGER) {
      throw crearError(mensajeError);
    }
    return n;
  }
  if (typeof valor === "number") {
    if (!Number.isInteger(valor) || valor < 1 || valor > MAX_INTEGER) {
      throw crearError(mensajeError);
    }
    return valor;
  }
  throw crearError(mensajeError);
}

function validarId(valor) {
  return validarEnteroPositivo(valor, "El identificador del registro no es válido.");
}

function validarPagina(valor) {
  if (valor === undefined || valor === null || valor === "") {
    return 1;
  }
  return validarEnteroPositivo(valor, "La página debe ser un número entero positivo.");
}

function validarTipo(valor) {
  if (typeof valor !== "string") {
    throw crearError("El tipo debe ser CITA, COTIZACION o PENDIENTE.");
  }
  const limpio = valor.trim().toUpperCase();
  if (!TIPOS_VALIDOS.has(limpio)) {
    throw crearError("El tipo debe ser CITA, COTIZACION o PENDIENTE.");
  }
  return limpio;
}

function validarCliente(valor) {
  if (typeof valor !== "string") {
    throw crearError("Escribe el nombre del cliente.");
  }
  const limpio = valor.trim();
  if (!limpio) {
    throw crearError("Escribe el nombre del cliente.");
  }
  if (limpio.length > MAX_CLIENTE) {
    throw crearError(`El nombre del cliente no puede superar ${MAX_CLIENTE} caracteres.`);
  }
  return limpio;
}

function validarAsunto(valor) {
  if (typeof valor !== "string") {
    throw crearError("Escribe el asunto.");
  }
  const limpio = valor.trim();
  if (!limpio) {
    throw crearError("Escribe el asunto.");
  }
  if (limpio.length > MAX_ASUNTO) {
    throw crearError(`El asunto no puede superar ${MAX_ASUNTO} caracteres.`);
  }
  return limpio;
}

function validarTelefono(valor, { obligatorio = false } = {}) {
  if (valor === undefined || valor === null) {
    if (obligatorio) {
      throw crearError("El teléfono es obligatorio para una cotización.");
    }
    return null;
  }
  if (typeof valor !== "string" && typeof valor !== "number") {
    throw crearError("El teléfono no es válido.");
  }
  const limpio = String(valor).trim();
  if (!limpio) {
    if (obligatorio) {
      throw crearError("El teléfono es obligatorio para una cotización.");
    }
    return null;
  }
  if (!/^[0-9\s\-()+]+$/.test(limpio)) {
    throw crearError("El teléfono solo puede contener números, espacios, guiones, paréntesis o +.");
  }
  const digitos = limpio.replace(/\D/g, "");
  if (digitos.length < 10 || digitos.length > 15) {
    throw crearError("El teléfono debe tener entre 10 y 15 dígitos.");
  }
  return digitos;
}

function validarFecha(valor) {
  if (typeof valor !== "string") {
    throw crearError("La fecha debe tener el formato AAAA-MM-DD.");
  }
  const limpio = valor.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
    throw crearError("La fecha debe tener el formato AAAA-MM-DD.");
  }
  const [anio, mes, dia] = limpio.split("-").map(Number);
  if (anio < 1 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    throw crearError("La fecha no es válida.");
  }
  const prueba = new Date(0);
  prueba.setUTCFullYear(anio, mes - 1, dia);
  if (
    prueba.getUTCFullYear() !== anio ||
    prueba.getUTCMonth() !== mes - 1 ||
    prueba.getUTCDate() !== dia
  ) {
    throw crearError("La fecha no es válida.");
  }
  return limpio;
}

function validarRangoFechas(desdeRaw, hastaRaw) {
  const desde = validarFecha(desdeRaw);
  const hasta = validarFecha(hastaRaw);

  if (desde > hasta) {
    throw crearError("La fecha inicial no puede ser mayor que la final.");
  }

  const [y1, m1, d1] = desde.split("-").map(Number);
  const [y2, m2, d2] = hasta.split("-").map(Number);
  const dias = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000) + 1;
  if (dias > MAX_DIAS_RANGO_CITAS) {
    throw crearError("El rango no puede pasar de 62 días.");
  }

  return { desde, hasta };
}

function validarHora(valor) {
  if (typeof valor !== "string") {
    throw crearError("La hora debe tener el formato HH:MM.");
  }
  const limpio = valor.trim();
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(limpio)) {
    throw crearError("La hora debe estar entre 00:00 y 23:59.");
  }
  return limpio;
}

function esMontoVacio(valor) {
  return valor === undefined || valor === null || (typeof valor === "string" && valor.trim() === "");
}

function validarMonto(valor, tipo) {
  if (esMontoVacio(valor)) {
    return null;
  }
  if (tipo !== "COTIZACION") {
    throw crearError("Solo las cotizaciones pueden llevar precio.");
  }
  if (typeof valor === "boolean") {
    throw crearError("El precio debe ser un número válido.");
  }
  const num = Number(typeof valor === "string" ? valor.trim() : valor);
  if (!Number.isFinite(num)) {
    throw crearError("El precio debe ser un número válido.");
  }
  const redondeado = Math.round((num + Number.EPSILON) * 100) / 100;
  if (num <= 0 || redondeado <= 0) {
    throw crearError("El precio debe ser mayor que 0.");
  }
  if (num > MAX_MONTO || redondeado > MAX_MONTO) {
    throw crearError("El precio no puede superar 9,999,999.99.");
  }
  return redondeado;
}

function validarEstadoCierre(valor) {
  if (typeof valor !== "string") {
    throw crearError("El estado debe ser HECHO o CANCELADO.");
  }
  const limpio = valor.trim().toUpperCase();
  if (!ESTADOS_CIERRE.has(limpio)) {
    throw crearError("El estado debe ser HECHO o CANCELADO.");
  }
  return limpio;
}

function validarCrearAgenda(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw crearError("Los datos enviados no son válidos.");
  }

  const tipo = validarTipo(body.tipo);
  const fecha = validarFecha(body.fecha);
  const hora = validarHora(body.hora);
  const cliente = validarCliente(body.cliente);
  const telefono = validarTelefono(body.telefono, { obligatorio: tipo === "COTIZACION" });
  const asunto = validarAsunto(body.asunto);
  const monto = validarMonto(body.monto, tipo);

  return {
    tipo,
    fecha,
    hora,
    fechaHoraLocal: `${fecha} ${hora}`,
    cliente,
    telefono,
    asunto,
    monto,
  };
}

function validarSintaxisEdicion(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw crearError("Los datos enviados no son válidos.");
  }

  const tieneFecha = Object.prototype.hasOwnProperty.call(body, "fecha") && body.fecha !== undefined;
  const tieneHora = Object.prototype.hasOwnProperty.call(body, "hora") && body.hora !== undefined;
  if (tieneFecha !== tieneHora) {
    throw crearError("Debes enviar fecha y hora juntas.");
  }

  if (Object.prototype.hasOwnProperty.call(body, "tipo") && body.tipo !== undefined) {
    validarTipo(body.tipo);
  }
  if (tieneFecha && tieneHora) {
    validarFecha(body.fecha);
    validarHora(body.hora);
  }
  if (Object.prototype.hasOwnProperty.call(body, "cliente") && body.cliente !== undefined) {
    validarCliente(body.cliente);
  }
  if (Object.prototype.hasOwnProperty.call(body, "asunto") && body.asunto !== undefined) {
    validarAsunto(body.asunto);
  }
  if (
    Object.prototype.hasOwnProperty.call(body, "telefono") &&
    body.telefono !== undefined &&
    body.telefono !== null &&
    !(typeof body.telefono === "string" && body.telefono.trim() === "")
  ) {
    validarTelefono(body.telefono, { obligatorio: false });
  }
}

function validarEditarAgenda(body, tipoActual) {
  validarSintaxisEdicion(body);

  if (Object.prototype.hasOwnProperty.call(body, "tipo") && body.tipo !== undefined) {
    const tipoEnviado = validarTipo(body.tipo);
    if (tipoEnviado !== tipoActual) {
      throw crearError("No se puede cambiar el tipo de un registro existente.");
    }
  }

  const cambios = {};

  if (
    Object.prototype.hasOwnProperty.call(body, "fecha") &&
    body.fecha !== undefined &&
    Object.prototype.hasOwnProperty.call(body, "hora") &&
    body.hora !== undefined
  ) {
    const fecha = validarFecha(body.fecha);
    const hora = validarHora(body.hora);
    cambios.fechaHoraLocal = `${fecha} ${hora}`;
  }

  if (Object.prototype.hasOwnProperty.call(body, "cliente") && body.cliente !== undefined) {
    cambios.cliente = validarCliente(body.cliente);
  }

  if (Object.prototype.hasOwnProperty.call(body, "telefono") && body.telefono !== undefined) {
    cambios.telefono = validarTelefono(body.telefono, { obligatorio: tipoActual === "COTIZACION" });
  }

  if (Object.prototype.hasOwnProperty.call(body, "asunto") && body.asunto !== undefined) {
    cambios.asunto = validarAsunto(body.asunto);
  }

  if (Object.prototype.hasOwnProperty.call(body, "monto") && body.monto !== undefined) {
    cambios.monto = validarMonto(body.monto, tipoActual);
  }

  if (Object.keys(cambios).length === 0) {
    throw crearError("Envía al menos un campo para actualizar.");
  }

  return cambios;
}

module.exports = {
  MAX_INTEGER,
  MAX_CLIENTE,
  MAX_ASUNTO,
  MAX_MONTO,
  crearError,
  validarId,
  validarPagina,
  validarTipo,
  validarCliente,
  validarAsunto,
  validarTelefono,
  validarFecha,
  validarRangoFechas,
  validarHora,
  validarMonto,
  validarEstadoCierre,
  validarCrearAgenda,
  validarSintaxisEdicion,
  validarEditarAgenda,
};
