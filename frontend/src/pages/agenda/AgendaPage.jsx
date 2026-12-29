import { useMemo, useState } from "react";
import { AlertCircle, History, Plus, RotateCcw, X } from "lucide-react";
import { useConfirmModal } from "../../hooks/useConfirmModal.jsx";
import { useAgenda } from "./hooks/useAgenda";
import {
  agruparCitas,
  agruparPendientes,
  formatearFechaEncabezado,
} from "./utils/agenda";
import PanelCitas from "./components/PanelCitas";
import PanelPendientes from "./components/PanelPendientes";
import FormularioAgendaModal from "./components/FormularioAgendaModal";
import PrecioModal from "./components/PrecioModal";
import HistorialAgendaModal from "./components/HistorialAgendaModal";
import MensajeWhatsAppModal from "./components/MensajeWhatsAppModal";

export default function AgendaPage() {
  const {
    hoy,
    registros,
    haCargado,
    cargandoInicial,
    errorCarga,
    errorAccion,
    limpiarErrorAccion,
    ocupadosIds,
    ahoraMs,
    aviso,
    cerrarAviso,
    deshacerAviso,
    recargar,
    crearRegistro,
    editarRegistro,
    cerrarRegistro,
    reabrirRegistro,
  } = useAgenda();

  const { confirm, modal: confirmModal } = useConfirmModal();

  const [tabMovil, setTabMovil] = useState("pendientes");
  const [modalFormulario, setModalFormulario] = useState(null); // null | { modo: "crear" } | { modo: "editar", registro }
  const [modalPrecio, setModalPrecio] = useState(null); // null | registro
  const [modalWhatsApp, setModalWhatsApp] = useState(null); // null | registro
  const [modalHistorial, setModalHistorial] = useState(false);

  const citasAgrupadas = useMemo(() => agruparCitas(registros, hoy), [registros, hoy]);
  const pendientesAgrupados = useMemo(
    () => agruparPendientes(registros, hoy, ahoraMs),
    [registros, hoy, ahoraMs]
  );

  const fechaEncabezado = useMemo(() => formatearFechaEncabezado(hoy), [hoy]);

  const manejarYaVino = (cita) => {
    cerrarRegistro(cita, "HECHO", `Cita de ${cita.Cliente} marcada como atendida.`);
  };

  const manejarNoVino = (cita) => {
    cerrarRegistro(cita, "CANCELADO", `Se anotó que ${cita.Cliente} no vino.`);
  };

  const manejarCancelarCita = async (cita) => {
    const ok = await confirm({
      title: "¿Cancelar esta cita?",
      message: `${cita.Cliente}: ${cita.Asunto}`,
      confirmText: "Cancelar cita",
      cancelText: "Volver",
      tone: "danger",
      enfocarCancelar: true,
    });
    if (!ok) return;
    cerrarRegistro(cita, "CANCELADO", `Cita de ${cita.Cliente} cancelada.`);
  };

  const manejarCerrarPendiente = (registro) => {
    const texto =
      registro.Tipo === "COTIZACION"
        ? `Cotización de ${registro.Cliente} marcada como avisada.`
        : `Pendiente de ${registro.Cliente} marcado como listo.`;
    cerrarRegistro(registro, "HECHO", texto);
  };

  const manejarCancelarPendiente = async (registro) => {
    const ok = await confirm({
      title: "¿Cancelar este pendiente?",
      message: `${registro.Cliente}: ${registro.Asunto}`,
      confirmText: "Cancelar",
      cancelText: "Volver",
      tone: "danger",
      enfocarCancelar: true,
    });
    if (!ok) return;
    cerrarRegistro(registro, "CANCELADO", `Se canceló el pendiente de ${registro.Cliente}.`);
  };

  const manejarGuardarFormulario = async (payload) => {
    if (modalFormulario?.modo === "editar" && modalFormulario.registro) {
      await editarRegistro(modalFormulario.registro.IdAgenda, payload);
    } else {
      await crearRegistro(payload);
    }
  };

  const manejarGuardarPrecio = async (monto) => {
    if (!modalPrecio) return null;
    return editarRegistro(modalPrecio.IdAgenda, { monto });
  };

  return (
    <>
      <div className="space-y-5 text-slate-800">
        {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-800">
            {fechaEncabezado || "Agenda"}
          </h1>
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center">
          <button
            type="button"
            onClick={() => setModalHistorial(true)}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Historial</span>
          </button>

          <button
            type="button"
            onClick={() => setModalFormulario({ modo: "crear" })}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Anotar</span>
          </button>
        </div>
      </div>

      {/* Errores de carga o de acción */}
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

      {/* Contenido principal */}
      {cargandoInicial && !haCargado ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm font-semibold text-slate-500">
          Cargando agenda…
        </div>
      ) : haCargado ? (
        <>
          {/* Selector móvil / debajo de xl */}
          <div
            role="tablist"
            aria-label="Secciones de la agenda"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1 xl:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tabMovil === "pendientes"}
              onClick={() => setTabMovil("pendientes")}
              className={`min-h-[42px] rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
                tabMovil === "pendientes"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Pendientes ({pendientesAgrupados.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tabMovil === "citas"}
              onClick={() => setTabMovil("citas")}
              className={`min-h-[42px] rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
                tabMovil === "citas"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Citas ({citasAgrupadas.conteoAbiertasHoyYAnteriores})
            </button>
          </div>

          {/* Dos columnas desde xl: Citas izquierda, Pendientes derecha */}
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className={tabMovil === "citas" ? "block" : "hidden xl:block"}>
              <PanelCitas
                citasAgrupadas={citasAgrupadas}
                hoy={hoy}
                ahoraMs={ahoraMs}
                ocupadosIds={ocupadosIds}
                onYaVino={manejarYaVino}
                onWhatsApp={(cita) => setModalWhatsApp(cita)}
                onEditar={(cita) => setModalFormulario({ modo: "editar", registro: cita })}
                onNoVino={manejarNoVino}
                onCancelar={manejarCancelarCita}
                onDeshacer={(cita) => reabrirRegistro(cita.IdAgenda)}
              />
            </div>

            <div className={tabMovil === "pendientes" ? "block" : "hidden xl:block"}>
              <PanelPendientes
                pendientesAgrupados={pendientesAgrupados}
                hoy={hoy}
                ocupadosIds={ocupadosIds}
                onPonerPrecio={(reg) => setModalPrecio(reg)}
                onWhatsApp={(reg) => setModalWhatsApp(reg)}
                onCerrarHecho={manejarCerrarPendiente}
                onEditar={(reg) => setModalFormulario({ modo: "editar", registro: reg })}
                onCancelar={manejarCancelarPendiente}
              />
            </div>
          </div>
        </>
      ) : null}
      </div>

      {/* Barra fija inferior con deshacer (8 segundos) */}
      {aviso && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[5.25rem] left-3 right-3 z-40 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl sm:left-auto sm:right-6 sm:max-w-md lg:bottom-5"
        >
          <span className="min-w-0 flex-1 break-words">{aviso.texto}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={ocupadosIds.has(aviso.idAgenda)}
              onClick={deshacerAviso}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Deshacer</span>
            </button>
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

      {/* Ventanas modales */}
      {modalFormulario && (
        <FormularioAgendaModal
          registro={modalFormulario.modo === "editar" ? modalFormulario.registro : null}
          hoy={hoy}
          onCerrar={() => setModalFormulario(null)}
          onGuardar={manejarGuardarFormulario}
        />
      )}

      {modalPrecio && (
        <PrecioModal
          registro={modalPrecio}
          onCerrar={() => setModalPrecio(null)}
          onGuardar={manejarGuardarPrecio}
          onAvisar={(actualizado) => setModalWhatsApp(actualizado)}
        />
      )}

      {modalWhatsApp && (
        <MensajeWhatsAppModal
          registro={modalWhatsApp}
          hoy={hoy}
          onCerrar={() => setModalWhatsApp(null)}
          onConfirmarEnviado={manejarCerrarPendiente}
        />
      )}

      {modalHistorial && (
        <HistorialAgendaModal
          onCerrar={() => setModalHistorial(false)}
          onReabierto={recargar}
        />
      )}

      {confirmModal}
    </>
  );
}
