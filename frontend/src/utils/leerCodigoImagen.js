// Lectura de códigos de barras desde fotos o cuadros de video. Todo corre en el dispositivo:
// el lector (WebAssembly) se sirve desde la propia aplicación y se descarga solo al usar la cámara.
const FORMATOS = ["EAN13", "EAN8", "UPCA", "UPCE", "Code128", "Code39", "QRCode"];
const OPCIONES = { formats: FORMATOS, maxNumberOfSymbols: 1, tryRotate: true, tryInvert: false };

// Una foto de celular pesa demasiado para analizarla completa: primero reducida y, si no se lee, más grande.
const LADOS_FOTO = [1400, 2600];

let lectorPromesa = null;

export function cargarLector() {
  if (!lectorPromesa) {
    lectorPromesa = Promise.all([
      import("zxing-wasm/reader"),
      import("zxing-wasm/reader/zxing_reader.wasm?url"),
    ])
      .then(async ([{ prepareZXingModule, readBarcodes }, { default: urlWasm }]) => {
        await prepareZXingModule({
          overrides: { locateFile: (ruta, prefijo) => (ruta.endsWith(".wasm") ? urlWasm : prefijo + ruta) },
          fireImmediately: true,
        });
        return readBarcodes;
      })
      .catch((err) => {
        lectorPromesa = null;
        throw err;
      });
  }
  return lectorPromesa;
}

function normalizarCodigo(resultado) {
  const texto = String(resultado?.text ?? "").trim();
  // UPC-A es un EAN-13 con un 0 al inicio; los lectores USB entregan los 12 dígitos
  if (/^0\d{12}$/.test(texto) && /^(UPC|EAN)/i.test(String(resultado?.format ?? ""))) return texto.slice(1);
  return texto;
}

export async function leerCodigoDeImageData(imageData, opciones = {}) {
  const readBarcodes = await cargarLector();
  const resultados = await readBarcodes(imageData, { ...OPCIONES, ...opciones });
  const valido = resultados.find((r) => r.isValid && String(r.text ?? "").trim());
  return valido ? normalizarCodigo(valido) : null;
}

function cargarImagen(archivo) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo abrir la foto."));
    };
    img.src = url;
  });
}

/** Devuelve el código encontrado en la foto o null si no se distingue ninguno. */
export async function leerCodigoDeFoto(archivo) {
  const img = await cargarImagen(archivo);
  const ladoMayor = Math.max(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  for (const lado of LADOS_FOTO) {
    const escala = Math.min(1, lado / ladoMayor);
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const codigo = await leerCodigoDeImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (codigo) return codigo;
    if (escala === 1) break;
  }
  return null;
}
