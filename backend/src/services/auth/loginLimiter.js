// Limita intentos fallidos de login por (IP + usuario) para frenar el
// adivinado de contraseñas desde la red local. Vive en memoria: se reinicia
// junto con el servidor, lo cual es suficiente para este escenario.

const MAX_FALLOS = 5;
const BLOQUEO_MS = 2 * 60 * 1000;

const intentos = new Map();

function clave(ip, username) {
    return `${ip || "?"}|${String(username || "").trim().toLowerCase()}`;
}

function segundosBloqueado(ip, username) {
    const registro = intentos.get(clave(ip, username));
    if (!registro?.bloqueadoHasta) return 0;
    const restante = registro.bloqueadoHasta - Date.now();
    if (restante <= 0) {
        intentos.delete(clave(ip, username));
        return 0;
    }
    return Math.ceil(restante / 1000);
}

function registrarFallo(ip, username) {
    const k = clave(ip, username);
    const registro = intentos.get(k) || { fallos: 0, bloqueadoHasta: 0 };
    registro.fallos += 1;
    if (registro.fallos >= MAX_FALLOS) {
        registro.fallos = 0;
        registro.bloqueadoHasta = Date.now() + BLOQUEO_MS;
    }
    intentos.set(k, registro);
}

function registrarExito(ip, username) {
    intentos.delete(clave(ip, username));
}

module.exports = { segundosBloqueado, registrarFallo, registrarExito };
