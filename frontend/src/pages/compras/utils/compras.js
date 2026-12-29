import { formatearTelefono } from "../../agenda/utils/agenda";

export const MAX_CANTIDAD_COMPRA = 9999;
export const MAX_RESULTADOS_BUSCADOR = 8;

/**
 * Fuente única de verdad para el texto y el estilo de las existencias de una pieza.
 */
export function describirExistencias(existencias) {
  if (existencias === null || existencias === undefined) {
    return {
      tieneCatalogo: false,
      agotado: false,
      texto: "No está en el catálogo",
      claseEtiqueta: "bg-slate-100 text-slate-600",
    };
  }

  const n = Number(existencias);
  if (!Number.isFinite(n)) {
    return {
      tieneCatalogo: false,
      agotado: false,
      texto: "No está en el catálogo",
      claseEtiqueta: "bg-slate-100 text-slate-600",
    };
  }

  if (n <= 0) {
    return {
      tieneCatalogo: true,
      agotado: true,
      texto: "No quedan",
      claseEtiqueta: "bg-rose-100 text-rose-700",
    };
  }

  if (n === 1) {
    return {
      tieneCatalogo: true,
      agotado: false,
      texto: "Queda 1",
      claseEtiqueta: "bg-slate-100 text-slate-700",
    };
  }

  return {
    tieneCatalogo: true,
    agotado: false,
    texto: `Quedan ${n}`,
    claseEtiqueta: "bg-slate-100 text-slate-700",
  };
}

/**
 * Mapa de piezas del catálogo ya anotadas como pendientes para el local (sin cliente).
 */
export function obtenerMapaPendientesLocales(compras) {
  const mapa = new Map();
  for (const c of compras || []) {
    if (c && c.Estado === "PENDIENTE" && c.IdItem != null && !c.Cliente) {
      mapa.set(Number(c.IdItem), c);
    }
  }
  return mapa;
}

/**
 * Fuente única de verdad para la etiqueta y color de cada resultado del buscador.
 */
export function describirEtiquetaBuscador(articulo, mapaPendientesLocales) {
  const idItem = Number(articulo?.IdItem ?? articulo?.id_item);
  const existente =
    Number.isFinite(idItem) && mapaPendientesLocales
      ? mapaPendientesLocales.get(idItem) || null
      : null;

  if (existente) {
    return {
      yaAnotada: true,
      idCompraExistente: existente.IdCompra,
      texto: "Ya está anotada",
      clase: "bg-blue-100 text-blue-800",
    };
  }

  const infoExistencias = describirExistencias(articulo?.StockActual);
  return {
    yaAnotada: false,
    idCompraExistente: null,
    texto: infoExistencias.texto,
    clase: infoExistencias.claseEtiqueta,
  };
}

/**
 * Filtra y agrupa la lista en pendientes y comprados aplicando el filtro de pedidos de clientes.
 */
export function filtrarYAgruparCompras(compras, soloClientes = false) {
  const pendientes = [];
  const comprados = [];

  for (const compra of compras || []) {
    if (!compra) continue;
    if (soloClientes && !compra.Cliente) continue;
    if (compra.Estado === "PENDIENTE") {
      pendientes.push(compra);
    } else if (compra.Estado === "COMPRADO") {
      comprados.push(compra);
    }
  }

  return { pendientes, comprados };
}

/**
 * Normaliza la cantidad escrita por el usuario; vacío, 0 o inválido vuelve a valorAnterior.
 */
export function normalizarCantidadTexto(texto, valorAnterior = 1, max = MAX_CANTIDAD_COMPRA) {
  const respaldo =
    Number.isInteger(valorAnterior) && valorAnterior >= 1 && valorAnterior <= max
      ? valorAnterior
      : 1;
  const limpio = String(texto ?? "").trim();
  if (!/^\d+$/.test(limpio)) return respaldo;
  const n = Number(limpio);
  if (!Number.isSafeInteger(n) || n < 1) return respaldo;
  return Math.min(max, n);
}

/**
 * Partes secundarias de un renglón pendiente: existencias (o texto libre), nota y quién anotó.
 */
