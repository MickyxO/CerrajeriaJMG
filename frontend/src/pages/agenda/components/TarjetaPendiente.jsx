import { Check, DollarSign, MessageCircle, Pencil, Phone, XCircle } from "lucide-react";
import MenuAcciones from "../../../components/common/MenuAcciones";
import { esDispositivoTactil } from "../../../utils/dispositivo";
import { formatMoney } from "../../../utils/formato";
import {
  describirPendiente,
  formatearFechaRelativa,
  formatearHora12,
  formatearTelefono,
} from "../utils/agenda";
import { enlaceTelefono } from "../utils/mensajes";

export default function TarjetaPendiente({
  registro,
  hoy,
  ocupado = false,
  onPonerPrecio,
  onWhatsApp,
  onCerrarHecho,
  onEditar,
  onCancelar,
}) {
  const info = describirPendiente(registro);
  const tieneMonto = registro.Monto !== null && registro.Monto !== undefined;
  const telHref =
    !window.electronAPI?.isElectron && esDispositivoTactil()
      ? enlaceTelefono(registro.Telefono)
      : null;

  const fechaTexto = formatearFechaRelativa(registro.Fecha, hoy);
  const horaTexto = formatearHora12(registro.Hora);
  const secundarios = [];
  if (fechaTexto || horaTexto) {
    secundarios.push([fechaTexto, horaTexto].filter(Boolean).join(", "));
  }
  if (registro.Telefono) {
    secundarios.push(formatearTelefono(registro.Telefono));
  }
  if (registro.NombreUsuario) {
    secundarios.push(`Anotó ${registro.NombreUsuario}`);
  }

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
    ...(info.mostrarCambiarPrecio
      ? [
          {
            etiqueta: "Cambiar precio",
            icono: DollarSign,
            onClick: () => {
              if (!ocupado) onPonerPrecio?.(registro);
            },
          },
        ]
      : []),
    {
      etiqueta: "Editar",
      icono: Pencil,
      onClick: () => {
        if (!ocupado) onEditar?.(registro);
      },
    },
    {
      etiqueta: "Cancelar",
      icono: XCircle,
      tono: "peligro",
      onClick: () => {
        if (!ocupado) onCancelar?.(registro);
      },
    },
  ];

  const manejarAccionPrincipal = () => {
    if (ocupado) return;
    if (info.accionPrincipal.tipo === "poner_precio") {
      onPonerPrecio?.(registro);
    } else {
      onCerrarHecho?.(registro);
    }
  };

  return (
    <article className="border-b border-slate-200 px-4 py-3.5 last:border-b-0">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 break-words text-sm font-extrabold text-slate-800">
          {registro.Cliente}
        </p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${info.claseEtiqueta}`}
        >
          {info.etiqueta}
        </span>
      </div>

      <p className="mt-1 break-words text-sm text-slate-700">
        {registro.Asunto}
        {tieneMonto && (
          <>
            {" · "}
            <strong className="font-extrabold text-slate-900">
              {formatMoney(registro.Monto)}
            </strong>
          </>
        )}
      </p>

      {secundarios.length > 0 && (
        <p className="mt-1 break-words text-xs text-slate-500">
          {secundarios.join(" · ")}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {info.mostrarWhatsApp && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => {
              if (!ocupado) onWhatsApp?.(registro);
            }}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </button>
        )}

        <button
          type="button"
          disabled={ocupado}
          onClick={manejarAccionPrincipal}
          className={
            info.accionPrincipal.esPrimarioAzul
              ? "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 cursor-pointer"
              : "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3.5 cursor-pointer"
          }
        >
          {!info.accionPrincipal.esPrimarioAzul && (
            <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          )}
          <span>{info.accionPrincipal.texto}</span>
        </button>

        <MenuAcciones
          opciones={opcionesMenu}
          ariaLabel={`Más acciones para ${registro.Cliente}`}
          className={`h-10 w-10 min-h-[40px] min-w-[40px] ${
            ocupado ? "pointer-events-none opacity-50" : ""
          }`}
        />
      </div>
    </article>
  );
}
