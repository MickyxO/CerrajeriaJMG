import { createContext, useCallback, useEffect, useMemo, useReducer } from "react";
import { useAuth } from "../hooks/useAuth";
import { round2 } from "../utils/formato";

export const CartContext = createContext(null);

const MAX_CANTIDAD = 9999;

function clampCantidad(value) {
	const num = Math.floor(Number(value));
	if (!Number.isFinite(num) || num < 1) return 1;
	return Math.min(MAX_CANTIDAD, num);
}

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
	const refaccionDeKey = typeof raw.refaccionDeKey === "string" ? raw.refaccionDeKey : null;
	const rawPiezasPorServicio = Number(raw.piezasPorServicio);
	const piezasPorServicio =
		refaccionDeKey && Number.isFinite(rawPiezasPorServicio) && rawPiezasPorServicio > 0
			? rawPiezasPorServicio
			: null;
	return {
		key: raw.key,
		tipo: typeof raw.tipo === "string" ? raw.tipo : "ITEM",
		id: raw.id ?? null,
		nombre: String(raw.nombre || "(sin nombre)"),
		imagenUrl: typeof raw.imagenUrl === "string" ? raw.imagenUrl : null,
		precio: round2(precio),
		cantidad: Math.min(MAX_CANTIDAD, cantidad),
		esServicio: Boolean(raw.esServicio),
		nota: String(raw.nota || ""),
		refaccionDeKey,
		piezasPorServicio,
		codigoUbicacion: typeof raw.codigoUbicacion === "string" ? raw.codigoUbicacion : "",
	};
}

function completarPiezasPorServicio(lines) {
	const porKey = new Map(lines.map((l) => [l.key, l]));
	return lines.map((l) => {
		if (!l.refaccionDeKey || (Number.isFinite(l.piezasPorServicio) && l.piezasPorServicio > 0)) {
			return l;
		}
		const padre = porKey.get(l.refaccionDeKey);
		const cantPadre = padre && padre.cantidad > 0 ? padre.cantidad : 1;
		return {
			...l,
			piezasPorServicio: l.cantidad / cantPadre,
		};
	});
}

function escalarPiezasVinculadas(lines, parentKey, nuevaCantPadre, cantPadreAnterior) {
	const baseAnterior = cantPadreAnterior > 0 ? cantPadreAnterior : 1;
	return lines.map((l) => {
		if (l.refaccionDeKey !== parentKey) return l;
		const ratio =
			Number.isFinite(l.piezasPorServicio) && l.piezasPorServicio > 0
				? l.piezasPorServicio
				: l.cantidad / baseAnterior;
		const escalada = Math.min(MAX_CANTIDAD, Math.max(1, Math.round(ratio * nuevaCantPadre)));
		return {
			...l,
			cantidad: escalada,
			piezasPorServicio: ratio,
		};
	});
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
		const lines = completarPiezasPorServicio(parsed.lines.map(sanitizeLine).filter(Boolean));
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
				piezasPorServicio = null,
				codigoUbicacion = "",
			} = action.payload;
			const nextQty = clampCantidad(cantidad);
			const nextPrice = normalizePrice(precio);
			const parentKey = refaccionDeKey || null;
			const padre = parentKey ? state.lines.find((l) => l.key === parentKey) : null;
			const cantPadre = padre && padre.cantidad > 0 ? padre.cantidad : 1;

			const idx = state.lines.findIndex((l) => l.key === key);
			if (idx >= 0) {
				const existing = state.lines[idx];
				const nuevaCantidad = Math.min(MAX_CANTIDAD, existing.cantidad + nextQty);
				const updatedLine = {
					...existing,
					cantidad: nuevaCantidad,
					...(existing.refaccionDeKey
						? {
								piezasPorServicio: (() => {
									const p = state.lines.find((l) => l.key === existing.refaccionDeKey);
									const basePadre = p && p.cantidad > 0 ? p.cantidad : 1;
									return nuevaCantidad / basePadre;
								})(),
							}
						: {}),
				};
				const nextLines = state.lines.map((l, i) => (i === idx ? updatedLine : l));
				return {
					...state,
					lines: escalarPiezasVinculadas(nextLines, key, nuevaCantidad, existing.cantidad),
				};
			}

			const ratioInicial = parentKey
				? Number.isFinite(Number(piezasPorServicio)) && Number(piezasPorServicio) > 0
					? Number(piezasPorServicio)
					: nextQty / cantPadre
				: null;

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
						refaccionDeKey: parentKey,
						piezasPorServicio: ratioInicial,
						codigoUbicacion: String(codigoUbicacion || ""),
					},
				],
			};
		}

		case "SET_QTY": {
			const { key, cantidad } = action.payload;
			const target = state.lines.find((l) => l.key === key);
			if (!target) return state;
			const nextQty = clampCantidad(cantidad);
			if (target.refaccionDeKey) {
				const padre = state.lines.find((l) => l.key === target.refaccionDeKey);
				const cantPadre = padre && padre.cantidad > 0 ? padre.cantidad : 1;
				return {
					...state,
					lines: state.lines.map((l) =>
						l.key === key
							? { ...l, cantidad: nextQty, piezasPorServicio: nextQty / cantPadre }
							: l
					),
				};
			}
			const updated = state.lines.map((l) => (l.key === key ? { ...l, cantidad: nextQty } : l));
			return {
				...state,
				lines: escalarPiezasVinculadas(updated, key, nextQty, target.cantidad),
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
			const target = state.lines.find((l) => l.key === key);
			if (!target) return state;
			if (target.cantidad <= 1) {
				return {
					...state,
					lines: state.lines.filter((l) => l.key !== key && l.refaccionDeKey !== key),
				};
			}
			const nextQty = target.cantidad - 1;
			if (target.refaccionDeKey) {
				const padre = state.lines.find((l) => l.key === target.refaccionDeKey);
				const cantPadre = padre && padre.cantidad > 0 ? padre.cantidad : 1;
				return {
					...state,
					lines: state.lines.map((l) =>
						l.key === key
							? { ...l, cantidad: nextQty, piezasPorServicio: nextQty / cantPadre }
							: l
					),
				};
			}
			const updated = state.lines.map((l) => (l.key === key ? { ...l, cantidad: nextQty } : l));
			return {
				...state,
				lines: escalarPiezasVinculadas(updated, key, nextQty, target.cantidad),
			};
		}

		case "INC": {
			const { key } = action.payload;
			const target = state.lines.find((l) => l.key === key);
			if (!target) return state;
			const nextQty = Math.min(MAX_CANTIDAD, target.cantidad + 1);
			if (target.refaccionDeKey) {
				const padre = state.lines.find((l) => l.key === target.refaccionDeKey);
				const cantPadre = padre && padre.cantidad > 0 ? padre.cantidad : 1;
				return {
					...state,
					lines: state.lines.map((l) =>
						l.key === key
							? { ...l, cantidad: nextQty, piezasPorServicio: nextQty / cantPadre }
							: l
					),
				};
			}
			const updated = state.lines.map((l) => (l.key === key ? { ...l, cantidad: nextQty } : l));
			return {
				...state,
				lines: escalarPiezasVinculadas(updated, key, nextQty, target.cantidad),
			};
		}

		case "REMOVE": {
			const { key } = action.payload;
			return {
				...state,
				lines: state.lines.filter((l) => l.key !== key && l.refaccionDeKey !== key),
			};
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
				piezasPorServicio: item.piezasPorServicio ?? null,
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

