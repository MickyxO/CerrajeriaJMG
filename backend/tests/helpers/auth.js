// Simula una sesión válida para las pruebas HTTP: cualquier token no vacío
// se resuelve al usuario indicado. Las pruebas envían AUTH_HEADER.
const SesionService = require("../../src/services/auth/sesion.service");

const USUARIO_ADMIN = { id_usuario: 1, username: "admin", nombre_completo: "Admin Pruebas", rol: "admin" };
const USUARIO_EMPLEADO = { id_usuario: 2, username: "empleado", nombre_completo: "Empleado Pruebas", rol: "empleado" };

const AUTH_HEADER = { Authorization: "Bearer token-de-prueba" };

function mockSesion(usuario = USUARIO_ADMIN) {
  return jest.spyOn(SesionService, "validar").mockImplementation(async (token) => (token ? usuario : null));
}

module.exports = { AUTH_HEADER, USUARIO_ADMIN, USUARIO_EMPLEADO, mockSesion };
