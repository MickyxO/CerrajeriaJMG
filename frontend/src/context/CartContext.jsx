import { createContext, useCallback, useEffect, useMemo, useReducer } from "react";
import { useAuth } from "../hooks/useAuth";
import { round2 } from "../utils/formato";

export const CartContext = createContext(null);

function normalizePrice(value) {
	const num = Number(value);
	return Number.isFinite(num) ? round2(num) : 0;
}

const initialState = {
	lines: [],
};

// Persistencia del carrito (sobrevive a recargas de página). Solo guarda las líneas
// (producto, precio, cantidad, nota); no se guardan datos de cliente ni de pago.
const CART_STORAGE_PREFIX = "softsmith.cart";
const CART_SCHEMA_VERSION = 1;

function cartStorageKey(user) {
	const id = user?.IdUsuario ?? user?.id_usuario;
	return id ? `${CART_STORAGE_PREFIX}.${id}` : CART_STORAGE_PREFIX;
}

function sanitizeLine(raw) {
	if (!raw || typeof raw !== "object") return null;
	const cantidad = Math.floor(Number(raw.cantidad));
	const precio = Number(raw.precio);
	if (typeof raw.key !== "string" || !raw.key) return null;
	if (!Number.isFinite(cantidad) || cantidad < 1) return null;
	if (!Number.isFinite(precio) || precio < 0) return null;
	return {
		key: raw.key,
		tipo: typeof raw.tipo === "string" ? raw.tipo : "ITEM",
		id: raw.id ?? null,
		nombre: String(raw.nombre || "(sin nombre)"),
		imagenUrl: typeof raw.imagenUrl === "string" ? raw.imagenUrl : null,
		precio: round2(precio),
		cantidad,
		esServicio: Boolean(raw.esServicio),
		nota: String(raw.nota || ""),
		refaccionDeKey: typeof raw.refaccionDeKey === "string" ? raw.refaccionDeKey : null,
		codigoUbicacion: typeof raw.codigoUbicacion === "string" ? raw.codigoUbicacion : "",
	};
}

function loadCart(storageKey) {
	try {
		const raw = localStorage.getItem(storageKey);
		if (!raw) return initialState;
		const parsed = JSON.parse(raw);
		if (!parsed || parsed.version !== CART_SCHEMA_VERSION || !Array.isArray(parsed.lines)) {
			localStorage.removeItem(storageKey);
			return initialState;
		}
		const lines = parsed.lines.map(sanitizeLine).filter(Boolean);
		return lines.length ? { lines } : initialState;
	} catch {
		try {
			localStorage.removeItem(storageKey);
		} catch {
			// ignore storage errors
		}
		return initialState;
	}
}

function saveCart(storageKey, lines) {
	try {
		if (!lines.length) {
			localStorage.removeItem(storageKey);
		} else {
			localStorage.setItem(storageKey, JSON.stringify({ version: CART_SCHEMA_VERSION, lines }));
		}
	} catch {
		// ignore storage errors
	}
}

