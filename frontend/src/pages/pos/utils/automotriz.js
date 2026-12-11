import { MODELOS_COMUNES } from "../../../components/items/catalogConstants";

// Diccionarios para detección contextual inteligente por Regex
const KNOWN_BRANDS = [
  "Honda", "Nissan", "Ford", "Chevrolet", "Chevy", "Toyota", "Volkswagen", "VW", 
  "Dodge", "Chrysler", "Jeep", "Renault", "Mazda", "Kia", "Hyundai", "BMW", 
  "Mercedes", "Mercedes Benz", "Audi", "Fiat", "Mitsubishi", "Opel", "Volvo", 
  "Lincoln", "Mercury", "Pontiac", "Buick", "GMC", "Yamaha", "Seat", "Suzuki", 
  "Peugeot", "Subaru", "Ram", "General Motors", "GM"
];

const KNOWN_COMPONENTS = [
  "chapa", "switch", "llavin", "llavín", "control", "carcasa", "chip", 
  "cilindro", "perno", "resorte", "bateria", "batería", "pila", "sensor"
];

// Extrae marca, modelo, año y componente de un texto de servicio mediante Regex
export function extractVehicleContext(serviceText) {
  if (!serviceText) return { brand: "", model: "", year: "", component: "", query: "" };
  const text = String(serviceText).toLowerCase();

  let matchedBrand = "";
  for (const brand of KNOWN_BRANDS) {
    const regex = new RegExp(`\\b${brand.toLowerCase()}\\b`, "i");
    if (regex.test(text)) {
      matchedBrand = brand === "VW" ? "Volkswagen" : brand === "Chevy" ? "Chevrolet" : brand === "GM" ? "General Motors" : brand;
      break;
    }
  }

  // Detectar modelo conocido (priorizando los de la marca detectada, o buscando en todo el diccionario)
  let matchedModel = "";
  const buscarModeloEnLista = (lista) => {
    for (const mod of lista || []) {
      const escaped = mod.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(text)) {
        return mod;
      }
    }
    return "";
  };

  if (matchedBrand && MODELOS_COMUNES[matchedBrand]) {
    matchedModel = buscarModeloEnLista(MODELOS_COMUNES[matchedBrand]);
  }
  if (!matchedModel) {
    for (const [marcaDic, listaModelos] of Object.entries(MODELOS_COMUNES)) {
      const found = buscarModeloEnLista(listaModelos);
      if (found) {
        matchedModel = found;
        if (!matchedBrand) matchedBrand = marcaDic;
        break;
      }
    }
  }

  // Detectar año vehicular de 4 dígitos (1950..año actual+2)
  let matchedYear = "";
  const anioMax = new Date().getFullYear() + 2;
  const yearMatches = String(serviceText).match(/\b(19[5-9]\d|20[0-3]\d)\b/g);
  if (yearMatches) {
    const valido = yearMatches.map(Number).find((y) => y >= 1950 && y <= anioMax);
    if (valido) matchedYear = String(valido);
  }

  let matchedComponent = "";
  for (const comp of KNOWN_COMPONENTS) {
    const regex = new RegExp(`\\b${comp}\\b`, "i");
    if (regex.test(text)) {
      matchedComponent = comp;
      break;
    }
  }

  let query = "";
  if (matchedBrand && matchedComponent) {
    query = `${matchedComponent} ${matchedBrand}`;
  } else if (matchedBrand) {
    query = matchedBrand;
  } else if (matchedComponent) {
    query = matchedComponent;
  }

  return { brand: matchedBrand, model: matchedModel, year: matchedYear, component: matchedComponent, query };
}

