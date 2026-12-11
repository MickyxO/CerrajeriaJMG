import { apiRequest } from "./api";

export const authService = {
	/**
	 * Backend: POST /login
	 * Body: { username: string, pin: string }
	 * Returns: { usuario, token }
	 */
	login(username, pin) {
		return apiRequest("/login", { method: "POST", body: { username, pin } });
	},

	/** Backend: GET /me -> { usuario } (usuario de la sesión actual) */
	me() {
		return apiRequest("/me");
	},

	/** Backend: POST /logout (revoca el token actual) */
	logout() {
		return apiRequest("/logout", { method: "POST" });
	},
};
