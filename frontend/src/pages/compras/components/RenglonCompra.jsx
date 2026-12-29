import { Check, Pencil, Trash2 } from "lucide-react";
import MenuAcciones from "../../../components/common/MenuAcciones";
import ControlCantidad from "./ControlCantidad";
import {
  construirMetadatosComprado,
  construirMetadatosPendiente,
  construirTextoPedidoCliente,
} from "../utils/compras";

export default function RenglonCompra({
  compra,
  cantidadMostrada,
  ocupado = false,
  resaltado = false,
  onMarcarComprado,
  onRegresarPendiente,
  onMarcarRecibido,
  onCambiarCantidad,
  onEditarDetalles,
  onQuitar,
}) {
  const esComprado = compra.Estado === "COMPRADO";
  const textoCliente = construirTextoPedidoCliente(compra);

  if (esComprado) {
    const metadatos = construirMetadatosComprado(compra);
    return (
      <article
        data-compra-id={compra.IdCompra}
        className={`border-b border-slate-200 px-4 py-3.5 last:border-b-0 transition-colors ${
          resaltado ? "bg-blue-50" : "bg-white"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => onRegresarPendiente?.(compra)}
              aria-label={`Regresar a por comprar: ${compra.Nombre}`}
              className="group -ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors group-hover:bg-emerald-700">
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              </span>
            </button>

            <div className="min-w-0 flex-1 pt-1.5">
              <p className="break-words text-sm font-bold text-slate-500">
                {compra.Nombre}
              </p>

              {metadatos.length > 0 && (
                <p className="mt-0.5 break-words text-xs text-slate-500">
                  {metadatos.join(" · ")}
                </p>
              )}

              {textoCliente && (
                <div className="mt-1.5">
                  <span className="inline-flex max-w-full items-center break-words rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    {textoCliente}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              aria-label={`Cantidad: ${compra.Cantidad}`}
              className={`shrink-0 text-sm font-extrabold tabular-nums text-slate-700 ${
                onMarcarRecibido ? "" : "pt-1.5"
              }`}
            >
              ×{compra.Cantidad}
            </span>
            {onMarcarRecibido && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => onMarcarRecibido(compra)}
                aria-label={`Ya llegó: ${compra.Nombre}`}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Ya llegó
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  const metadatos = construirMetadatosPendiente(compra);
  const opcionesMenu = [
    {
      etiqueta: "Editar detalles",
      icono: Pencil,
      onClick: () => {
        if (!ocupado) onEditarDetalles?.(compra);
      },
    },
    {
      etiqueta: "Quitar de la lista",
      icono: Trash2,
      tono: "peligro",
      onClick: () => {
        if (!ocupado) onQuitar?.(compra);
      },
    },
  ];

  return (
    <article
      data-compra-id={compra.IdCompra}
      className={`border-b border-slate-200 px-4 py-3.5 last:border-b-0 transition-colors ${
        resaltado ? "bg-blue-50" : "bg-white"
      }`}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            disabled={ocupado}
            onClick={() => onMarcarComprado?.(compra)}
            aria-label={`Marcar como comprado: ${compra.Nombre}`}
            className="group -ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-slate-300 bg-white transition-colors group-hover:border-emerald-500" />
          </button>

          <div className="min-w-0 flex-1 pt-1.5">
            <p className="break-words text-sm font-extrabold text-slate-800">
              {compra.Nombre}
            </p>

            {metadatos.length > 0 && (
              <p className="mt-0.5 break-words text-xs text-slate-500">
                {metadatos.join(" · ")}
              </p>
            )}

            {textoCliente && (
              <div className="mt-1.5">
                <span className="inline-flex max-w-full items-center break-words rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {textoCliente}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <ControlCantidad
            valor={cantidadMostrada}
            nombre={compra.Nombre}
            disabled={ocupado}
            onCambiar={(nueva) => onCambiarCantidad?.(compra, nueva)}
          />

          <MenuAcciones
            opciones={opcionesMenu}
            ariaLabel={`Más acciones para ${compra.Nombre}`}
            className={`h-10 w-10 min-h-[40px] min-w-[40px] ${
              ocupado ? "pointer-events-none opacity-50" : ""
            }`}
          />
        </div>
      </div>
    </article>
  );
}
