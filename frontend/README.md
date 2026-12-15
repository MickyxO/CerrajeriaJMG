# React + Vite

## Conexión con el backend

Tu backend monta las rutas en la raíz (sin prefijo `/api`). Ejemplos reales:

- `POST /login`
- `GET /getventas`
- `POST /postventa`
- `GET /getitems`

En el frontend se agregó un helper `apiRequest` y servicios en `src/services/` para llamar esos endpoints.

### Configurar URL del backend

Normalmente no hace falta definir `VITE_API_URL` (viene comentada en `.env.example`): el frontend se conecta automáticamente al host desde el que se abrió la página en el puerto `3000`.

1. Copia `.env.example` a `.env` solo si tu backend corre en otro equipo o puerto.
2. Descomenta y ajusta `VITE_API_URL` (si apunta a `localhost`, `127.0.0.1` o `[::1]`, se ignora cuando la página se abre desde otro equipo en la red).

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
