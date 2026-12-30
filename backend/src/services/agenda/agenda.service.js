const pool = require("../../config/db");
const { BUSINESS_TZ } = require("../caja/caja.comun");
const {
  crearError,
  validarId,
  validarPagina,
  validarRangoFechas,
  validarEstadoCierre,
  validarCrearAgenda,
  validarSintaxisEdicion,
  validarEditarAgenda,
} = require("../../validators/agenda.validator");

const LIMITE_HISTORIAL = 30;

function aIsoUtc(valor) {
  if (valor === null || valor === undefined) return null;
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor.toISOString();
  }
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? String(valor) : d.toISOString();
}

function mapearRegistro(row) {
  return {
    IdAgenda: row.id_agenda,
    Tipo: row.tipo,
    Fecha: row.fecha_local,
    Hora: row.hora_local,
    FechaHora: aIsoUtc(row.fecha_hora),
    Cliente: row.cliente,
    Telefono: row.telefono ?? null,
    Asunto: row.asunto,
    Monto: row.monto !== null && row.monto !== undefined ? Number(row.monto) : null,
    Estado: row.estado,
    NombreUsuario: row.nombre_usuario ?? null,
    NombreUsuarioCierre: row.nombre_usuario_cierre ?? null,
    FechaRegistro: aIsoUtc(row.fecha_registro),
    FechaCierre: aIsoUtc(row.fecha_cierre),
  };
}

function sqlSelectAgenda(paramTz) {
  return `
    SELECT
      a.id_agenda,
      a.tipo,
      to_char((a.fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE ${paramTz}, 'YYYY-MM-DD') AS fecha_local,
      to_char((a.fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE ${paramTz}, 'HH24:MI') AS hora_local,
      a.fecha_hora,
      a.cliente,
      a.telefono,
      a.asunto,
      a.monto,
      a.estado,
      u.nombre_completo AS nombre_usuario,
      uc.nombre_completo AS nombre_usuario_cierre,
      a.fecha_registro,
      a.fecha_cierre
    FROM agenda a
    LEFT JOIN usuarios u ON u.id_usuario = a.id_usuario
    LEFT JOIN usuarios uc ON uc.id_usuario = a.id_usuario_cierre`;
}

function escaparIlike(texto) {
  return texto.replace(/[\\%_]/g, "\\$&");
}

function errorYaCerrado(estado, nombreUsuarioCierre) {
  const nombre = typeof nombreUsuarioCierre === "string" ? nombreUsuarioCierre.trim() : "";
  const sufijo = nombre ? ` por ${nombre}` : "";
  if (estado === "CANCELADO") {
    return crearError(`Ya estaba cancelado${sufijo}.`, 409);
  }
  return crearError(`Ya estaba marcado como hecho${sufijo}.`, 409);
}

async function obtenerEstadoActual(id) {
  const res = await pool.query(
    `SELECT a.id_agenda, a.tipo, a.estado, a.monto, uc.nombre_completo AS nombre_usuario_cierre
     FROM agenda a
     LEFT JOIN usuarios uc ON uc.id_usuario = a.id_usuario_cierre
     WHERE a.id_agenda = $1`,
    [id]
  );
  return res.rows[0] || null;
}

async function obtenerPorId(id) {
  const res = await pool.query(
    `${sqlSelectAgenda("$1")}
     WHERE a.id_agenda = $2`,
    [BUSINESS_TZ, id]
  );
  return res.rows[0] ? mapearRegistro(res.rows[0]) : null;
}

class AgendaService {
  async listarActivos() {
    const hoyRes = await pool.query(
      "SELECT to_char(now() AT TIME ZONE $1, 'YYYY-MM-DD') AS hoy",
      [BUSINESS_TZ]
    );
    const hoy = hoyRes.rows[0]?.hoy || null;

    const res = await pool.query(
      `${sqlSelectAgenda("$1")}
       WHERE a.estado = 'ABIERTO'
          OR (
            a.tipo = 'CITA'
            AND a.estado = 'HECHO'
            AND to_char((a.fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE $1, 'YYYY-MM-DD') = $2
          )
       ORDER BY a.fecha_hora ASC, a.id_agenda ASC`,
      [BUSINESS_TZ, hoy]
    );

    return {
      hoy,
      registros: (res.rows || []).map(mapearRegistro),
    };
  }