function cartReducer(state, action) {
	switch (action.type) {
		case "ADD": {
			const {
				key,
				tipo,
				id,
				nombre,
				precio,
				cantidad = 1,
				imagenUrl = null,
				esServicio = false,
				nota = "",
				refaccionDeKey = null,
				codigoUbicacion = "",
			} = action.payload;
			const nextQty = Math.max(1, Number(cantidad) || 1);
			const nextPrice = normalizePrice(precio);

			const idx = state.lines.findIndex((l) => l.key === key);
			if (idx >= 0) {
				const lines = state.lines.slice();
				const existing = lines[idx];
				lines[idx] = {
					...existing,
					cantidad: existing.cantidad + nextQty,
				};
				return { ...state, lines };
			}

			return {
				...state,
				lines: [
					...state.lines,
					{
						key,
						tipo,
						id,
						nombre: nombre || "(sin nombre)",
						imagenUrl,
						precio: nextPrice,
						cantidad: nextQty,
						esServicio: Boolean(esServicio),
						nota: String(nota || ""),
						refaccionDeKey: refaccionDeKey || null,
						codigoUbicacion: String(codigoUbicacion || ""),
					},
				],
			};
		}

		case "SET_QTY": {
			const { key, cantidad } = action.payload;
			const nextQty = Math.max(1, Math.floor(Number(cantidad) || 1));
			return {
				...state,
				lines: state.lines.map((l) => (l.key === key ? { ...l, cantidad: nextQty } : l)),
			};
		}

		case "SET_PRICE": {
			const { key, precio } = action.payload;
			const nextPrice = Math.max(0, normalizePrice(precio));
			return {
				...state,
				lines: state.lines.map((l) => (l.key === key ? { ...l, precio: nextPrice } : l)),
			};
		}

		case "SET_NOTE": {
			const { key, nota } = action.payload;
			return {
				...state,
				lines: state.lines.map((l) => (l.key === key ? { ...l, nota: String(nota || "") } : l)),
			};
		}

		case "DEC": {
			const { key } = action.payload;
			return {
				...state,
				lines: state.lines
					.map((l) => (l.key === key ? { ...l, cantidad: l.cantidad - 1 } : l))
					.filter((l) => l.cantidad > 0),
			};
		}

		case "INC": {
			const { key } = action.payload;
			return {
				...state,
				lines: state.lines.map((l) => (l.key === key ? { ...l, cantidad: l.cantidad + 1 } : l)),
			};
		}

		case "REMOVE": {
			const { key } = action.payload;
			return { ...state, lines: state.lines.filter((l) => l.key !== key) };
		}

		case "CLEAR": {
			return initialState;
		}

		default:
			return state;
	}
}

export function CartProvider({ children }) {
	const { user } = useAuth();
	const storageKey = cartStorageKey(user);
	// `key` remonta el carrito si cambia el usuario, cargando el carrito que le corresponde.
	return <CartStore key={storageKey} storageKey={storageKey}>{children}</CartStore>;
}

function CartStore({ children, storageKey }) {
	const [state, dispatch] = useReducer(cartReducer, storageKey, loadCart);

	useEffect(() => {
		saveCart(storageKey, state.lines);
	}, [storageKey, state.lines]);

	const addItem = useCallback((item, cantidad = 1, customKey = null) => {
		dispatch({
			type: "ADD",
			payload: {
				key: customKey || `ITEM:${item.IdItem}`,
				tipo: "ITEM",
				id: item.IdItem,
				nombre: item.Nombre,
				imagenUrl: item.ImagenUrl || null,
				precio: item.PrecioVenta,
				cantidad,
				esServicio: Boolean(item.EsServicio),
				nota: item.nota || "",
				refaccionDeKey: item.refaccionDeKey || null,
				codigoUbicacion: item.CodigoUbicacion || item.codigoUbicacion || "",
			},
		});
	}, []);

	const setQty = useCallback((key, cantidad) => {
		dispatch({ type: "SET_QTY", payload: { key, cantidad } });
	}, []);

	const setPrice = useCallback((key, precio) => {
		dispatch({ type: "SET_PRICE", payload: { key, precio } });
	}, []);

	const setLineNote = useCallback((key, nota) => {
		dispatch({ type: "SET_NOTE", payload: { key, nota } });
	}, []);

	const inc = useCallback((key) => dispatch({ type: "INC", payload: { key } }), []);
	const dec = useCallback((key) => dispatch({ type: "DEC", payload: { key } }), []);
	const remove = useCallback((key) => dispatch({ type: "REMOVE", payload: { key } }), []);
	const clear = useCallback(() => dispatch({ type: "CLEAR" }), []);

	const totals = useMemo(() => {
		const total = round2(state.lines.reduce((sum, l) => sum + l.cantidad * l.precio, 0));
		const count = state.lines.reduce((sum, l) => sum + l.cantidad, 0);
		return { total, count };
	}, [state.lines]);

	const value = useMemo(
		() => ({
			lines: state.lines,
			totals,
			addItem,
			setQty,
			setPrice,
			setLineNote,
			inc,
			dec,
			remove,
			clear,
		}),
		[state.lines, totals, addItem, setQty, setPrice, setLineNote, inc, dec, remove, clear]
	);

	return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

