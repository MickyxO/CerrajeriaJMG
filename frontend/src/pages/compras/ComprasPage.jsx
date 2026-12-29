import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  PackagePlus,
  Pencil,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useConfirmModal } from "../../hooks/useConfirmModal";
import { useDatosAgenda } from "../../hooks/useDatosAgenda";
import RecibirMercanciaModal from "../../components/inventario/RecibirMercanciaModal";
import { useLectorCodigoBarras } from "../pos/hooks/useLectorCodigoBarras";
import { useCompras } from "./hooks/useCompras";
import { useBuscadorCompras } from "./hooks/useBuscadorCompras";
import { useSugerenciasCompras } from "./hooks/useSugerenciasCompras";
import {
  agruparParaLlevar,
  armarComprasParaEntrada,
  buscarArticuloPorCodigo,
  filtrarSugerenciasDisponibles,
  filtrarYAgruparCompras,
  obtenerMapaPendientesLocales,
  separarComprados,
} from "./utils/compras";
import BuscadorCompras from "./components/BuscadorCompras";
import RenglonCompra from "./components/RenglonCompra";
import DetallesCompraModal from "./components/DetallesCompraModal";
import PanelSugerencias from "./components/PanelSugerencias";
import ListaImprimible from "./components/ListaImprimible";
import MandarListaModal from "./components/MandarListaModal";

const OPCIONES_FILTRO = [
  { id: "todo", etiqueta: "Todo" },
  { id: "clientes", etiqueta: "Pedidos de clientes" },
];

function imprimirLista() {
  document.body.classList.add("printing-reporte");
  window.addEventListener(
    "afterprint",
    () => document.body.classList.remove("printing-reporte"),
    { once: true }
  );
  window.print();
}

