import { Component } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

function obtenerMensajeError(error) {
  try {
    if (error instanceof Error) {
      return error.message || error.name || "Error sin mensaje";
    }
    if (typeof error === "string") {
      return error.trim() ? error : "Error sin detalle (texto vacío)";
    }
    if (error === null) {
      return "Error sin detalle (null)";
    }
    if (error === undefined) {
      return "Error sin detalle (undefined)";
    }
    if (typeof error === "object") {
      if (typeof error.message === "string" && error.message.trim()) {
        return error.message;
      }
      const serializado = JSON.stringify(error);
      if (serializado) {
        return serializado;
      }
    }
    return String(error);
  } catch {
    return "Error desconocido";
  }
}

export default class LimiteError extends Component {
  constructor(props) {
    super(props);
    this.state = {
      huboError: false,
      error: null,
    };
    this.manejarReintento = this.manejarReintento.bind(this);
    this.manejarIrAlInicio = this.manejarIrAlInicio.bind(this);
  }

  static getDerivedStateFromError(error) {
    return {
      huboError: true,
      error,
    };
  }

  componentDidCatch(error, info) {
    console.error("LimiteError capturó un error:", error, info?.componentStack);
  }

  manejarReintento() {
    if (this.props.pantallaCompleta) {
      window.location.reload();
      return;
    }
    this.setState({
      huboError: false,
      error: null,
    });
  }

  manejarIrAlInicio() {
    window.location.assign("/dashboard");
  }

  render() {
    const { huboError, error } = this.state;
    const { children, pantallaCompleta = false } = this.props;

    if (!huboError) {
      return children;
    }

    const mensajeError = obtenerMensajeError(error);
    const contenedorClase = pantallaCompleta
      ? "flex min-h-screen w-full items-center justify-center bg-slate-100 px-4 py-8"
      : "flex min-h-[50vh] w-full items-center justify-center px-2 py-8 sm:px-4";

    return (
      <div className={contenedorClase}>
        <div
          role="alert"
          className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-500">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>

            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Algo salió mal en esta pantalla
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Puedes reintentar o volver al inicio. Los productos de tu ticket se conservan.
            </p>

            <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.manejarReintento}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 sm:w-auto"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Reintentar</span>
              </button>

              <button
                type="button"
                onClick={this.manejarIrAlInicio}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 sm:w-auto"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ir al inicio</span>
              </button>
            </div>
          </div>

          <details className="mt-6 rounded-xl border border-slate-200 bg-slate-50 text-left">
            <summary className="flex min-h-[44px] cursor-pointer select-none items-center px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900">
              Detalle técnico
            </summary>
            <div className="border-t border-slate-200 px-4 py-3">
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs text-rose-700">
                {mensajeError}
              </pre>
            </div>
          </details>
        </div>
      </div>
    );
  }
}
