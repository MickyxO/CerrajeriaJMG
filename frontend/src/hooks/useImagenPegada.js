import { useEffect } from "react";

function asegurarNombreArchivo(file) {
  if (!file) return null;
  if (file.name && file.name.trim()) return file;
  const ext = (String(file.type || "").split("/")[1] || "png").replace(/[^a-z0-9]/gi, "") || "png";
  return new File([file], `portapapeles-${Date.now()}.${ext}`, { type: file.type || "image/png" });
}

function archivoDeImagen(lista) {
  const encontrado = Array.from(lista || []).find((f) => f && String(f.type).startsWith("image/")) || null;
  return asegurarNombreArchivo(encontrado);
}

/** True si el navegador permite leer el portapapeles con botón (suele requerir HTTPS o localhost). */
export function puedeLeerPortapapeles() {
  return typeof navigator !== "undefined" && typeof navigator.clipboard?.read === "function";
}

/** Lee una imagen del portapapeles con la API asíncrona. Devuelve null si no hay imagen. */
export async function leerImagenDelPortapapeles() {
  const elementos = await navigator.clipboard.read();
  for (const el of elementos) {
    const tipo = el.types.find((t) => t.startsWith("image/"));
    if (tipo) {
      const blob = await el.getType(tipo);
      const ext = tipo.split("/")[1] || "png";
      return new File([blob], `portapapeles-${Date.now()}.${ext}`, { type: tipo });
    }
  }
  return null;
}

/**
 * Escucha el evento `paste` del documento mientras `activo` sea true y entrega
 * el archivo de imagen pegado. Si el portapapeles solo trae texto no interviene,
 * así que pegar texto en un input sigue funcionando.
 */
export function useImagenPegada(activo, onImagen) {
  useEffect(() => {
    if (!activo) return undefined;
    function manejarPegado(e) {
      const data = e.clipboardData;
      if (!data) return;
      const archivo = archivoDeImagen(data.files) || archivoDeImagen(Array.from(data.items || []).map((it) => (it.kind === "file" ? it.getAsFile() : null)));
      if (!archivo) return;
      e.preventDefault();
      onImagen(archivo);
    }
    document.addEventListener("paste", manejarPegado);
    return () => document.removeEventListener("paste", manejarPegado);
  }, [activo, onImagen]);
}
