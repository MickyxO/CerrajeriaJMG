# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Point-of-sale (POS) and inventory system for a locksmith business (Cerrajería JMG). Code, comments, UI text, API routes, and DB columns are in Spanish; keep new code in the same language and naming style. Three packages, each with its own `package.json` and `node_modules`:

- `backend/`: Express 5 + `pg` (raw SQL, no ORM), CommonJS, PostgreSQL.
- `frontend/`: React 19 + Vite 7 + Tailwind 3 + react-router 7, ESM, PWA via `vite-plugin-pwa`.
- root: Electron 44 shell + electron-builder, packaged as a Windows NSIS installer with `electron-updater` (GitHub Releases).

## Commands

```bash
# install (each package separately)
npm install && npm --prefix backend install && npm --prefix frontend install

# dev: backend on :3000 (nodemon), frontend on :5173 (Vite)
npm run dev:backend
npm run dev:frontend
npm start                     # Electron shell (forks backend, loads http://127.0.0.1:3000; needs frontend/dist built)

# tests (backend only, Jest + supertest)
npm --prefix backend test
cd backend && npx jest tests/ventas.test.js          # single file
cd backend && npx jest -t "nombre del test"          # single test by name

# lint / build
npm --prefix frontend run lint
npm run build:frontend        # vite build -> frontend/dist
npm run pack                  # unpacked Electron build
npm run dist                  # Windows installer -> dist-electron/
```

Env setup (dev): copy `backend/.env.example` to `backend/.env` (`DATABASE_URL`, `DB_TIMEZONE`/`APP_TIMEZONE`, `PORT`). `backend/.env` is NOT packaged in the installer. In the installed Electron app, config is per machine in `%APPDATA%\CerrajeriaJMG\config.env` (created by `electron/main.js` from a template on first run, never overwritten by updates); main.js passes its path to the backend as `JMG_CONFIG_PATH`, which `config/db.js` and `index.js` load first, before `backend/.env`. See `database/migrations/crear_rol_pos_app.sql` and `documents/SEGURIDAD_BD.md` for the restricted `pos_app` DB role. `ENABLE_SWAGGER` is mentioned in the README, but Swagger UI is currently always mounted at `/api-docs`. Health check: `GET /health`.

CI (`.github/workflows/ci.yml`, on push/PR to `main`) runs backend Jest plus the frontend build. CD (`cd.yml`) runs on `v*` tags: it builds the installer and publishes it to GitHub Releases, which is what `electron-updater` consumes. Bump the root `package.json` version before tagging.

## Architecture

### Runtime topology
The backend is the single server. `backend/src/index.js` serves the API routes, `/uploads` (images), and the built SPA from `frontend/dist` (with an SPA fallback for GET requests), and listens on `0.0.0.0:3000` so tablets and phones on the shop's LAN can use it. In Electron, `electron/main.js` forks the backend as a child process with `UPLOADS_PATH=%APPDATA%/CerrajeriaJMG/uploads`, polls `/health`, and then loads the window. On first run it copies the bundled default images there. Closing the window minimizes to the system tray.

Several places resolve paths with candidate lists so the same code runs in dev, from `app.asar.unpacked`, and on LAN clients: the frontend dist path in `index.js`, the `.env` location in `config/db.js` (first candidate: `JMG_CONFIG_PATH`), the uploads dir in `middlewares/upload.js`, and the backend script in `electron/main.js`. Keep all of these modes working when you change one.

The frontend's `getDynamicApiUrl()` (`frontend/src/services/api.js`) chooses the API base in this order: `VITE_API_URL` (ignored when it points to `localhost`, `127.0.0.1`, or `[::1]` and the page was opened from another host), then a `localStorage` override (`server_ip`/`pos_server_ip`/`api_url`), then the current hostname on port `:3000`. All HTTP calls go through `apiRequest()` in that file, wrapped by per-domain `frontend/src/services/*.service.js`.

### Backend layering
Each domain (`caja`, `categoria`, `items`, `inventario`, `refacciones`, `reportes`, `usuarios`, `venta`) has `routes/<d>/<d>.routes.js`, then `controllers/`, then `services/` (business logic + SQL), with optional `models/` (plain classes that rows are mapped into). Every router mounts at `/`, and routes are flat verb-style paths (`/getventas`, `/postventa`, `/anularventa/:id`, `/deleteventa/:id`). Swagger docs come from `@swagger` JSDoc comments on the routes; update them when you add or change an endpoint.

