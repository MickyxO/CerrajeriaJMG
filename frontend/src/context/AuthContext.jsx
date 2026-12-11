import { useCallback, useEffect, useMemo, useState } from "react";
import { authService } from "../services/auth.service";
import { AUTH_EXPIRED_EVENT, STORAGE_TOKEN_KEY } from "../services/api";
import { AuthContext } from "./authContext";

const STORAGE_USER_KEY = "softsmith.user";

function loadStoredUser() {
	try {
		const raw = localStorage.getItem(STORAGE_USER_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}

function loadStoredToken() {
	try {
		return localStorage.getItem(STORAGE_TOKEN_KEY);
	} catch {
		return null;
	}
}

// Borra el carrito persistido del POS (softsmith.cart y softsmith.cart.<idUsuario>).
function clearStoredCarts() {
	try {
		Object.keys(localStorage)
			.filter((k) => k === "softsmith.cart" || k.startsWith("softsmith.cart."))
			.forEach((k) => localStorage.removeItem(k));
	} catch {
		// ignore storage errors
	}
}

function persistSession(user, token) {
	try {
		if (user && token) {
			localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
			localStorage.setItem(STORAGE_TOKEN_KEY, token);
		} else {
			localStorage.removeItem(STORAGE_USER_KEY);
			localStorage.removeItem(STORAGE_TOKEN_KEY);
		}
	} catch {
		// ignore storage errors
	}
}

export function AuthProvider({ children }) {
	const [user, setUser] = useState(() => loadStoredUser());
	// Sesiones guardadas antes de existir el token no son válidas: piden login una vez.
	const [token, setToken] = useState(() => loadStoredToken());
	const [isLoading, setIsLoading] = useState(false);
	const [sessionExpired, setSessionExpired] = useState(false);

	const clearSession = useCallback(() => {
		setUser(null);
		setToken(null);
		persistSession(null, null);
	}, []);

	const login = useCallback(async (username, password) => {
		setIsLoading(true);
		try {
			const response = await authService.login(username, password);
			const nextUser = response?.usuario ?? null;
			const nextToken = response?.token ?? null;
			if (!nextUser || !nextToken) {
				throw new Error("El servidor no devolvió una sesión válida.");
			}
			persistSession(nextUser, nextToken);
			setUser(nextUser);
			setToken(nextToken);
			setSessionExpired(false);
			return nextUser;
		} finally {
			setIsLoading(false);
		}
	}, []);

	const logout = useCallback(() => {
		// Revocar en el servidor sin bloquear la salida si la red falla.
		authService.logout().catch(() => {});
		clearStoredCarts();
		clearSession();
	}, [clearSession]);

	// Cualquier 401 de la API cierra la sesión local.
	useEffect(() => {
		const onExpired = () => {
			if (loadStoredToken()) setSessionExpired(true);
			clearSession();
		};
		window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
		return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
	}, [clearSession]);

	// Al abrir la app, refrescar los datos del usuario (p. ej. si un admin cambió su rol).
	useEffect(() => {
		if (!token) return;
		let cancelled = false;
		authService
			.me()
			.then((res) => {
				if (cancelled || !res?.usuario) return;
				setUser(res.usuario);
				persistSession(res.usuario, token);
			})
			.catch(() => {
				// Un 401 ya se maneja con el evento; otros errores (red) no cierran sesión.
			});
		return () => {
			cancelled = true;
		};
	}, [token]);

	const value = useMemo(
		() => ({
			user,
			isAuthenticated: Boolean(token && (user?.IdUsuario ?? user?.id_usuario)),
			isLoading,
			sessionExpired,
			login,
			logout,
		}),
		[user, token, isLoading, sessionExpired, login, logout]
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
