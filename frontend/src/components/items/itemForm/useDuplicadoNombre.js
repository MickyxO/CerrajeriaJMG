import { useEffect } from "react";
import { itemsService } from "../../../services/items.service";

export function useDuplicadoNombre({ effectiveName, initialItem, setDuplicateWarning, setIsCheckingDuplicate }) {
  // Verificación de duplicado en vivo (con debounce de 400ms)
  useEffect(() => {
    const candidateName = effectiveName;
    if (!candidateName || candidateName.length < 3) {
      setDuplicateWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingDuplicate(true);
      try {
        const excludeId = initialItem?.IdItem || initialItem?.id_item || undefined;
        const res = await itemsService.verificarNombre(candidateName, { excludeId });
        if (res && res.existe && res.item) {
          setDuplicateWarning(res.item);
        } else {
          setDuplicateWarning(null);
        }
      } catch (err) {
        console.warn("Aviso en verificación de duplicado:", err);
      } finally {
        setIsCheckingDuplicate(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [effectiveName, initialItem, setDuplicateWarning, setIsCheckingDuplicate]);
}