- **Transactions:** multi-table writes (sales, voids, cash movements) use `const client = await pool.connect()` with explicit `BEGIN`/`COMMIT`/`ROLLBACK` and `client.release()` in `finally`. Follow this pattern for new critical writes.
- **Auth:** `POST /login` checks a bcrypt password and returns a session token (table `sesiones`, only the hash is stored). Every route except login uses `requireAuth`, which overwrites the author (`idUsuario`) with the session user; `requireAdmin` guards user management, the only thing reserved to admins. Employees can do everything else.
- **Cash register rules:** the register never opens by itself. Selling (any payment method), expenses and change loans require an open register (`exigirCajaAbierta()`, 409 with `codigo: "CAJA_CERRADA"`); the frontend asks for the opening fund and then continues (`hooks/useCajaParaOperar.jsx`). Expected cash has a single formula in `services/caja/caja.efectivo.js`. Closing requires typing the counted cash. Voiding a sale from an already closed register records a refund in today's register and leaves the old one untouched.
- **Time zones:** the DB stores UTC (`timezone('UTC', now())`). `config/db.js` parses `TIMESTAMP WITHOUT TIME ZONE` as UTC and sets the session `TimeZone` to `DB_TIMEZONE` (default `America/Mexico_City`). Services compute "business day" with `BUSINESS_TZ`. Date bugs usually come from this layer; see also `frontend/src/utils/datetime.js`.
- **Schema:** there is no migration tool. `config/db.js` `ensureDatabaseSchema()` runs idempotent `ALTER TABLE ... IF NOT EXISTS` at startup, and there are loose SQL patches in `database/migrations/`. Full SQL dumps (`database/*.sql`) are gitignored. Add new columns to `ensureDatabaseSchema()` so installed clients upgrade themselves.
- **Cash auto-close:** at startup and every `CAJA_AUTOCLOSE_CHECK_MS` (minimum 30 s), `CajaService.autoCloseOpenCajaIfNeeded()` closes cash registers left open past midnight.
- **Voided sales:** a sale counts as voided if `estado = 'ANULADA'`, its notes contain `[ANULADA]`, or its total is 0 (`VentaService._isAnuladaVentaRow`). Reports and cash totals must exclude these.
- **Uploads:** multer writes to `<BASE_UPLOAD_DIR>/items` and `/categorias`, served under `/uploads/...`.

### Testing
Tests never touch a real DB. `backend/__mocks__/pg.js` is a Jest manual mock of `pg` that exports `mockPool`/`mockClient`. Tests import them (`const { mockPool, mockClient } = require("pg")`) and stub `query` by matching SQL text. Tests import `app` from `src/index.js`, which skips `listen()` when `NODE_ENV=test`. Tests live in `backend/tests/` and `backend/src/__tests__/`.

The frontend has no automated tests. `npm --prefix frontend run lint` has 14 known problems (add none); `npm --prefix frontend run lint:criticos` must pass and runs in CI/CD: a component used without importing it compiles but leaves the app blank.

### Frontend
Routes are defined in `frontend/src/App.jsx`. Protected routes are wrapped in `ProtectedRoute`, then `CartProvider`, then `AppLayout`. Global state lives in `AuthContext` and `CartContext` (the POS cart); everything else is page-local state. Thermal tickets (58 mm printers, 48 mm printable width) render through `createPortal` into `#printable-pos-ticket` with `@media print` rules in POS/Ventas pages. Electron disables print preview so printing opens the native dialog directly. Use the shared `components/common/Select.jsx` instead of native `<select>`.

UI conventions (from `documents/AI_RULES.md`): Tailwind, with shadcn/ui-style components; icons only from `lucide-react`; palette `slate` for backgrounds and borders, `blue-600` for accents, `emerald-500` for income/success, `rose-500` for expenses/alerts; never render an empty table without an empty state (centered icon plus gray text); keep data fetching in hooks, separate from presentational components.

Shared pieces to reuse:
- `components/common/Ventana.jsx`: base of every modal (Escape, focus, unsaved-changes warning, phone margins). A modal with its own scroll area uses `max-h-full`, never `vh`. Show save errors next to the save button, outside the scroll area.
- `components/common/ImagenCategoria.jsx` + `utils/simbolosCategoria.js`: category photo, or its symbol and color (chosen or suggested by name).
- `components/camara/BotonCamara.jsx`: reads barcodes from a photo over http, live video over https.
- `utils/busquedaPalabras.js` (word search), `hooks/useListaPorPartes.js` (long lists), `services/api.js` (offline notice).
- When editing a product, its category decides which fields appear; the tabs exist only when creating.

## Reference docs
`documents/` (gitignored, local only) holds `MASTER_DOC.md` (DB schema, full endpoint catalog, technical debt), `ELECTRON_STATE.md` (packaging details), and `AI_RULES.md`. `scripts/` has Windows `.bat`/`.vbs` scripts for the non-Electron LAN deployment (autostart, firewall ports 3000/5173), and `database/backups/` has backup/restore scripts.
