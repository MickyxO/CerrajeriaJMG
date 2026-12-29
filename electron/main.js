const { app, BrowserWindow, Menu, Tray, Notification, nativeImage, dialog, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { fork } = require("child_process");
const { autoUpdater } = require("electron-updater");

// Calibración térmica: Desactivar vista previa lenta de Chromium para abrir directamente
// el diálogo nativo de Windows (PrintDlgEx) respetando los márgenes 0mm de @media print
app.commandLine.appendSwitch("disable-print-preview");

if (process.platform === "win32") {
  app.setAppUserModelId("com.softsmith.cerrajeriajmg");
}

let mainWindow = null;
let tray = null;
let serverProcess = null;
let isQuitting = false;
const notificacionesActivas = new Set();

/**
 * 1. Función de inicialización (Bootstrapping):
 * Verifica la carpeta dinámica en %APPDATA%/CerrajeriaJMG/uploads/.
 * Si no existe o está vacía, copia automáticamente todo el contenido
 * desde process.resourcesPath + '/default-uploads' (producción) o backend/uploads (desarrollo).
 */
function bootstrapUploads() {
  const appData =
    process.env.APPDATA ||
    (process.platform === "darwin"
      ? path.join(process.env.HOME || "", "Library", "Application Support")
      : path.join(process.env.HOME || "", ".config"));

  const targetUploadsDir = path.join(appData, "CerrajeriaJMG", "uploads");

  let shouldCopy = false;

  if (!fs.existsSync(targetUploadsDir)) {
    fs.mkdirSync(targetUploadsDir, { recursive: true });
    shouldCopy = true;
  } else {
    try {
      const entries = fs.readdirSync(targetUploadsDir);
      const hasAnyFiles = entries.some((entry) => {
        if (entry === ".gitkeep") return false;
        const entryPath = path.join(targetUploadsDir, entry);
        const stat = fs.statSync(entryPath);
        if (stat.isDirectory()) {
          const subFiles = fs.readdirSync(entryPath).filter((f) => f !== ".gitkeep");
          return subFiles.length > 0;
        }
        return true;
      });

      if (!hasAnyFiles) {
        shouldCopy = true;
      }
    } catch (err) {
      console.warn("[Bootstrap] Error inspeccionando directorio de uploads:", err.message);
    }
  }

  if (shouldCopy) {
    // En producción empaquetada: process.resourcesPath + '/default-uploads'
    // En entorno de desarrollo: backend/uploads
    const prodSource = path.join(process.resourcesPath, "default-uploads");
    const devSource = path.resolve(__dirname, "../backend/uploads");

    const sourceDir = fs.existsSync(prodSource)
      ? prodSource
      : fs.existsSync(devSource)
      ? devSource
      : null;

    if (sourceDir) {
      try {
        console.log(`[Bootstrap] Copiando imágenes iniciales desde ${sourceDir} a ${targetUploadsDir}...`);
        fs.cpSync(sourceDir, targetUploadsDir, { recursive: true });
        console.log("[Bootstrap] Migración inicial de imágenes completada con éxito.");
      } catch (copyErr) {
        console.error("[Bootstrap] Error copiando imágenes iniciales:", copyErr);
      }
    } else {
      console.log("[Bootstrap] No se encontró carpeta fuente de imágenes por defecto; se omite copia.");
    }
  }

  // Garantizar que las subcarpetas requeridas existan siempre
  fs.mkdirSync(path.join(targetUploadsDir, "items"), { recursive: true });
  fs.mkdirSync(path.join(targetUploadsDir, "categorias"), { recursive: true });

  return targetUploadsDir;
}

const PLANTILLA_CONFIG_ENV = `# ============================================================
# Configuracion de Cerrajeria JMG POS (esta PC)
# ============================================================
# Este archivo vive FUERA del instalador: las actualizaciones NO lo borran
# ni lo sobrescriben. Despues de editarlo, cierra la app por completo
# (icono de la bandeja > "Salir completamente") y vuelve a abrirla.
#
# CONEXION A POSTGRESQL
# Formato: postgresql://USUARIO:CONTRASENA@HOST:PUERTO/BASE_DE_DATOS
#
# Para cambiar la contrasena o usar otro rol (recomendado: el rol "pos_app"
# creado con database/migrations/crear_rol_pos_app.sql), edita la linea
# DATABASE_URL. Ejemplo:
#   DATABASE_URL=postgresql://pos_app:MiClaveSegura@localhost:5432/cerrajeria_prod
#
# Si la contrasena tiene caracteres especiales (@ : / # ? % espacio),
# escribelos codificados: @ = %40, : = %3A, / = %2F, # = %23, ? = %3F, % = %25.
DATABASE_URL=postgresql://postgres:root@localhost:5432/cerrajeria_prod

# Zona horaria del negocio
DB_TIMEZONE=America/Mexico_City
APP_TIMEZONE=America/Mexico_City

# Puerto del servidor (las tabletas se conectan a este puerto)
PORT=3000
`;

/**
 * Ruta del archivo de configuración por máquina: %APPDATA%/CerrajeriaJMG/config.env
 * (misma carpeta base que uploads). Si no existe, lo crea con valores por defecto
 * compatibles con las instalaciones anteriores. Nunca sobrescribe uno existente.
 */
function bootstrapConfig() {
  const configDir = path.join(app.getPath("appData"), "CerrajeriaJMG");
  const configPath = path.join(configDir, "config.env");

  try {
    fs.mkdirSync(configDir, { recursive: true });
    if (!fs.existsSync(configPath)) {
      fs.writeFileSync(configPath, PLANTILLA_CONFIG_ENV, { encoding: "utf8", flag: "wx" });
      console.log(`[Bootstrap] Archivo de configuración creado en ${configPath}`);
    }
  } catch (err) {
    console.warn("[Bootstrap] No se pudo crear config.env:", err.message);
  }

  return configPath;
}

/**
 * Resuelve la ruta hacia el script de inicio del backend Express,
 * contemplando tanto el entorno de desarrollo como el empaquetado final.
 */
function getBackendScriptPath() {
  const candidates = [
    path.join(process.resourcesPath, "app.asar.unpacked", "backend", "src", "index.js"),
    path.join(app.getAppPath(), "backend", "src", "index.js"),
    path.resolve(__dirname, "../backend/src/index.js"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return path.resolve(__dirname, "../backend/src/index.js");
}

/**
 * 2. Levantar el servidor Express de Node.js en segundo plano (child_process.fork)
 */
// Estado de la conexión a PostgreSQL, deducido de los logs del backend (db.js).
// /health responde 200 aunque la BD rechace las credenciales, por eso se observa el log.
let dbEstado = { listo: false, error: null };
let backendSalio = false;
const dbEsperas = [];

function notificarDbEstado() {
  while (dbEsperas.length) dbEsperas.shift()();
}

function observarLogBackend(texto) {
  const s = String(texto);
  if (s.includes("Conexión local establecida con PostgreSQL")) {
    dbEstado = { listo: true, error: null };
    notificarDbEstado();
  } else if (s.includes("Error conectando a PostgreSQL local:")) {
    const m = s.match(/Error conectando a PostgreSQL local:\s*(.*)/);
    dbEstado = { listo: false, error: (m && m[1] ? m[1] : s).trim() };
    notificarDbEstado();
  }
}

/** Espera (máx. timeoutMs) a que el backend informe si pudo conectar a la BD. */
function esperarEstadoDb(timeoutMs = 15000) {
  return new Promise((resolve) => {
    const terminar = () => resolve(dbEstado);
    if (dbEstado.listo || dbEstado.error) return terminar();
    const timer = setTimeout(terminar, timeoutMs);
    dbEsperas.push(() => {
      clearTimeout(timer);
      terminar();
    });
  });
}

function mostrarAvisosAgenda(avisos) {
  if (!Array.isArray(avisos) || avisos.length === 0) return;
  if (typeof Notification?.isSupported === "function" && !Notification.isSupported()) {
    return;
  }

  const iconCandidates = [
    path.join(__dirname, "assets", "icon.ico"),
    path.join(__dirname, "assets", "icon.png"),
    path.resolve(__dirname, "../frontend/public/jmg-logo.jpg"),
  ];
  let iconPath;
  for (const candidate of iconCandidates) {
    if (fs.existsSync(candidate)) {
      iconPath = candidate;
      break;
    }
  }

  for (const aviso of avisos) {
    if (!aviso || typeof aviso.titulo !== "string") continue;
    try {
      const notificacion = new Notification({
        title: aviso.titulo,
        body: typeof aviso.cuerpo === "string" ? aviso.cuerpo : "",
        icon: iconPath,
      });
      notificacionesActivas.add(notificacion);
      const liberar = () => notificacionesActivas.delete(notificacion);
      notificacion.on("close", liberar);
      notificacion.on("click", () => {
        liberar();
        if (mainWindow && !mainWindow.isDestroyed()) {
          if (!mainWindow.isVisible()) mainWindow.show();
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        }
      });
      notificacion.show();
    } catch (err) {
      console.error("[Notificaciones] Error mostrando aviso de agenda:", err?.message || err);
    }
  }
}

function startBackendServer(uploadsPath, configPath) {
  const backendScript = getBackendScriptPath();
  const backendDir = path.dirname(path.dirname(backendScript));

  console.log(`[Main] Iniciando servidor Express desde: ${backendScript}`);
  console.log(`[Main] Directorio de uploads activo: ${uploadsPath}`);
  console.log(`[Main] Archivo de configuración: ${configPath}`);

  serverProcess = fork(backendScript, [], {
    cwd: backendDir,
    env: {
      ...process.env,
      PORT: "3000",
      NODE_ENV: app.isPackaged ? "production" : (process.env.NODE_ENV || "development"),
      UPLOADS_PATH: uploadsPath,
      JMG_CONFIG_PATH: configPath,
      JMG_AVISOS_ESCRITORIO: "1",
    },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });

  serverProcess.on("message", (mensaje) => {
    if (mensaje?.tipo === "avisos-agenda" && Array.isArray(mensaje.avisos)) {
      mostrarAvisosAgenda(mensaje.avisos);
    }
  });

  serverProcess.stdout?.on("data", (data) => {
    process.stdout.write(`[Backend] ${data}`);
    observarLogBackend(data);
  });

  serverProcess.stderr?.on("data", (data) => {
    process.stderr.write(`[Backend ERROR] ${data}`);
    observarLogBackend(data);
  });

  serverProcess.on("exit", (code, signal) => {
    backendSalio = true;
    console.log(`[Backend] Proceso del servidor finalizó con código: ${code}, señal: ${signal}`);
  });
}

/**
 * 3. Mecanismo de sondeo HTTP:
 * Espera a que http://127.0.0.1:3000/health responda 200 OK antes de cargar la ventana.
 */
function waitForServer(url = "http://127.0.0.1:3000/health", timeoutMs = 30000) {
  const startTime = Date.now();
  console.log(`[Main] Esperando que el backend responda en ${url}...`);

  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        if (res.statusCode === 200) {
          console.log(`[Main] Servidor Express activo y saludable en ${url}`);
          resolve();
        } else {
          retry();
        }
      });

      req.on("error", () => retry());

      req.setTimeout(1000, () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (backendSalio) {
        reject(new Error("El servidor local se cerró al iniciar (por ejemplo, por falta de DATABASE_URL en la configuración)."));
      } else if (Date.now() - startTime > timeoutMs) {
        reject(
          new Error(`Tiempo de espera agotado (${timeoutMs}ms) esperando al backend en ${url}`)
        );
      } else {
        setTimeout(check, 250);
      }
    };

    check();
  });
}