export default function ComprasPage() {
  const {
    compras,
    haCargado,
    cargandoInicial,
    errorCarga,
    errorAccion,
    setErrorAccion,
    limpiarErrorAccion,
    ocupadosIds,
    cantidadesLocales,
    resaltadoId,
    resaltarCompra,
    aviso,
    cerrarAviso,
    mostrarAvisoInformativo,
    deshacerAviso,
    recargar,
    anotarCompra,
    cambiarCantidad,
    flushCantidad,
    editarDetalles,
    marcarComprado,
    marcarRecibido,
    regresarAPendiente,
    quitarCompra,
  } = useCompras();

  const { user } = useAuth();
  const { recargar: recargarAgenda } = useDatosAgenda();
  const { confirm, modal: confirmModal } = useConfirmModal();

  const buscador = useBuscadorCompras();
  const sugerenciasHook = useSugerenciasCompras();
  const buscadorInputRef = useRef(null);
  const entradaRegistradaEnSesionRef = useRef(false);

  const [tabMovil, setTabMovil] = useState("lista"); // "lista" | "sugerencias"
  const [filtro, setFiltro] = useState("todo"); // "todo" | "clientes"
  const [modalDetalles, setModalDetalles] = useState(null); // null | compra
  const [modalMandar, setModalMandar] = useState(false);
  const [comprasParaEntrada, setComprasParaEntrada] = useState(null); // null | comprasIniciales congeladas
  const [idParaDesplazar, setIdParaDesplazar] = useState(null);

  const soloClientes = filtro === "clientes";

  const mapaPendientesLocales = useMemo(
    () => obtenerMapaPendientesLocales(compras),
    [compras]
  );

  const { pendientes: todosPendientes } = useMemo(
    () => filtrarYAgruparCompras(compras, false),
    [compras]
  );

  const { pendientes, comprados } = useMemo(
    () => filtrarYAgruparCompras(compras, soloClientes),
    [compras, soloClientes]
  );

  const { paraEntrada, sinCatalogo } = useMemo(
    () => separarComprados(comprados, buscador.articulos),
    [comprados, buscador.articulos]
  );

  const idsSinCatalogoVisibles = useMemo(() => {
    const set = new Set();
    for (const c of sinCatalogo) {
      if (buscador.haCargadoCatalogo || c.IdItem == null) {
        set.add(c.IdCompra);
      }
    }
    return set;
  }, [sinCatalogo, buscador.haCargadoCatalogo]);

  const gruposParaLlevar = useMemo(
    () => agruparParaLlevar(todosPendientes, cantidadesLocales),
    [todosPendientes, cantidadesLocales]
  );

  const sugerenciasDisponibles = useMemo(
    () => filtrarSugerenciasDisponibles(sugerenciasHook.sugerencias, compras),
    [sugerenciasHook.sugerencias, compras]
  );

  const hayPendientes = todosPendientes.length > 0;

  useEffect(() => {
    return () => {
      document.body.classList.remove("printing-reporte");
    };
  }, []);

  useEffect(() => {
    if (!idParaDesplazar || resaltadoId !== idParaDesplazar) return;
    const frame = window.requestAnimationFrame(() => {
      const el = document.querySelector(`[data-compra-id="${idParaDesplazar}"]`);
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        setIdParaDesplazar(null);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [idParaDesplazar, resaltadoId, compras, filtro, tabMovil]);

  const resaltarAsegurandoVisible = useCallback(
    (idCompra, tieneCliente = false) => {
      setTabMovil("lista");
      if (!tieneCliente) {
        setFiltro((actual) => (actual === "clientes" ? "todo" : actual));
      }
      setIdParaDesplazar(idCompra);
      resaltarCompra(idCompra);
    },
    [resaltarCompra]
  );

  const manejarElegirArticulo = useCallback(
    async (articulo) => {
      if (!articulo) return { ok: false };
      const res = await anotarCompra(
        { idItem: articulo.IdItem, cantidad: 1 },
        articulo.Nombre
      );
      if (res.ok && res.compra) {
        resaltarAsegurandoVisible(res.compra.IdCompra, Boolean(res.compra.Cliente));
      } else if (res.duplicado && res.idCompraExistente) {
        resaltarAsegurandoVisible(res.idCompraExistente, false);
      }
      return res;
    },
    [anotarCompra, resaltarAsegurandoVisible]
  );

  const manejarElegirTexto = useCallback(
    async (texto) => {
      if (!texto) return { ok: false };
      const res = await anotarCompra({ descripcion: texto, cantidad: 1 }, texto);
      if (res.ok && res.compra) {
        resaltarAsegurandoVisible(res.compra.IdCompra, Boolean(res.compra.Cliente));
      }
      return res;
    },
    [anotarCompra, resaltarAsegurandoVisible]
  );

  const manejarAgregarSugerencia = useCallback(
    async (sugerencia) => {
      if (!sugerencia) return { ok: false };
      setIdParaDesplazar(null);
      const res = await anotarCompra(
        { idItem: sugerencia.IdItem, cantidad: 1 },
        sugerencia.Nombre
      );
      if (!res.ok && !res.duplicado && !res.duplicadoEnCurso && res.error) {
        mostrarAvisoInformativo(res.error);
      }
      return res;
    },
    [anotarCompra, mostrarAvisoInformativo]
  );

  const procesarCodigoEscaneado = useCallback(
    async (codigoRaw, { origen }) => {
      const codigo = String(codigoRaw ?? "").trim();
      if (!codigo) return null;

      const articulo = buscarArticuloPorCodigo(buscador.articulos, codigo);
      if (!articulo) {
        const texto = "Ese código no está en el catálogo.";
        if (origen === "usb") setErrorAccion(texto);
        return { tipo: "error", texto };
      }

      if (articulo.EsServicio) {
        const texto = `${articulo.Nombre} es un servicio y no se compra.`;
        if (origen === "usb") setErrorAccion(texto);
        return { tipo: "error", texto };
      }

      const res = await anotarCompra(
        { idItem: articulo.IdItem, cantidad: 1 },
        articulo.Nombre
      );
      if (res.ok && res.compra) {
        resaltarAsegurandoVisible(res.compra.IdCompra, Boolean(res.compra.Cliente));
        return { tipo: "ok", texto: `Se anotó ${res.compra.Nombre}` };
      }
      if (res.duplicado) {
        const texto = `Ya está en la lista: ${articulo.Nombre}`;
        if (res.idCompraExistente) {
          resaltarAsegurandoVisible(res.idCompraExistente, false);
        }
        if (origen === "usb") mostrarAvisoInformativo(texto);
        return { tipo: "ok", texto };
      }
      return { tipo: "error", texto: res.error || "No se pudo anotar la pieza." };
    },
    [
      anotarCompra,
      buscador.articulos,
      mostrarAvisoInformativo,
      resaltarAsegurandoVisible,
      setErrorAccion,
    ]
  );

  const manejarCodigoUsb = useCallback(
    (codigo) => {
      if (document.querySelector("[data-ventana]")) return;
      procesarCodigoEscaneado(codigo, { origen: "usb" });
    },
    [procesarCodigoEscaneado]
  );

  const manejarCodigoCamara = useCallback(
    (codigo) => procesarCodigoEscaneado(codigo, { origen: "camara" }),
    [procesarCodigoEscaneado]
  );

  useLectorCodigoBarras({
    activo: !modalDetalles && !modalMandar && !comprasParaEntrada,
    searchInputRef: buscadorInputRef,
    onCodigoDetectado: manejarCodigoUsb,
    onLimpiarBuscador: buscador.limpiarConsulta,
  });

  const manejarAbrirEntrada = useCallback(() => {
    const preparadas = armarComprasParaEntrada(paraEntrada, buscador.articulos);
    if (preparadas.length === 0) return;
    entradaRegistradaEnSesionRef.current = false;
    setComprasParaEntrada(preparadas);
  }, [paraEntrada, buscador.articulos]);

  const manejarEntradaRegistrada = useCallback(
    (result) => {
      entradaRegistradaEnSesionRef.current = true;
      recargar({ silencioso: true });
      sugerenciasHook.recargar({ silencioso: true });
      buscador.recargarCatalogo({ silencioso: true });
      if (Array.isArray(result?.avisos) && result.avisos.length > 0) {
        recargarAgenda({ silencioso: true });
      }
    },
    [recargar, sugerenciasHook, buscador, recargarAgenda]
  );

  const manejarCerrarEntrada = useCallback(() => {
    setComprasParaEntrada(null);
    if (!entradaRegistradaEnSesionRef.current) {
      recargar({ silencioso: true });
    }
  }, [recargar]);

  const manejarMarcarRecibido = useCallback(
    async (compra) => {
      if (!compra?.IdCompra) return;
      const mensaje = compra.Cliente
        ? `${compra.Nombre} sale de la lista. Se anota en la Agenda avisarle a ${compra.Cliente}.`
        : `${compra.Nombre} sale de la lista.`;
      const ok = await confirm({
        title: "¿Ya llegó?",
        message: mensaje,
        confirmText: "Ya llegó",
        cancelText: "Cancelar",
      });
      if (!ok) return;
      const resultado = await marcarRecibido(compra);
      if (Array.isArray(resultado?.avisos) && resultado.avisos.length > 0) {
        recargarAgenda({ silencioso: true });
      }
    },
    [confirm, marcarRecibido, recargarAgenda]
  );

  const manejarAbrirDetalles = useCallback(
    async (compra) => {
      if (!compra?.IdCompra) return;
      const resFlush = await flushCantidad(compra.IdCompra);
      if (!resFlush.ok) return;
      const compraActual =
        resFlush.compra ||
        compras.find((c) => c.IdCompra === compra.IdCompra) ||
        compra;
      setModalDetalles(compraActual);
    },
    [compras, flushCantidad]
  );

  const manejarAgregarDetallesDesdeAviso = useCallback(() => {
    if (aviso?.tipo !== "anotado") return;
    const encontrada =
      compras.find((c) => c.IdCompra === aviso.idCompra) || aviso.compra;
    cerrarAviso();
    if (encontrada) {
      manejarAbrirDetalles(encontrada);
    }
  }, [aviso, cerrarAviso, compras, manejarAbrirDetalles]);

  return (
    <>
      <div className="mx-auto w-full max-w-4xl xl:max-w-7xl space-y-5 text-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-xl font-bold text-slate-800">
            Lista de compras
          </h1>

          <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center">
            <button
              type="button"
              disabled={!hayPendientes}
              onClick={imprimirLista}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              disabled={!hayPendientes}
              onClick={() => setModalMandar(true)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Mandar lista</span>
            </button>
          </div>
        </div>

        <BuscadorCompras
          inputRef={buscadorInputRef}
          consulta={buscador.consulta}
          onChangeConsulta={buscador.setConsulta}
          onLimpiarConsulta={buscador.limpiarConsulta}
          onRestaurarConsultaSiVacia={buscador.restaurarConsultaSiVacia}
          resultados={buscador.resultados}
          cantidadExtras={buscador.cantidadExtras}
          cargandoCatalogo={buscador.cargandoCatalogo}
          haCargadoCatalogo={buscador.haCargadoCatalogo}
          errorCatalogo={buscador.errorCatalogo}
          onReintentarCatalogo={buscador.recargarCatalogo}
          abierto={buscador.abierto}
          setAbierto={buscador.setAbierto}
          indiceActivo={buscador.indiceActivo}
          setIndiceActivo={buscador.setIndiceActivo}
          mapaPendientesLocales={mapaPendientesLocales}
          onElegirArticulo={manejarElegirArticulo}
          onElegirTexto={manejarElegirTexto}
          onCodigoCamara={manejarCodigoCamara}
        />

        {errorCarga && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorCarga}</span>
            </div>
            <button
              type="button"
              onClick={recargar}
              className="min-h-[36px] rounded-xl border border-rose-300 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {errorAccion && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{errorAccion}</span>
            </div>
            <button
              type="button"
              onClick={limpiarErrorAccion}
              aria-label="Cerrar aviso"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Secciones de compras"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1 xl:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tabMovil === "lista"}
            onClick={() => setTabMovil("lista")}
            className={`min-h-[42px] rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
              tabMovil === "lista"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Lista ({todosPendientes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabMovil === "sugerencias"}
            onClick={() => setTabMovil("sugerencias")}
            className={`min-h-[42px] rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
              tabMovil === "sugerencias"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Se acaban
            {sugerenciasHook.haCargado ? ` (${sugerenciasDisponibles.length})` : ""}
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          {/* Evita que el navegador compense el scroll al insertar un renglón nuevo mientras se agregan sugerencias */}
          <div
            className={
              tabMovil === "lista"
                ? "block min-w-0 [overflow-anchor:none]"
                : "hidden min-w-0 [overflow-anchor:none] xl:block"
            }
          >
            {cargandoInicial && !haCargado ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm font-semibold text-slate-500">
                Cargando lista de compras…
              </div>
            ) : haCargado ? (
              <section
                aria-label="Lista de compras"
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-base font-extrabold text-slate-800">
                    Por comprar ({pendientes.length})
                  </h2>

                  <div
                    role="radiogroup"
                    aria-label="Filtrar lista de compras"
                    className="grid w-full grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:inline-grid sm:w-auto"
                  >
                    {OPCIONES_FILTRO.map((opcion) => {
                      const activo = filtro === opcion.id;
                      return (
                        <button
                          key={opcion.id}
                          type="button"
                          role="radio"
                          aria-checked={activo}
                          onClick={() => setFiltro(opcion.id)}
                          className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                            activo
                              ? "bg-white text-blue-700 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {opcion.etiqueta}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {pendientes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-500">
                    {soloClientes ? (
                      <ClipboardList className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="mb-2.5 h-9 w-9 text-slate-300" aria-hidden="true" />
                    )}
                    <p className="text-sm font-semibold text-slate-500">
                      {soloClientes
                        ? "No hay pedidos de clientes"
                        : "No falta nada por comprar"}
                    </p>
                    {!soloClientes && (
                      <p className="mt-1 text-xs text-slate-400">
                        Escribe arriba lo que se vaya acabando.
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    {pendientes.map((compra) => (
                      <RenglonCompra
                        key={compra.IdCompra}
                        compra={compra}
                        cantidadMostrada={
                          Object.prototype.hasOwnProperty.call(cantidadesLocales, compra.IdCompra)
                            ? cantidadesLocales[compra.IdCompra]
                            : compra.Cantidad
                        }
                        ocupado={ocupadosIds.has(compra.IdCompra)}
                        resaltado={resaltadoId === compra.IdCompra}
                        onMarcarComprado={marcarComprado}
                        onCambiarCantidad={cambiarCantidad}
                        onEditarDetalles={manejarAbrirDetalles}
                        onQuitar={quitarCompra}
                      />
                    ))}
                  </div>
                )}

                {comprados.length > 0 && (
                  <div className="border-t border-slate-200">
                    <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm font-extrabold text-slate-700">
                        Comprado ({comprados.length})
                      </span>
                      {paraEntrada.length > 0 && (
                        <button
                          type="button"
                          onClick={manejarAbrirEntrada}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700 sm:w-auto cursor-pointer"
                        >
                          <PackagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Registrar entrada ({paraEntrada.length})</span>
                        </button>
                      )}
                    </div>
                    <div>
                      {comprados.map((compra) => (
                        <RenglonCompra
                          key={compra.IdCompra}
                          compra={compra}
                          cantidadMostrada={compra.Cantidad}
                          ocupado={ocupadosIds.has(compra.IdCompra)}
                          resaltado={resaltadoId === compra.IdCompra}
                          onRegresarPendiente={(c) => regresarAPendiente(c.IdCompra)}
                          onMarcarRecibido={
                            idsSinCatalogoVisibles.has(compra.IdCompra)
                              ? manejarMarcarRecibido
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            ) : null}
          </div>

          <div
            className={
              tabMovil === "sugerencias" ? "block min-w-0" : "hidden min-w-0 xl:block"
            }
          >
            <PanelSugerencias
              sugerencias={sugerenciasDisponibles}
              totalServidor={sugerenciasHook.sugerencias.length}
              haCargado={sugerenciasHook.haCargado}
              cargandoInicial={sugerenciasHook.cargandoInicial}
              errorCarga={sugerenciasHook.errorCarga}
              onReintentar={sugerenciasHook.recargar}
              onAgregar={manejarAgregarSugerencia}
            />
          </div>
        </div>
      </div>

      {/* Barra fija inferior de aviso (8 segundos) */}
      {aviso && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[5.25rem] left-3 right-3 z-40 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl sm:left-auto sm:right-6 sm:max-w-md lg:bottom-5"
        >
          <span className="min-w-0 flex-1 break-words">{aviso.texto}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            {aviso.tipo === "anotado" && (
              <button
                type="button"
                onClick={manejarAgregarDetallesDesdeAviso}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Agregar detalles</span>
              </button>
            )}
            {aviso.tipo === "deshacer" && (
              <button
                type="button"
                disabled={ocupadosIds.has(aviso.idCompra)}
                onClick={deshacerAviso}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Deshacer</span>
              </button>
            )}
            <button
              type="button"
              onClick={cerrarAviso}
              aria-label="Cerrar notificación"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Ventana de detalles */}
      {modalDetalles && (
        <DetallesCompraModal
          compra={modalDetalles}
          onCerrar={() => setModalDetalles(null)}
          onGuardar={editarDetalles}
        />
      )}

      {/* Ventana para mandar la lista por WhatsApp */}
      {modalMandar && (
        <MandarListaModal
          grupos={gruposParaLlevar}
          onCerrar={() => setModalMandar(false)}
        />
      )}

      {/* Ventana de recepción de mercancía */}
      <RecibirMercanciaModal
        isOpen={Boolean(comprasParaEntrada)}
        onClose={manejarCerrarEntrada}
        articulos={buscador.articulos}
        user={user}
        comprasIniciales={comprasParaEntrada}
        onEntradaRegistrada={manejarEntradaRegistrada}
        onProductoCreado={() => buscador.recargarCatalogo({ silencioso: true })}
      />

      {/* Confirmación de «Ya llegó» */}
      {confirmModal}

      {/* Hoja imprimible (portal a document.body) */}
      {hayPendientes && <ListaImprimible grupos={gruposParaLlevar} />}
    </>
  );
}
