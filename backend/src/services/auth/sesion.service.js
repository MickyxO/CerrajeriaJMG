const crypto = require("crypto");
const pool = require("../../config/db");

// Días sin actividad tras los cuales una sesión deja de ser válida.
// Es una expiración deslizante: cada uso de la sesión la renueva.
const SESSION_IDLE_DAYS = Math.max(1, Number(process.env.SESSION_IDLE_DAYS) || 7);

// Evita escribir en la BD en cada petición: solo se actualiza ultimo_uso si pasó este intervalo.
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

const ADMIN_ROLES = new Set(["admin", "administrador"]);

let ensureTablePromise = null;

// La tabla se crea de forma perezosa para que las instalaciones existentes se actualicen solas.
function ensureSesionesTable() {
    if (!ensureTablePromise) {
        ensureTablePromise = pool
            .query(`
                CREATE TABLE IF NOT EXISTS sesiones (
                    token_hash TEXT PRIMARY KEY,
                    id_usuario INT NOT NULL REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
                    creada_en TIMESTAMP NOT NULL DEFAULT timezone('UTC', now()),
                    ultimo_uso TIMESTAMP NOT NULL DEFAULT timezone('UTC', now()),
                    dispositivo TEXT
                );
                CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(id_usuario);
            `)
            .catch((err) => {
                ensureTablePromise = null;
                throw err;
            });
    }
    return ensureTablePromise;
}

// En la BD solo se guarda el hash: si alguien lee la tabla no obtiene tokens utilizables.
function hashToken(token) {
    return crypto.createHash("sha256").update(String(token)).digest("hex");
}

class SesionService {
    esAdmin(usuario) {
        return ADMIN_ROLES.has(String(usuario?.rol ?? "").trim().toLowerCase());
    }

    async crear(idUsuario, { dispositivo } = {}) {
        await ensureSesionesTable();
        const token = crypto.randomBytes(32).toString("base64url");

        await pool.query(
            `INSERT INTO sesiones (token_hash, id_usuario, dispositivo) VALUES ($1, $2, $3)`,
            [hashToken(token), idUsuario, dispositivo ? String(dispositivo).slice(0, 200) : null]
        );

        // Limpieza oportunista de sesiones vencidas.
        pool.query(
            `DELETE FROM sesiones WHERE ultimo_uso < timezone('UTC', now()) - make_interval(days => $1::int)`,
            [SESSION_IDLE_DAYS]
        ).catch(() => {});

        return token;
    }

    // Devuelve el usuario dueño de la sesión, o null si el token no existe,
    // venció por inactividad o el usuario fue desactivado.
    async validar(token) {
        if (!token) return null;
        await ensureSesionesTable();

        const { rows } = await pool.query(
            `SELECT s.token_hash, s.ultimo_uso, u.id_usuario, u.username, u.nombre_completo, u.rol
             FROM sesiones s
             JOIN usuarios u ON u.id_usuario = s.id_usuario
             WHERE s.token_hash = $1
               AND u.activo = TRUE
               AND s.ultimo_uso > timezone('UTC', now()) - make_interval(days => $2::int)`,
            [hashToken(token), SESSION_IDLE_DAYS]
        );
        const row = rows[0];
        if (!row) return null;

        const ultimoUso = row.ultimo_uso instanceof Date ? row.ultimo_uso.getTime() : Date.parse(row.ultimo_uso);
        if (!Number.isFinite(ultimoUso) || Date.now() - ultimoUso > TOUCH_INTERVAL_MS) {
            await pool.query(
                `UPDATE sesiones SET ultimo_uso = timezone('UTC', now()) WHERE token_hash = $1`,
                [row.token_hash]
            );
        }

        return {
            id_usuario: row.id_usuario,
            username: row.username,
            nombre_completo: row.nombre_completo,
            rol: row.rol,
        };
    }

    async revocar(token) {
        if (!token) return;
        await ensureSesionesTable();
        await pool.query(`DELETE FROM sesiones WHERE token_hash = $1`, [hashToken(token)]);
    }

    // Cierra todas las sesiones de un usuario (p. ej. tras cambiar su contraseña),
    // opcionalmente conservando la sesión desde la que se hizo el cambio.
    async revocarDeUsuario(idUsuario, { exceptoToken } = {}) {
        await ensureSesionesTable();
        if (exceptoToken) {
            await pool.query(
                `DELETE FROM sesiones WHERE id_usuario = $1 AND token_hash <> $2`,
                [idUsuario, hashToken(exceptoToken)]
            );
        } else {
            await pool.query(`DELETE FROM sesiones WHERE id_usuario = $1`, [idUsuario]);
        }
    }
}

module.exports = new SesionService();
