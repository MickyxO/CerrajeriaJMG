export const IMAGE_VARIANTS = Object.freeze({
	THUMB: "thumb",
	PREVIEW: "preview",
	ZOOM: "zoom",
});

/**
 * Resuelve una URL de imagen para la intranet local:
 * - Si es ruta relativa tipo /uploads/items/x.jpg, la convierte a absoluta usando apiBaseUrl.
 * - Si es URL absoluta (ej. imágenes históricas o externas), la devuelve directamente.
 */
export function resolveImageUrl(raw, { apiBaseUrl } = {}) {
	const value = (raw ?? "").toString().trim();
	if (!value) return null;

	// URLs absolutas (http/https)
	if (/^https?:\/\//i.test(value)) {
		return value;
	}

	// Rutas relativas locales (/uploads/...)
	if (!apiBaseUrl) return value;
	const normalized = value.replace(/\\/g, "/");
	try {
		return new URL(normalized, apiBaseUrl).toString();
	} catch {
		return value;
	}
}

/**
 * Deriva la ruta de la miniatura (`<nombre>.thumb.webp`) de una imagen local /uploads/...
 * Devuelve null si la imagen es externa o ya es una miniatura.
 */
export function miniaturaDe(raw) {
	const value = (raw ?? "").toString().trim().replace(/\\/g, "/");
	if (!value.startsWith("/uploads/")) return null;
	const [ruta, query] = value.split("?");
	if (ruta.toLowerCase().endsWith(".thumb.webp")) return null;
	const reemplazada = ruta.replace(/\.[^./]+$/, ".thumb.webp");
	if (reemplazada === ruta) return null;
	return query ? `${reemplazada}?${query}` : reemplazada;
}
