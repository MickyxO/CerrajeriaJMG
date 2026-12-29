import { Check, MessageCircle, Pencil, Phone, RotateCcw, UserX, XCircle } from "lucide-react";
import MenuAcciones from "../../../components/common/MenuAcciones";
import { esDispositivoTactil } from "../../../utils/dispositivo";
import {
  etiquetaSinCerrar,
  formatearDiaProxima,
  formatearHora12,
  formatearTelefono,
  yaPaso,
} from "../utils/agenda";
import { enlaceTelefono, numeroWhatsApp } from "../utils/mensajes";

export default function TarjetaCita({
  cita,
  hoy,
  ahoraMs,
  mostrarDia = false,
  ocupado = false,
  onYaVino,
  onWhatsApp,
  onEditar,
  onNoVino,
  onCancelar,
  onDeshacer,
}) {
  const esHecho = cita.Estado === "HECHO";
  const esSinCerrar = cita.Estado === "ABIERTO" && Boolean(hoy) && cita.Fecha < hoy;
  const esFutura = Boolean(hoy) && Boolean(cita.Fecha) && cita.Fecha > hoy;
  const pasoHora = yaPaso(cita, ahoraMs);
  const puedeWhatsApp =
    cita.Estado === "ABIERTO" && Boolean(numeroWhatsApp(cita.Telefono));
  const telHref =
    !window.electronAPI?.isElectron && esDispositivoTactil()
      ? enlaceTelefono(cita.Telefono)
      : null;

  const secundarios = [];
  if (cita.Telefono) secundarios.push(formatearTelefono(cita.Telefono));
  if (cita.NombreUsuario) secundarios.push(`Anotó ${cita.NombreUsuario}`);

  const opcionesMenu = [
    ...(telHref
      ? [
          {
            etiqueta: "Llamar",
            icono: Phone,
            onClick: () => {
              if (!ocupado) window.location.href = telHref;
            },
          },
        ]
      : []),
    ...(esFutura
      ? [
          {
            etiqueta: "Ya vino",
            icono: Check,
            tono: "exito",
            onClick: () => {
              if (!ocupado) onYaVino?.(cita);
            },
          },
        ]
      : []),
    ...(puedeWhatsApp
      ? [
          {
            etiqueta: "Recordar por WhatsApp",
            icono: MessageCircle,
            tono: "exito",
            onClick: () => {
              if (!ocupado) onWhatsApp?.(cita);
            },
          },
        ]
      : []),
    {
      etiqueta: "Editar",
      icono: Pencil,
      onClick: () => {
        if (!ocupado) onEditar?.(cita);
      },
    },
    ...(pasoHora
      ? [
          {
            etiqueta: "No vino",
            icono: UserX,
            onClick: () => {
              if (!ocupado) onNoVino?.(cita);
            },
          },
        ]
      : []),
    {
      etiqueta: "Cancelar cita",
      icono: XCircle,
      tono: "peligro",
      onClick: () => {
        if (!ocupado) onCancelar?.(cita);
      },
    },
  ];

  return (
    <article className="flex items-start gap-3 border-b border-slate-200 px-4 py-3.5 last:border-b-0">
      <div
        className={`w-[80px] shrink-0 pt-0.5 font-display text-sm font-bold leading-snug ${
          esHecho ? "text-slate-400 line-through" : "text-blue-700"
        }`}
      >
        {formatearHora12(cita.Hora)}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between xl:flex-col 2xl:flex-row 2xl:items-start">
        <div className="min-w-0 flex-1 space-y-0.5">
          {esSinCerrar && (
            <span className="mb-1 inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
              {etiquetaSinCerrar(cita.Fecha, hoy)}
            </span>
          )}

          {mostrarDia && (
            <p className="text-xs font-bold text-blue-700">
              {formatearDiaProxima(cita.Fecha)}
            </p>
          )}

          <p
            className={`break-words text-sm font-extrabold ${
              esHecho ? "text-slate-400 line-through" : "text-slate-800"
            }`}
          >
            {cita.Cliente}
          </p>

          <p
            className={`break-words text-sm ${
              esHecho ? "text-slate-400" : "text-slate-700"
            }`}
          >
            {cita.Asunto}
          </p>

          {secundarios.length > 0 && (
            <p className="pt-0.5 break-words text-xs text-slate-500">
              {secundarios.join(" · ")}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {esHecho ? (
            <>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Ya vino
              </span>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => onDeshacer?.(cita)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Deshacer</span>
              </button>
            </>
          ) : (
            <>
              {!esFutura && (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => onYaVino?.(cita)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Ya vino</span>
                </button>
              )}
              <MenuAcciones
                opciones={opcionesMenu}
                ariaLabel={`Más acciones para ${cita.Cliente}`}
                className={`h-10 w-10 min-h-[40px] min-w-[40px] ${
                  ocupado ? "pointer-events-none opacity-50" : ""
                }`}
              />
            </>
          )}
        </div>
      </div>
    </article>
  );
}
