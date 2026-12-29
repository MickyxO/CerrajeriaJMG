const fs = require("fs");
const path = require("path");
// Orden de carga (dotenv no sobrescribe variables ya definidas): primero la configuración por máquina
// (JMG_CONFIG_PATH, la fija Electron), luego backend/.env para desarrollo.
if (process.env.JMG_CONFIG_PATH && fs.existsSync(process.env.JMG_CONFIG_PATH)) {
  require("dotenv").config({ path: process.env.JMG_CONFIG_PATH });
}
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");

const SwaggerSpeci = require("./swagger/swaggerspecification");
const { BASE_UPLOAD_DIR } = require("./middlewares/upload");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");

const categoriaRoutes = require("./routes/categoria/categoria.routes");
const itemsRoutes = require("./routes/items/items.routes");
const ventaRoutes = require("./routes/venta/venta.routes");
const cajaRoutes = require("./routes/caja/caja.routes");
const usuariosRoutes = require("./routes/usuarios/usuarios.routes");
const inventarioRoutes = require("./routes/inventario/inventario.routes");
const reportesRoutes = require("./routes/reportes/reportes.routes");
const refaccionesRoutes = require("./routes/refacciones/refacciones.routes");
const agendaRoutes = require("./routes/agenda/agenda.routes");
const comprasRoutes = require("./routes/compras/compras.routes");
const CajaService = require("./services/caja/caja.service");
const { tomarRecordatorios } = require("./services/agenda/agenda.recordatorios");
const pool = require("./config/db");

const app = express();

// Intranet: CORS abierto para permitir acceso desde cualquier dispositivo en la red local (WiFi/LAN)
app.use(cors());
app.use(express.json());

// Servir archivos estáticos locales (imágenes subidas) dinámicamente desde disco
app.use("/uploads", express.static(BASE_UPLOAD_DIR));

// Servir frontend compilado (resolución dinámica para dev y empaquetado)
function getFrontendDistPath() {
  const candidates = [
    path.resolve(__dirname, "../../frontend/dist"),
    path.join(process.resourcesPath || "", "app.asar.unpacked", "frontend", "dist"),
    path.join(process.resourcesPath || "", "frontend", "dist"),
    path.resolve(process.cwd(), "frontend/dist"),
    path.resolve(process.cwd(), "../frontend/dist"),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(path.join(c, "index.html"))) {
      return c;
    }
  }
  return path.resolve(__dirname, "../../frontend/dist");
}

const distPath = getFrontendDistPath();
app.use(express.static(distPath));

// Endpoint de salud
app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, server: "CerrajeriaJMG POS Local" });
});

// Rutas de la aplicación
app.use("/", categoriaRoutes);
app.use("/", itemsRoutes);
app.use("/", ventaRoutes);
app.use("/", cajaRoutes);
app.use("/", usuariosRoutes);
app.use("/", inventarioRoutes);
app.use("/", reportesRoutes);
app.use("/", refaccionesRoutes);
app.use("/", agendaRoutes);
app.use("/", comprasRoutes);

// Swagger UI local
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(SwaggerSpeci));

// Fallback para SPA (Single Page Application):
// Cualquier petición GET que no empiece con /api o /uploads devuelve index.html
app.use((req, res, next) => {
  if (req.method !== "GET") return next();
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
    return next();
  }
  const indexPath = path.join(distPath, "index.html");
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return next();
});

// 404 y errores siempre en JSON (p. ej. errores de multer al subir imágenes)
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Servidor POS Local corriendo en el puerto ${PORT}`);
    console.log(`📡 Accesible localmente en http://localhost:${PORT}`);
    console.log(`📁 Almacenamiento de imágenes montado en: ${BASE_UPLOAD_DIR}`);
    if (fs.existsSync(distPath)) {
      console.log(`💻 Frontend estático servido desde: ${distPath}`);
    }

    let autoCloseRunning = false;
    const runAutoCloseCheck = async (trigger) => {
      if (autoCloseRunning) return;
      autoCloseRunning = true;
      try {
        const result = await CajaService.autoCloseOpenCajaIfNeeded();
        if (result?.closed) {
          console.log(
            `[CajaAutoClose:${trigger}] Caja #${result?.cierre?.id_caja} cerrada automáticamente (${result?.motivo}).`
          );
        }
      } catch (err) {
        console.error(`[CajaAutoClose:${trigger}] Error:`, err.message);
      } finally {
        autoCloseRunning = false;
      }
    };

    // Esperar a que ensureDatabaseSchema termine para no consultar columnas que aún no existen.
    Promise.resolve(pool.schemaReady).finally(() => runAutoCloseCheck("startup"));
    const everyMs = Math.max(30_000, Number(process.env.CAJA_AUTOCLOSE_CHECK_MS) || 60_000);
    setInterval(() => runAutoCloseCheck("interval"), everyMs);

    if (process.env.JMG_AVISOS_ESCRITORIO === "1" && typeof process.send === "function") {
      let recordatoriosEnCurso = false;
      const revisarRecordatoriosAgenda = async (trigger) => {
        if (recordatoriosEnCurso) return;
        recordatoriosEnCurso = true;
        try {
          const avisos = await tomarRecordatorios();
          if (Array.isArray(avisos) && avisos.length > 0 && typeof process.send === "function") {
            process.send({ tipo: "avisos-agenda", avisos });
          }
        } catch (err) {
          console.error(`[AgendaRecordatorios:${trigger}] Error:`, err?.message || err);
        } finally {
          recordatoriosEnCurso = false;
        }
      };

      Promise.resolve(pool.schemaReady).finally(() => {
        revisarRecordatoriosAgenda("startup");
        setInterval(() => revisarRecordatoriosAgenda("interval"), 30_000);
      });
    }
  });
}

module.exports = app;

