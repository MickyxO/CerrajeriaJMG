const UsuariosService = require("../../services/usuarios/usuarios.service");
const SesionService = require("../../services/auth/sesion.service");
const LoginLimiter = require("../../services/auth/loginLimiter");

const MAX_PG_INT = 2147483647;

class UsuariosController {

    async getAll(req, res) {
        try {
            const incluyeInactivosRaw = req.query?.incluyeInactivos;
            const incluyeInactivos = incluyeInactivosRaw === true || incluyeInactivosRaw === 1 || incluyeInactivosRaw === 'true' || incluyeInactivosRaw === '1';
            const usuarios = await UsuariosService.getAllUsuarios(incluyeInactivos);
            res.status(200).json(usuarios);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async getById(req, res) {
        try {
            const id = req.params.id;
            const incluyeInactivosRaw = req.query?.incluyeInactivos;
            const incluyeInactivos = incluyeInactivosRaw === true || incluyeInactivosRaw === 1 || incluyeInactivosRaw === 'true' || incluyeInactivosRaw === '1';
            const usuario = await UsuariosService.getUsuarioById(id, incluyeInactivos);
            
            if (!usuario) {
                return res.status(404).json({ error: "Usuario no encontrado" });
            }
            
            res.status(200).json(usuario);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    // Login por usuario + contraseña: emite un token de sesión.
    async login(req, res) {
        try {
            const { username, pin } = req.body || {};

            if (!username || !pin) {
                return res.status(400).json({ error: "Username y contraseña son obligatorios" });
            }

            const espera = LoginLimiter.segundosBloqueado(req.ip, username);
            if (espera > 0) {
                return res.status(429).json({
                    error: `Demasiados intentos fallidos. Espera ${espera} segundos e inténtalo de nuevo.`,
                });
            }

            const usuario = await UsuariosService.verificarPin(username, pin);

            if (!usuario) {
                LoginLimiter.registrarFallo(req.ip, username);
                return res.status(401).json({ error: "Credenciales incorrectas o usuario inactivo" });
            }

            LoginLimiter.registrarExito(req.ip, username);
            const token = await SesionService.crear(usuario.IdUsuario, { dispositivo: req.get("user-agent") });

            res.status(200).json({ message: "Acceso correcto", usuario, token });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async logout(req, res) {
        try {
            await SesionService.revocar(req.sessionToken);
            res.status(200).json({ message: "Sesión cerrada" });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    // Devuelve el usuario de la sesión actual (con su rol vigente).
    async me(req, res) {
        try {
            const usuario = await UsuariosService.getUsuarioById(req.user.id_usuario);
            if (!usuario) {
                return res.status(401).json({ error: "Usuario no encontrado o inactivo.", code: "SESSION_EXPIRED" });
            }
            res.status(200).json({ usuario });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }

    async create(req, res) {
        try {
            const insertId = await UsuariosService.createUsuario(req.body);
            res.status(201).json({ message: "Usuario creado exitosamente", insertId });
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }

    // Un administrador puede editar a cualquiera, pero no puede desactivarse ni quitarse
    // el rol de administrador a sí mismo. Un empleado solo puede editarse a sí mismo,
    // sin cambiar su propio rol ni desactivarse.
    async update(req, res) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0 || id > MAX_PG_INT) {
                return res.status(400).json({ error: "ID inválido." });
            }

            const body = req.body || {};
            const esAdmin = SesionService.esAdmin(req.user);
            const esUnoMismo = id === Number(req.user.id_usuario);
            const rolSolicitado =
                body.Rol === undefined || body.Rol === "" ? null : String(body.Rol).trim().toLowerCase();

            if (!esAdmin && !esUnoMismo) {
                return res.status(403).json({ error: "Solo puedes editar tu propio usuario.", code: "FORBIDDEN" });
            }

            const activoSolicitado = UsuariosService.parseActivo(body.Activo);
            const desactiva = activoSolicitado === false;

            if (!esAdmin) {
                if (rolSolicitado && rolSolicitado !== String(req.user.rol || "").trim().toLowerCase()) {
                    return res.status(403).json({ error: "No puedes cambiar tu propio rol.", code: "FORBIDDEN" });
                }
                if (desactiva) {
                    return res.status(403).json({ error: "No puedes desactivar tu propio usuario.", code: "FORBIDDEN" });
                }
            } else if (esUnoMismo) {
                if (desactiva) {
                    return res.status(400).json({ error: "No puedes desactivar tu propio usuario." });
                }
                if (rolSolicitado && !SesionService.esAdmin({ rol: rolSolicitado })) {
                    return res.status(400).json({ error: "No puedes quitarte el rol de administrador a ti mismo." });
                }
            }

            const result = await UsuariosService.updateUsuario(id, body);

            // Al cambiar la contraseña se cierran las demás sesiones de ese usuario.
            if (body.PinAcceso !== undefined && body.PinAcceso !== "") {
                await SesionService.revocarDeUsuario(id, {
                    exceptoToken: esUnoMismo ? req.sessionToken : undefined,
                });
            }

            res.status(200).json({ message: "Usuario actualizado exitosamente", result });
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }

    async delete(req, res) {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0 || id > MAX_PG_INT) {
                return res.status(400).json({ error: "ID inválido." });
            }
            if (id === Number(req.user.id_usuario)) {
                return res.status(400).json({ error: "No puedes desactivar tu propio usuario." });
            }
            const result = await UsuariosService.deleteUsuario(id);
            res.status(200).json(result);
        } catch (err) {
            res.status(err.status || 400).json({ error: err.message });
        }
    }
}

module.exports = new UsuariosController();
