import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { CONEXION_EVENT, hayServidor } from "../../services/api";

const MS_REVISION = 15000;
const MS_REVISION_SIN_CONEXION = 4000;
const MS_AVISO_RECUPERADA = 3000;

// Franja superior mientras no se pueda hablar con la computadora principal. Va encima de las ventanas.
export default function AvisoConexion() {
  const [estado, setEstado] = useState("ok"); // ok | caida | recuperada
  const caidaRef = useRef(false);

  useEffect(() => {
    let activo = true;
    let temporizador = null;
    let ocultar = null;

    const aplicar = (conectado) => {
      if (!activo || conectado === !caidaRef.current) return;
      caidaRef.current = !conectado;
      clearTimeout(ocultar);
      setEstado(conectado ? "recuperada" : "caida");
      if (conectado) ocultar = setTimeout(() => setEstado("ok"), MS_AVISO_RECUPERADA);
    };

    const revisar = async () => {
      clearTimeout(temporizador);
      if (document.visibilityState === "visible") {
        let conectado = await hayServidor();
        // Un tropiezo suelto del WiFi no amerita alarma: se confirma antes de avisar
        if (!conectado && !caidaRef.current) conectado = await hayServidor();
        aplicar(conectado);
      }
      if (!activo) return;
      clearTimeout(temporizador);
      temporizador = setTimeout(revisar, caidaRef.current ? MS_REVISION_SIN_CONEXION : MS_REVISION);
    };

    window.addEventListener(CONEXION_EVENT, revisar);
    window.addEventListener("offline", revisar);
    window.addEventListener("online", revisar);
    document.addEventListener("visibilitychange", revisar);
    temporizador = setTimeout(revisar, MS_REVISION);

    return () => {
      activo = false;
      clearTimeout(temporizador);
      clearTimeout(ocultar);
      window.removeEventListener(CONEXION_EVENT, revisar);
      window.removeEventListener("offline", revisar);
      window.removeEventListener("online", revisar);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, []);

  if (estado === "ok") return null;
  const caida = estado === "caida";

  return (
    <div
      role={caida ? "alert" : "status"}
      className={`pointer-events-none fixed inset-x-0 top-0 z-[90] flex items-center justify-center gap-2.5 px-4 py-2.5 text-center text-sm font-extrabold text-white shadow-lg print:hidden ${
        caida ? "bg-rose-600" : "bg-emerald-600"
      }`}
    >
      {caida ? <WifiOff className="h-5 w-5 shrink-0" /> : <Wifi className="h-5 w-5 shrink-0" />}
      <span>
        {caida
          ? "Sin conexión con la computadora principal. Revisa el WiFi y que esté encendida; no cierres esta pantalla."
          : "Conexión recuperada. Ya puedes continuar."}
      </span>
    </div>
  );
}