export function construirMetadatosPendiente(compra) {
  const partes = [];
  if (compra?.IdItem != null) {
    partes.push(describirExistencias(compra.Existencias).texto);
  } else {
    partes.push("No está en el catálogo");
  }
  if (compra?.Nota) {
    partes.push(compra.Nota);
  }
  if (compra?.NombreUsuario) {
    partes.push(`Anotó ${compra.NombreUsuario}`);
  }
  return partes;
}

/**
 * Partes secundarias de un renglón comprado: quién compró y nota si la tiene.
 */
export function construirMetadatosComprado(compra) {
  const partes = [];
  if (compra?.NombreUsuarioEstado) {
    partes.push(`Compró ${compra.NombreUsuarioEstado}`);
  }
  if (compra?.Nota) {
    partes.push(compra.Nota);
  }
  return partes;
}

/**
 * Texto de la etiqueta de pedido de cliente, reutilizando formatearTelefono de Agenda.
 */
export function construirTextoPedidoCliente(compra) {
  if (!compra?.Cliente) return "";
  if (compra.Telefono) {
    return `Pedido de ${compra.Cliente} · ${formatearTelefono(compra.Telefono)}`;
  }
  return `Pedido de ${compra.Cliente}`;
}

/**
 * Busca coincidencia exacta de código de barras en el catálogo cargado (sin distinguir mayúsculas).
 */
export function buscarArticuloPorCodigo(articulos, codigoRaw) {
  const codigo = String(codigoRaw ?? "").trim().toLowerCase();
  if (!codigo) return null;
  for (const item of articulos || []) {
    if (!item) continue;
    const cod = String(item.CodigoBarras ?? item.codigo_barras ?? "").trim().toLowerCase();
    if (cod && cod === codigo) {
      return item;
    }
  }
  return null;
}

/**
 * Valida un teléfono opcional con las mismas reglas de Agenda.
 */
export function validarTelefonoCompra(valor) {
  const limpio = String(valor ?? "").trim();
  if (!limpio) return { ok: true, digitos: null };
  if (!/^[0-9\s\-()+]+$/.test(limpio)) {
    return {
      ok: false,
      error: "El teléfono solo puede contener números, espacios, guiones, paréntesis o +.",
    };
  }
  const digitos = limpio.replace(/\D/g, "");
  if (digitos.length < 10 || digitos.length > 15) {
    return { ok: false, error: "El teléfono debe tener entre 10 y 15 dígitos." };
  }
  return { ok: true, digitos };
}

/**
 * Quita de las sugerencias cualquier pieza que ya tenga un renglón PENDIENTE sin cliente
 * o cualquier renglón COMPRADO (con o sin cliente). Un pedido de cliente pendiente no la quita.
 */
export function filtrarSugerenciasDisponibles(sugerencias, compras) {
  const excluidos = new Set();
  for (const c of compras || []) {
    if (!c || c.IdItem == null) continue;
    const idItem = Number(c.IdItem);
    if (!Number.isFinite(idItem)) continue;
    if (c.Estado === "COMPRADO" || (c.Estado === "PENDIENTE" && !c.Cliente)) {
      excluidos.add(idItem);
    }
  }

  return (sugerencias || []).filter((s) => {
    if (!s) return false;
    return !excluidos.has(Number(s.IdItem));
  });
}

function compararNombreEs(a, b) {
  return String(a?.Nombre || "").localeCompare(String(b?.Nombre || ""), "es", {
    sensitivity: "base",
  });
}

/**
 * Agrupa los pendientes para imprimir o mandar por WhatsApp usando las cantidades visibles en pantalla.
 * Devuelve { local, clientes }, cada grupo ordenado alfabéticamente por nombre en español.
 */
export function agruparParaLlevar(pendientes, cantidadesLocales = {}) {
  const local = [];
  const clientes = [];

  for (const compra of pendientes || []) {
    if (!compra) continue;
    if (compra.Estado && compra.Estado !== "PENDIENTE") continue;

    const cantidad =
      cantidadesLocales && Object.prototype.hasOwnProperty.call(cantidadesLocales, compra.IdCompra)
        ? cantidadesLocales[compra.IdCompra]
        : compra.Cantidad;

    const item = {
      IdCompra: compra.IdCompra,
      Nombre: compra.Nombre || "",
      Cantidad: cantidad,
      Nota: compra.Nota ? String(compra.Nota).trim() : null,
      Cliente: compra.Cliente ? String(compra.Cliente).trim() : null,
    };

    if (item.Cliente) {
      clientes.push(item);
    } else {
      local.push(item);
    }
  }

  local.sort(compararNombreEs);
  clientes.sort(compararNombreEs);

  return { local, clientes };
}

