const fs = require("fs");
const path = require("path");
const multer = require("multer");

require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

/**
 * Determina la ruta base de almacenamiento de uploads:
 * 1. Variable de entorno UPLOADS_PATH (si está definida).
 * 2. En producción: %APPDATA%/CerrajeriaJMG/uploads (Windows) o fallback según SO.
 * 3. En desarrollo: backend/uploads local.
 */
function getBaseUploadsDir() {
  if (process.env.UPLOADS_PATH && process.env.UPLOADS_PATH.trim() !== "") {
    return path.resolve(process.env.UPLOADS_PATH.trim());
  }

  if (process.env.NODE_ENV === "production") {
    const appData =
      process.env.APPDATA ||
      (process.platform === "darwin"
        ? path.join(process.env.HOME || "", "Library", "Application Support")
        : path.join(process.env.HOME || "", ".config"));
    return path.join(appData, "CerrajeriaJMG", "uploads");
  }

  return path.resolve(__dirname, "../../uploads");
}

const BASE_UPLOAD_DIR = getBaseUploadsDir();
const ITEMS_UPLOAD_DIR = path.join(BASE_UPLOAD_DIR, "items");
const CATEGORIES_UPLOAD_DIR = path.join(BASE_UPLOAD_DIR, "categorias");

// Aseguramos que existan las carpetas de subida en disco (incluyendo items y categorias)
try {
  fs.mkdirSync(ITEMS_UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(CATEGORIES_UPLOAD_DIR, { recursive: true });
} catch (error) {
  console.error("❌ Error al crear directorios de almacenamiento de imágenes:", error);
}

function makeSafeFilename(originalName) {
  const ext = path.extname(originalName || "").toLowerCase();
  const rand = Math.random().toString(16).slice(2);
  return `${Date.now()}-${rand}${ext || ""}`;
}

function makeDiskStorage(dirPath) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, dirPath);
    },
    filename: (req, file, cb) => {
      cb(null, makeSafeFilename(file.originalname));
    },
  });
}

const itemStorage = makeDiskStorage(ITEMS_UPLOAD_DIR);
const categoryStorage = makeDiskStorage(CATEGORIES_UPLOAD_DIR);

const fileFilter = (req, file, cb) => {
  // image/pjpeg, image/jpg e image/x-png los envían algunos navegadores/Windows antiguos para JPG/PNG.
  const allowed = ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/x-png", "image/webp"];
  if (!allowed.includes(String(file.mimetype || "").toLowerCase())) {
    const err = new Error("Formato no permitido. Usa JPG, PNG o WEBP.");
    err.status = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const uploadItemImage = multer({
  storage: itemStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const uploadCategoryImage = multer({
  storage: categoryStorage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = {
  uploadItemImage,
  uploadCategoryImage,
  BASE_UPLOAD_DIR,
  UPLOADS_PATH: BASE_UPLOAD_DIR,
  ITEMS_UPLOAD_DIR,
  CATEGORIES_UPLOAD_DIR,
};