/**
 * 4. Crear la ventana nativa (BrowserWindow):
 * Dimensiones 1366x768, sin barra de menú, cargando http://127.0.0.1:3000.
 */
function createWindow() {
  const iconCandidates = [
    path.join(__dirname, "assets", "icon.ico"),
    path.join(__dirname, "assets", "icon.png"),
    path.resolve(__dirname, "../frontend/public/jmg-logo.jpg"),
  ];

  let windowIcon = null;
  for (const candidate of iconCandidates) {
    if (fs.existsSync(candidate)) {
      windowIcon = candidate;
      break;
    }
  }

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    icon: windowIcon || undefined,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Ocultar barra de menú nativa
  mainWindow.setMenuBarVisibility(false);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:" && parsed.host === "wa.me") {
        shell.openExternal(url).catch((err) => {
          console.warn("[Main] No se pudo abrir enlace externo:", err?.message || err);
        });
      }
    } catch {
      // URL inválida: se ignora
    }
    return { action: "deny" };
  });

  // Cargar aplicación local
  mainWindow.loadURL("http://127.0.0.1:3000");

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.focus();

    // Verificación silenciosa de actualizaciones en segundo plano
    if (app.isPackaged) {
      autoUpdater.checkForUpdatesAndNotify().catch((err) => {
        console.warn("[AutoUpdater] Error verificando actualizaciones:", err?.message || err);
      });
    }
  });

  // Interceptar la "X" para ocultar en la bandeja sin matar Express
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();

      if (tray && process.platform === "win32") {
        tray.displayBalloon?.({
          title: "Cerrajería JMG sigue activo",
          content: "El servidor sigue atendiendo a la red local en segundo plano. Puedes abrirlo desde el ícono de la bandeja.",
        });
      }
    }
  });
}