/**
 * Arma el texto listo para compartir por WhatsApp a partir del resultado de agruparParaLlevar.
 */
export function formatearListaWhatsApp({ local = [], clientes = [] } = {}) {
  const bloques = [];

  if (local.length > 0) {
    const lineasLocal = local.map((item) => {
      const base = `☐ ${item.Cantidad} × ${item.Nombre}`;
      return item.Nota ? `${base} (${item.Nota})` : base;
    });
    bloques.push(`Lista de compras\n\n${lineasLocal.join("\n")}`);
  }

  if (clientes.length > 0) {
    const lineasClientes = clientes.map((item) => {
      const detalle = item.Nota ? `${item.Cliente}, ${item.Nota}` : item.Cliente;
      return `☐ ${item.Cantidad} × ${item.Nombre} (${detalle})`;
    });
    bloques.push(`Pedidos de clientes\n${lineasClientes.join("\n")}`);
  }

  return bloques.join("\n\n");
}

/**
 * Fuente única de verdad para separar lo comprado que entra por Recepción de mercancía
 * de lo comprado que no está vigente en el catálogo.
 */
export function separarComprados(comprados, articulos) {
  const mapaArticulos = new Map();
  for (const art of articulos || []) {
    if (!art || art.EsServicio || art.Activo === false) continue;
    const id = Number(art.IdItem ?? art.id_item);
    if (Number.isInteger(id) && id > 0) {
      mapaArticulos.set(id, art);
    }
  }

  const paraEntrada = [];
  const sinCatalogo = [];

  for (const compra of comprados || []) {
    if (!compra) continue;
    const idItem = compra.IdItem != null ? Number(compra.IdItem) : null;
    if (idItem != null && mapaArticulos.has(idItem)) {
      paraEntrada.push(compra);
    } else {
      sinCatalogo.push(compra);
    }
  }

  return { paraEntrada, sinCatalogo };
}

/**
 * Agrupa las compras de catálogo por artículo para abrir Recepción de mercancía:
 * suma cantidades del mismo artículo, junta ids y clientes sin repetir, y usa
 * Existencias de la compra como StockActual del artículo.
 */
export function armarComprasParaEntrada(paraEntrada, articulos) {
  const mapaArticulos = new Map();
  for (const art of articulos || []) {
    if (!art) continue;
    const id = Number(art.IdItem ?? art.id_item);
    if (Number.isInteger(id) && id > 0) {
      mapaArticulos.set(id, art);
    }
  }

  const agrupados = new Map();

  for (const compra of paraEntrada || []) {
    if (!compra || compra.IdItem == null) continue;
    const idItem = Number(compra.IdItem);
    const articulo = mapaArticulos.get(idItem);
    if (!articulo) continue;

    const cantidad = Math.max(1, Math.trunc(Number(compra.Cantidad) || 1));
    const clienteLimpio = typeof compra.Cliente === "string" ? compra.Cliente.trim() : "";

    let entrada = agrupados.get(idItem);
    if (!entrada) {
      const stockActual =
        compra.Existencias !== null &&
        compra.Existencias !== undefined &&
        Number.isFinite(Number(compra.Existencias))
          ? Number(compra.Existencias)
          : Number(articulo.StockActual ?? 0);

      entrada = {
        item: { ...articulo, StockActual: stockActual },
        cantidad: 0,
        idsCompra: [],
        clientes: [],
        clientesVistos: new Set(),
      };
      agrupados.set(idItem, entrada);
    }

    entrada.cantidad += cantidad;
    entrada.idsCompra.push(compra.IdCompra);

    if (clienteLimpio) {
      const clave = clienteLimpio.replace(/\s+/g, " ").toLowerCase();
      if (!entrada.clientesVistos.has(clave)) {
        entrada.clientesVistos.add(clave);
        entrada.clientes.push(clienteLimpio);
      }
    }
  }

  return Array.from(agrupados.values()).map(({ item, cantidad, idsCompra, clientes }) => ({
    item,
    cantidad,
    idsCompra,
    clientes,
  }));
}
