import { useState } from "react";
import { API_URL } from "../../services/api";
import { miniaturaDe, resolveImageUrl } from "../../utils/image";

function ImagenConReintento({ candidatos, alt, className, placeholder, ...rest }) {
  const [indice, setIndice] = useState(0);
  if (indice >= candidatos.length) return placeholder ?? null;
  return (
    <img
      {...rest}
      src={candidatos[indice]}
      alt={alt}
      className={className}
      onError={() => setIndice((i) => i + 1)}
    />
  );
}

function agregarCandidatos(lista, raw) {
  const limpio = (raw ?? "").toString().trim();
  if (!limpio) return;
  const miniatura = miniaturaDe(limpio);
  if (miniatura) {
    const absMini = resolveImageUrl(miniatura, { apiBaseUrl: API_URL });
    if (absMini && !lista.includes(absMini)) lista.push(absMini);
  }
  const original = resolveImageUrl(limpio, { apiBaseUrl: API_URL });
  if (original && !lista.includes(original)) lista.push(original);
}

/**
 * Muestra la miniatura de una imagen del servidor y, si no existe (imágenes viejas, sharp no disponible),
 * cae a la imagen original. Si no hay `url` o falla, usa `urlRespaldo` (p. ej. la imagen de la categoría).
 * Si ninguna carga, muestra `placeholder`.
 */
export default function ImagenMiniatura({ url, urlRespaldo, alt = "", className, placeholder, ...rest }) {
  const candidatos = [];
  agregarCandidatos(candidatos, url);
  agregarCandidatos(candidatos, urlRespaldo);
  if (candidatos.length === 0) return placeholder ?? null;

  return (
    <ImagenConReintento
      key={candidatos.join("|")}
      candidatos={candidatos}
      alt={alt}
      className={className}
      placeholder={placeholder}
      {...rest}
    />
  );
}
