const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

function esHostnameLocal(hostname) {
  if (typeof hostname !== "string" || hostname.trim() === "") {
    return false;
  }
  return HOSTS_LOCALES.has(hostname.trim().toLowerCase());
}

/**
 * Resuelve dinámicamente la URL base de la API:
 * 1. Variable de entorno VITE_API_URL (si está definida en compilación), salvo cuando apunta
 *    a la propia máquina (localhost, 127.0.0.1 o [::1]) y la página se abrió desde otro equipo.
 * 2. Si se definió una IP manual en localStorage (útil para laptops clientes en red).
 * 3. Si la ventana corre en Electron o navegador local en localhost / 127.0.0.1 -> http://localhost:3000.
 * 4. Si una laptop o tablet accede vía IP de red local (ej. 192.168.1.X) -> http://192.168.1.X:3000.
 */
export function getDynamicApiUrl() {
  const envApiUrl = import.meta.env?.VITE_API_URL;
  if (envApiUrl) {
    let hostEnv = "";
    try {
      hostEnv = new URL(envApiUrl).hostname;
    } catch {
      hostEnv = "";
    }

    const hostPagina =
      typeof window !== "undefined" && window.location
        ? window.location.hostname
        : "";
    const abiertaDesdeOtroEquipo =
      Boolean(hostPagina && hostPagina.trim() !== "") &&
      !esHostnameLocal(hostPagina);

    if (!(esHostnameLocal(hostEnv) && abiertaDesdeOtroEquipo)) {
      return envApiUrl.replace(/\/$/, "");
    }
  }

  if (typeof window !== "undefined" && window.location) {
    // Soporte para configurar manualmente la IP del servidor en terminales secundarias
    const storedServer =
      window.localStorage?.getItem("server_ip") ||
      window.localStorage?.getItem("pos_server_ip") ||
      window.localStorage?.getItem("api_url");

    if (storedServer && storedServer.trim() !== "") {
      const clean = storedServer.trim().replace(/\/$/, "");
      return clean.startsWith("http://") || clean.startsWith("https://")
        ? clean
        : `http://${clean}:3000`;
    }

    const { hostname, protocol, port } = window.location;
    const proto = protocol && protocol.startsWith("http") ? protocol : "http:";

    // Si ya estamos accediendo por el puerto 3000 (servido por Express en Electron o LAN)
    if (port === "3000") {
      return `${proto}//${hostname}:3000`;
    }

    // Si estamos en entorno de desarrollo local (ej. Vite en localhost:5173)
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:3000";
    }

    // Si un dispositivo secundario se conecta por IP de red local a otro puerto
    if (hostname) {
      return `${proto}//${hostname}:3000`;
    }
  }

  return "http://localhost:3000";
}

export const API_URL = getDynamicApiUrl();

function buildUrl(path, params) {
  const base = getDynamicApiUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(cleanPath, base.endsWith("/") ? base : `${base}/`);

  if (params && typeof params === "object") {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") return;
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}

async function parseResponse(response) {
	const contentType = response.headers.get("content-type") || "";
	const isJson = contentType.includes("application/json");

	if (isJson) {
		return await response.json();
	}

	const text = await response.text();
	return text ? { message: text } : null;
}

export const STORAGE_TOKEN_KEY = "softsmith.token";
export const AUTH_EXPIRED_EVENT = "auth:expired";
// AvisoConexion lo escucha para comprobar de inmediato si hay servidor.
export const CONEXION_EVENT = "api:sin-conexion";
const MENSAJE_SIN_CONEXION =
	"Sin conexión con la computadora principal. Revisa el WiFi y vuelve a intentarlo.";

export async function hayServidor({ esperaMs = 4000 } = {}) {
	const control = new AbortController();
	const limite = setTimeout(() => control.abort(), esperaMs);
	try {
		const res = await fetch(buildUrl("/health"), { cache: "no-store", signal: control.signal });
		return res.ok;
	} catch {
		return false;
	} finally {
		clearTimeout(limite);
	}
}

function getStoredToken() {
	try {
		return localStorage.getItem(STORAGE_TOKEN_KEY);
	} catch {
		return null;
	}
}

export async function apiRequest(
	path,
	{ method = "GET", params, body, headers, signal } = {}
) {
	const url = buildUrl(path, params);
	const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
	const token = getStoredToken();

	let response;
	try {
		response = await fetch(url, {
			method,
			headers: {
				...(isFormData ? {} : { "Content-Type": "application/json" }),
				...(token ? { Authorization: `Bearer ${token}` } : {}),
				...(headers || {}),
			},
			body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
			signal,
		});
	} catch (err) {
		if (err?.name === "AbortError") throw err;
		// fetch solo falla así cuando no hubo respuesta (WiFi caído o computadora principal apagada)
		if (typeof window !== "undefined") window.dispatchEvent(new Event(CONEXION_EVENT));
		const error = new Error(MENSAJE_SIN_CONEXION);
		error.sinConexion = true;
		throw error;
	}

	const data = await parseResponse(response);

	// Sesión inválida o vencida: AuthContext escucha este evento y manda al login.
	if (response.status === 401 && path !== "/login" && typeof window !== "undefined") {
		window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
	}

	if (!response.ok) {
		const message =
			(data && (data.message || data.error)) ||
			`HTTP ${response.status} ${response.statusText}`;
		const error = new Error(message);
		error.status = response.status;
		error.data = data;
		throw error;
	}

	return data;
}