/**
 * 5. Crear el System Tray (Bandeja del sistema) de Windows
 */
function createTray() {
  if (tray) return;

  const iconCandidates = [
    path.join(__dirname, "assets", "icon.ico"),
    path.join(__dirname, "assets", "icon.png"),
    path.resolve(__dirname, "../frontend/public/jmg-logo.jpg"),
  ];

  let selectedIconPath = null;
  for (const candidate of iconCandidates) {
    if (fs.existsSync(candidate)) {
      selectedIconPath = candidate;
      break;
    }
  }

  try {
    if (selectedIconPath) {
      tray = new Tray(selectedIconPath);
    } else {
      tray = new Tray(nativeImage.createEmpty());
    }
  } catch (err) {
    console.error("[Tray] Error creando System Tray:", err);
    try {
      const fallbackImg = nativeImage.createFromPath(selectedIconPath);
      tray = new Tray(fallbackImg);
    } catch (e2) {
      console.error("[Tray] Fallback de Tray falló:", e2);
      return;
    }
  }

  tray.setToolTip("Cerrajería JMG - Servidor POS Activo");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Abrir Cerrajería JMG",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: "Servidor Intranet: http://localhost:3000",
      enabled: false,
    },
    { type: "separator" },
    {
      label: "Ocultar en la bandeja",
      click: () => {
        if (mainWindow) {
          mainWindow.hide();
        }
      },
    },
    { type: "separator" },
    {
      label: "Salir completamente",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on("click", () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });

  tray.on("double-click", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

/**
 * 6. Calibración de impresión térmica:
 * Permite invocar la impresión forzando márgenes cero a nivel de motor Chromium
 * para respetar exactamente los 48mm del CSS sin recortes parásitos.
 */
ipcMain.handle("print-ticket", async (event, customOptions = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { success: false, error: "Ventana no encontrada" };

  return new Promise((resolve) => {
    win.webContents.print(
      {
        silent: customOptions.silent || false,
        printBackground: true,
        margins: { marginType: "none" },
        ...customOptions,
      },
      (success, failureReason) => {
        resolve({ success, failureReason });
      }
    );
  });
});

/**
 * 7. Configuración de Actualizaciones Automáticas (electron-updater)
 */
function setupAutoUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("checking-for-update", () => {
    console.log("[AutoUpdater] Buscando actualizaciones en GitHub Releases...");
  });

  autoUpdater.on("update-available", (info) => {
    console.log(`[AutoUpdater] Nueva versión disponible: ${info.version}. Descargando silenciosamente...`);
  });

  autoUpdater.on("update-not-available", () => {
    console.log("[AutoUpdater] El sistema se encuentra en la última versión.");
  });

  autoUpdater.on("error", (err) => {
    console.warn("[AutoUpdater] Notificación de auto-actualización:", err?.message || err);
  });

  // Escuchar evento update-downloaded y solicitar confirmación al usuario
  autoUpdater.on("update-downloaded", (info) => {
    console.log(`[AutoUpdater] Actualización v${info.version} lista para instalar.`);

    dialog
      .showMessageBox(mainWindow || null, {
        type: "info",
        title: "Actualización disponible",
        message: `Se ha descargado una nueva versión (${info.version}) de Cerrajería JMG.`,
        detail:
          "La actualización está lista para aplicarse. ¿Deseas reiniciar la aplicación ahora para instalarla?",
        buttons: ["Reiniciar e instalar", "Más tarde"],
        defaultId: 0,
        cancelId: 1,
      })
      .then((result) => {
        if (result.response === 0) {
          isQuitting = true;
          autoUpdater.quitAndInstall();
        }
      });
  });
}

