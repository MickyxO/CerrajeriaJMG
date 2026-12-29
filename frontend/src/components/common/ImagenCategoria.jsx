import ImagenMiniatura from "./ImagenMiniatura";
import { simboloDeCategoria } from "../../utils/simbolosCategoria";

export default function ImagenCategoria({
  categoria,
  className = "h-12 w-12 rounded-2xl",
  claseIcono = "h-6 w-6",
  claseFoto = "border border-slate-200 bg-white object-cover",
}) {
  const url = categoria?.ImagenUrl ?? categoria?.imagen_url ?? null;
  const nombre = categoria?.NombreCategoria ?? categoria?.nombre ?? "";
  const { simbolo, color } = simboloDeCategoria(categoria);
  const Icono = simbolo.Icono;

  const recuadroSimbolo = (
    <div
      className={`flex items-center justify-center overflow-hidden ${color.fondo} ${color.texto} ${className}`}
    >
      <Icono className={claseIcono} aria-hidden="true" />
    </div>
  );

  if (!url) return recuadroSimbolo;

  return (
    <ImagenMiniatura
      url={url}
      alt={nombre}
      loading="lazy"
      className={`block overflow-hidden ${className} ${claseFoto}`}
      placeholder={recuadroSimbolo}
    />
  );
}
