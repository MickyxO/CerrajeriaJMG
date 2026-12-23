import { useState } from "react";

export function useVistaPreviaImagen() {
  // Imagen en grande (LightboxImagen); Escape la cierra desde Ventana
  const [previewImage, setPreviewImage] = useState(null);
  return { previewImage, setPreviewImage };
}