/**
 * Control de Instancia Única (Single Instance Lock)
 * Evita que se abra más de una instancia del sistema a la vez.
 */
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  console.log("[Main] Ya hay una instancia de Cerrajería JMG en ejecución. Saliendo...");
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    let configPath = null;
    try {
      // Paso 1: Migración e inicialización de imágenes (Bootstrapping) y config por máquina
      const uploadsDir = bootstrapUploads();
      configPath = bootstrapConfig();

      // Paso 2: Levantar el servidor Express en segundo plano
      startBackendServer(uploadsDir, configPath);

      // Paso 3: Inicializar la bandeja del sistema
      createTray();

      // Paso 4: Inicializar eventos de actualización automática
      setupAutoUpdater();

      // Paso 5: Esperar a que Express responda 200 OK en /health
      await waitForServer("http://127.0.0.1:3000/health", 30000);

      // Paso 5b: /health responde aunque PostgreSQL rechace el usuario/contraseña,
      // así que se verifica el estado de la conexión a la BD antes de abrir la ventana.
      const estadoDb = await esperarEstadoDb(15000);
      if (estadoDb.error) {
        const e = new Error(`No se pudo conectar a la base de datos (${estadoDb.error}).`);
        e.esErrorDb = true;
        throw e;
      }

      // Paso 6: Mostrar la ventana de Electron
      createWindow();
    } catch (err) {
      console.error("[Main] Error crítico durante el inicio:", err);
      const rutaCfg = configPath || "%APPDATA%\\CerrajeriaJMG\\config.env";
      dialog.showErrorBox(
        "Error al iniciar Cerrajería JMG",
        `No fue posible iniciar el servidor local:\n\n${err.message}\n\n` +
          `Revise la configuración de la base de datos (usuario, contraseña, puerto) en el archivo:\n${rutaCfg}\n` +
          `(línea DATABASE_URL). Verifique también que el servicio de PostgreSQL esté en ejecución. ` +
          `Después de corregirlo, abra la aplicación de nuevo.`
      );
      isQuitting = true;
      app.quit();
    }
  });

  app.on("before-quit", () => {
    isQuitting = true;
    if (serverProcess) {
      console.log("[Main] Deteniendo proceso del servidor Express...");
      try {
        serverProcess.kill("SIGTERM");
      } catch (err) {
        console.error("[Main] Error finalizando Express:", err);
      }
    }
  });

  app.on("window-all-closed", () => {
    // En Windows se mantiene activo en la bandeja; no cerramos la app.
    // Solo se cierra mediante la opción "Salir completamente" del Tray.
  });
}