  async listarHistorial({ buscar, pagina } = {}) {
    const paginaValida = validarPagina(pagina);
    const offset = (paginaValida - 1) * LIMITE_HISTORIAL;
    const buscarLimpio = typeof buscar === "string" ? buscar.trim() : "";

    const params = [BUSINESS_TZ];
    const agregar = (v) => {
      params.push(v);
      return `$${params.length}`;
    };

    let filtroBusqueda = "";
    if (buscarLimpio) {
      const pTexto = agregar(`%${escaparIlike(buscarLimpio)}%`);
      const digitos = buscarLimpio.replace(/\D/g, "");
      if (digitos.length > 0) {
        const pTelefono = agregar(`%${escaparIlike(digitos)}%`);
        filtroBusqueda = `AND (a.cliente ILIKE ${pTexto} ESCAPE '\\' OR a.asunto ILIKE ${pTexto} ESCAPE '\\' OR a.telefono ILIKE ${pTelefono} ESCAPE '\\')`;
      } else {
        filtroBusqueda = `AND (a.cliente ILIKE ${pTexto} ESCAPE '\\' OR a.asunto ILIKE ${pTexto} ESCAPE '\\')`;
      }
    }

    const pLimite = agregar(LIMITE_HISTORIAL + 1);
    const pOffset = agregar(offset);

    const res = await pool.query(
      `${sqlSelectAgenda("$1")}
       WHERE a.estado IN ('HECHO', 'CANCELADO')
       ${filtroBusqueda}
       ORDER BY a.fecha_cierre DESC NULLS LAST, a.id_agenda DESC
       LIMIT ${pLimite} OFFSET ${pOffset}`,
      params
    );

    const rows = res.rows || [];
    const hayMas = rows.length > LIMITE_HISTORIAL;
    const registros = rows.slice(0, LIMITE_HISTORIAL).map(mapearRegistro);

    return { registros, hayMas };
  }

  async listarCitasAtendidas({ desde, hasta } = {}) {
    const rango = validarRangoFechas(desde, hasta);

    const res = await pool.query(
      `${sqlSelectAgenda("$1")}
       WHERE a.tipo = 'CITA'
         AND a.estado = 'HECHO'
         AND to_char((a.fecha_hora AT TIME ZONE 'UTC') AT TIME ZONE $1, 'YYYY-MM-DD') BETWEEN $2 AND $3
       ORDER BY a.fecha_hora ASC, a.id_agenda ASC`,
      [BUSINESS_TZ, rango.desde, rango.hasta]
    );

    return {
      registros: (res.rows || []).map(mapearRegistro),
    };
  }

  async crear(datos, idUsuario) {
    const validado = validarCrearAgenda(datos);

    const insertRes = await pool.query(
      `INSERT INTO agenda (tipo, fecha_hora, cliente, telefono, asunto, monto, id_usuario)
       VALUES ($1, timezone('UTC', ($2::timestamp) AT TIME ZONE $3), $4, $5, $6, $7, $8)
       RETURNING id_agenda`,
      [
        validado.tipo,
        validado.fechaHoraLocal,
        BUSINESS_TZ,
        validado.cliente,
        validado.telefono,
        validado.asunto,
        validado.monto,
        idUsuario,
      ]
    );

    const idAgenda = insertRes.rows[0].id_agenda;
    return obtenerPorId(idAgenda);
  }

