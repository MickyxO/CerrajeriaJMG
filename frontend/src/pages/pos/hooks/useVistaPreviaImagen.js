import { useState, useEffect } from "react";

export function useVistaPreviaImagen() {
  // Modal de Vista Previa de Imagen en Grande (Lightbox)
  const [previewImage, setPreviewImage] = useState(null);

  // Cerrar lightbox con tecla Escape
  useEffect(() => {
    if (!previewImage) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setPreviewImage(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImage]);

  return { previewImage, setPreviewImage };
}
