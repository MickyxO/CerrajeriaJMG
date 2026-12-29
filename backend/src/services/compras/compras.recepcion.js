const { BUSINESS_TZ } = require("../caja/caja.comun");
const { crearError } = require("../../validators/compras.validator");

const PREFIJO_ASUNTO_AVISO = "Avisar que ya llegó: ";
const MAX_ASUNTO_AGENDA = 300;

function normalizarNombreClienteClave(nombre) {
  return String(nombre || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function construirAsuntoAviso(piezas) {
  const completo = `${PREFIJO_ASUNTO_AVISO}${piezas.join(", ")}`;
  if (completo.length <= MAX_ASUNTO_AGENDA) {
    return completo;
  }

  for (let k = piezas.length - 1; k >= 1; k -= 1) {
    const restantes = piezas.length - k;
    const candidato = `${PREFIJO_ASUNTO_AVISO}${piezas.slice(0, k).join(", ")} y ${restantes} más`;
    if (candidato.length <= MAX_ASUNTO_AGENDA) {
      return candidato;
    }
  }

  return completo.slice(0, MAX_ASUNTO_AGENDA);
}

/**
 * Recibe una o varias compras dentro de la transacción activa del llamador.
 * No abre ni cierra transacción.
 */
async function recibirCompras(client, { ids, idUsuario, validar } = {}) {
  const idsUnicos = Array.from(new Set((ids || []).map((n) => Number(n))));

  const res = await client.query(
    `SELECT
       c.id_compra,
       c.id_item,
       c.descripcion,
       COALESCE(i.nombre, c.descripcion) AS nombre,
       c.cantidad,
       c.cliente,
       c.telefono,
       c.estado,
       ue.nombre_completo AS nombre_usuario_estado,
       i.id_item AS item_existe,
       i.activo AS item_activo,
       i.es_servicio AS item_es_servicio
     FROM compras c
     LEFT JOIN items i ON i.id_item = c.id_item
     LEFT JOIN usuarios ue ON ue.id_usuario = c.id_usuario_estado
     WHERE c.id_compra = ANY($1)
     ORDER BY c.id_compra
     FOR UPDATE OF c`,
    [idsUnicos]
  );

  const filas = res.rows || [];
  if (filas.length !== idsUnicos.length) {
    throw crearError("El registro de compra no existe.", 404);
  }

  for (const fila of filas) {
    if (fila.estado !== "COMPRADO") {
      const nombre = String(fila.nombre ?? fila.descripcion ?? "").trim();
      if (fila.estado === "RECIBIDO") {
        const persona =
          typeof fila.nombre_usuario_estado === "string"
            ? fila.nombre_usuario_estado.trim()
            : "";
        throw crearError(
          persona
            ? `${nombre}: ya se había recibido (${persona}).`
            : `${nombre}: ya se había recibido.`,
          409
        );
      }
      throw crearError(`${nombre}: ya no está marcado como comprado.`, 409);
    }
  }

  if (typeof validar === "function") {
    await validar(filas);
  }

  await client.query(
    `UPDATE compras
     SET estado = 'RECIBIDO',
         id_usuario_estado = $1,
         fecha_estado = timezone('UTC', now())
     WHERE id_compra = ANY($2)`,
    [idUsuario, idsUnicos]
  );

  const gruposClientes = new Map();
  for (const fila of filas) {
    const clienteLimpio = typeof fila.cliente === "string" ? fila.cliente.trim() : "";
    if (!clienteLimpio) continue;

    const telefonoLimpio =
      typeof fila.telefono === "string" && fila.telefono.trim()
        ? fila.telefono.trim()
        : null;

    const clave = `${normalizarNombreClienteClave(clienteLimpio)}\u0000${telefonoLimpio || ""}`;
    let grupo = gruposClientes.get(clave);
    if (!grupo) {
      grupo = {
        cliente: clienteLimpio,
        telefono: telefonoLimpio,
        piezas: [],
      };
      gruposClientes.set(clave, grupo);
    }

    const nombrePieza = String(fila.nombre ?? fila.descripcion ?? "").trim();
    const cantidad = Number(fila.cantidad) || 1;
    grupo.piezas.push(cantidad > 1 ? `${cantidad} × ${nombrePieza}` : nombrePieza);
  }

  const avisos = [];
  for (const grupo of gruposClientes.values()) {
    const asunto = construirAsuntoAviso(grupo.piezas);
    const insertRes = await client.query(
      `INSERT INTO agenda (tipo, fecha_hora, cliente, telefono, asunto, monto, id_usuario)
       VALUES (
         'PENDIENTE',
         timezone(
           'UTC',
           (
             CASE
               WHEN EXTRACT(HOUR FROM (now() AT TIME ZONE $1)) < 18
                 THEN date_trunc('day', now() AT TIME ZONE $1) + INTERVAL '19 hours'
               ELSE date_trunc('day', now() AT TIME ZONE $1) + INTERVAL '1 day 11 hours'
             END
           ) AT TIME ZONE $1
         ),
         $2,
         $3,
         $4,
         NULL,
         $5
       )
       RETURNING id_agenda`,
      [BUSINESS_TZ, grupo.cliente, grupo.telefono, asunto, idUsuario]
    );

    avisos.push({
      IdAgenda: Number(insertRes.rows[0].id_agenda),
      Cliente: grupo.cliente,
    });
  }

  return {
    recibidas: filas.map((f) => Number(f.id_compra)),
    avisos,
  };
}

module.exports = {
  PREFIJO_ASUNTO_AVISO,
  MAX_ASUNTO_AGENDA,
  construirAsuntoAviso,
  recibirCompras,
};