  async actualizar(idRaw, datos) {
    const id = validarId(idRaw);
    validarSintaxisEdicion(datos);

    const actual = await obtenerEstadoActual(id);
    if (!actual) {
      throw crearError("El registro de agenda no existe.", 404);
    }
    if (actual.estado !== "ABIERTO") {
      throw errorYaCerrado(actual.estado, actual.nombre_usuario_cierre);
    }

    const cambios = validarEditarAgenda(datos, actual.tipo);

    const asignaciones = [];
    const params = [];
    const agregar = (v) => {
      params.push(v);
      return `$${params.length}`;
    };

    if (Object.prototype.hasOwnProperty.call(cambios, "fechaHoraLocal")) {
      const pFecha = agregar(cambios.fechaHoraLocal);
      const pTz = agregar(BUSINESS_TZ);
      asignaciones.push(`fecha_hora = timezone('UTC', (${pFecha}::timestamp) AT TIME ZONE ${pTz})`);
      asignaciones.push("recordado_en = NULL");
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "cliente")) {
      asignaciones.push(`cliente = ${agregar(cambios.cliente)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "telefono")) {
      asignaciones.push(`telefono = ${agregar(cambios.telefono)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "asunto")) {
      asignaciones.push(`asunto = ${agregar(cambios.asunto)}`);
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "monto")) {
      asignaciones.push(`monto = ${agregar(cambios.monto)}`);
    }

    const pId = agregar(id);
    const updateRes = await pool.query(
      `UPDATE agenda
       SET ${asignaciones.join(", ")}
       WHERE id_agenda = ${pId}
         AND estado = 'ABIERTO'
       RETURNING id_agenda`,
      params
    );

    if (updateRes.rowCount === 0) {
      const refrescado = await obtenerEstadoActual(id);
      if (!refrescado) {
        throw crearError("El registro de agenda no existe.", 404);
      }
      throw errorYaCerrado(refrescado.estado, refrescado.nombre_usuario_cierre);
    }

    return obtenerPorId(id);
  }

  async cerrar(idRaw, estadoRaw, idUsuarioCierre) {
    const id = validarId(idRaw);
    const estado = validarEstadoCierre(estadoRaw);

    const condicionMonto =
      estado === "HECHO" ? " AND (tipo <> 'COTIZACION' OR monto IS NOT NULL)" : "";

    const updateRes = await pool.query(
      `UPDATE agenda
       SET estado = $1,
           id_usuario_cierre = $2,
           fecha_cierre = timezone('UTC', now())
       WHERE id_agenda = $3
         AND estado = 'ABIERTO'${condicionMonto}
       RETURNING id_agenda`,
      [estado, idUsuarioCierre, id]
    );

    if (updateRes.rowCount === 0) {
      const actual = await obtenerEstadoActual(id);
      if (!actual) {
        throw crearError("El registro de agenda no existe.", 404);
      }
      if (actual.estado !== "ABIERTO") {
        throw errorYaCerrado(actual.estado, actual.nombre_usuario_cierre);
      }
      if (estado === "HECHO" && actual.tipo === "COTIZACION" && actual.monto === null) {
        throw crearError("Ponle precio antes de marcarla como avisada.", 400);
      }
      throw crearError("No se pudo cerrar el registro.", 409);
    }

    return obtenerPorId(id);
  }

  async reabrir(idRaw) {
    const id = validarId(idRaw);

    const updateRes = await pool.query(
      `UPDATE agenda
       SET estado = 'ABIERTO',
           id_usuario_cierre = NULL,
           fecha_cierre = NULL
       WHERE id_agenda = $1
         AND estado <> 'ABIERTO'
       RETURNING id_agenda`,
      [id]
    );

    if (updateRes.rowCount === 0) {
      const actual = await obtenerEstadoActual(id);
      if (!actual) {
        throw crearError("El registro de agenda no existe.", 404);
      }
      if (actual.estado === "ABIERTO") {
        throw crearError("Este registro ya estaba abierto.", 409);
      }
      throw crearError("No se pudo reabrir el registro.", 409);
    }

    return obtenerPorId(id);
  }
}

module.exports = new AgendaService();