// Lista y diccionario de marcas automotrices para filtrado especializado
export const AUTOMOTIVE_BRANDS = [
  { id: "Chevrolet", name: "Chevrolet", match: /\b(?:chevrolet|chevy|suburban|tahoe|silverado|cavalier|spark|aveo|beat|cruze|onix|captiva|s10|colorado|equinox|trax|malibu|camaro|regata)\b/i },
  // Vento Moto va antes que Volkswagen para que "Vento" a secas siga siendo el auto de VW.
  { id: "Vento", name: "Vento Moto", match: /\b(?:vento\s*moto|moto\s*vento)\b/i },
  { id: "Volkswagen", name: "Volkswagen", match: /\b(?:volkswagen|vw|jetta|bora|golf|vento|passat|beetle|tiguan|saveiro|crossfox|pointer|polo|gol\b|amarok|taos)\b/i },
  { id: "Ford", name: "Ford", match: /\b(?:ford|ranger|focus|fiesta|figo|escape|explorer|f-?150|f-?250|lobo|mustang|fusion|transit|ecosport|edge|expedition)\b/i },
  { id: "Nissan", name: "Nissan", match: /\b(?:nissan|tsuru|versa|sentra|tiida|march|np300|frontier|altima|maxima|kicks|x-?trail|rogue|murano|urvan|platina|aprio)\b/i },
  { id: "Honda", name: "Honda", match: /\b(?:honda|civic|accord|cr-?v|hr-?v|city|fit|odyssey|pilot)\b/i },
  { id: "Toyota", name: "Toyota", match: /\b(?:toyota|corolla|camry|hilux|rav-?4|yaris|tacoma|sienna|prius|avanza|hiace|tundra|highlander)\b/i },
  { id: "Kia", name: "Kia", match: /\b(?:kia|rio|forte|sportage|soul|seltos|sorento|k3|k4)\b/i },
  { id: "Hyundai", name: "Hyundai", match: /\b(?:hyundai|grand\s*i10|i10|elantra|tucson|creta|accent|santa\s*fe)\b/i },
  { id: "Mazda", name: "Mazda", match: /\b(?:mazda|cx-?3|cx-?30|cx-?5|cx-?9|mazda\s*[2356])\b/i },
  { id: "Chrysler", name: "Chrysler / Dodge / Jeep", match: /\b(?:chrysler|dodge|jeep|ram|attitude|charger|challenger|grand\s*cherokee|wrangler|compass|journey|pacifica|town\s*&?\s*country|voyager|durango|dakota|liberty|patriot|renegade)\b/i },
  { id: "Renault", name: "Renault", match: /\b(?:renault|duster|clio|logan|sandero|stepway|kwid|kangoo|megane|scenic|trafic|captur|koleos)\b/i },
  { id: "Peugeot", name: "Peugeot", match: /\b(?:peugeot|partner|206|207|208|301|307|308)\b/i },
  { id: "Suzuki", name: "Suzuki", match: /\b(?:suzuki|swift|vitara|grand\s*vitara|s-?cross|ignis|ertiga|ciaz)\b/i },
  { id: "Mitsubishi", name: "Mitsubishi", match: /\b(?:mitsubishi|lancer|mirage|montero|outlander|l200)\b/i },
  { id: "BMW", name: "BMW", match: /\b(?:bmw|mini\s*cooper|mini\b)\b/i },
  { id: "Audi", name: "Audi", match: /\b(?:audi|a1|a3|a4|a5|a6|q2|q3|q5|q7)\b/i },
  { id: "Seat", name: "Seat", match: /\b(?:seat|ibiza|leon|toledo|ateca|arona|cordoba)\b/i },
  { id: "Fiat", name: "Fiat", match: /\b(?:fiat|mobi|palio|argo|ducato|fiat\s*(?:500|uno))\b/i },
  { id: "General Motors", name: "GM / Buick / GMC", match: /\b(?:general\s*motors|gm\b|buick|gmc|acadia|sierra|yukon|enclave)\b/i },
  { id: "Mercedes-Benz", name: "Mercedes-Benz", match: /\b(?:mercedes|mercedes-?benz)\b/i },
  { id: "Volvo", name: "Volvo", match: /\b(?:volvo)\b/i },
  { id: "Italika", name: "Italika", match: /\b(?:italika|ws150|dm200|ft150|rt200)\b/i },
  { id: "Yamaha", name: "Yamaha", match: /\b(?:yamaha|fz|r3|r6|ybr)\b/i },
  { id: "Bajaj", name: "Bajaj", match: /\b(?:bajaj|pulsar|discover|boxer|dominar)\b/i },
  { id: "KTM", name: "KTM", match: /\b(?:ktm|duke)\b/i },
  { id: "Kawasaki", name: "Kawasaki", match: /\b(?:kawasaki|ninja)\b/i },
];

export function extractAutomotiveMetadata(item) {
  if (!item) return { brand: "Otros", buttons: null, mechanism: null };
  const brandText = `${item.CompatibilidadMarca || ""} ${item.Nombre || ""}`.toLowerCase();

  // 1. Detectar Marca
  let detectedBrand = null;
  for (const b of AUTOMOTIVE_BRANDS) {
    if (b.match.test(brandText)) {
      detectedBrand = b.name;
      break;
    }
  }
  if (!detectedBrand && item.CompatibilidadMarca) {
    const first = item.CompatibilidadMarca.split(/[,/]/)[0].trim();
    if (first && first.length > 2 && first.length < 25) {
      detectedBrand = first;
    }
  }

  // 2. Detectar Botones
  const nameLower = (item.Nombre || "").toLowerCase();
  let detectedButtons = null;
  const btnMatch = nameLower.match(/(\d+)\s*(?:btn|btns|bot|botones|boton)/i);
  if (btnMatch) {
    const n = parseInt(btnMatch[1], 10);
    if (n >= 1 && n <= 7) {
      detectedButtons = n >= 5 ? "5+" : String(n);
    }
  }

  // 3. Detectar Mecanismo
  let detectedMechanism = null;
  if (nameLower.includes("abatible")) {
    detectedMechanism = "Abatible";
  } else if (nameLower.includes("presencia") || nameLower.includes("smart") || nameLower.includes("prescencia")) {
    detectedMechanism = "Presencia";
  } else if (nameLower.includes("inserto")) {
    detectedMechanism = "Inserto";
  } else if (nameLower.includes("hueca")) {
    detectedMechanism = "Hueca";
  } else if (nameLower.includes("control") || nameLower.includes("mando")) {
    detectedMechanism = "Control";
  }

  return {
    brand: detectedBrand || "Otros",
    buttons: detectedButtons,
    mechanism: detectedMechanism,
  };
}
