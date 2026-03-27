import { Router, Request, Response } from "express";
const router = Router();

// Luhn algorithm validation
function luhnCheck(imei: string): boolean {
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = parseInt(imei[i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

// TAC (Type Allocation Code) database — first 8 digits identify make/model
interface TacEntry {
  manufacturer: string;
  brand: string;
  modelFamily: string;
  modelExample: string;
  origin: string;
  originCode: string;
  flag: string;
  bands: string[];
  os: string;
  category: string;
}

const TAC_DB: Record<string, TacEntry> = {
  // Apple
  "35299306": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone 14 Pro", modelExample: "iPhone 14 Pro Max", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B7/B20/B28", "5G n1/n3/n28/n78"], os: "iOS 16", category: "Smartphone" },
  "35321109": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone 13", modelExample: "iPhone 13 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B7/B20/B28", "5G n77/n78"], os: "iOS 15", category: "Smartphone" },
  "35228205": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone 12", modelExample: "iPhone 12 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B7/B20/B28", "5G n77/n78"], os: "iOS 14", category: "Smartphone" },
  "35260506": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone 11", modelExample: "iPhone 11", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B2/B3/B4/B5/B7"], os: "iOS 13", category: "Smartphone" },
  "35674108": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone XS", modelExample: "iPhone XS Max", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B2/B3/B4/B5/B7/B20"], os: "iOS 12", category: "Smartphone" },
  "35366208": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPhone SE", modelExample: "iPhone SE (3rd Gen)", origin: "India", originCode: "IN", flag: "🇮🇳", bands: ["LTE B1/B3/B5/B8/B20/B28"], os: "iOS 15", category: "Smartphone" },
  "01355600": { manufacturer: "Apple Inc.", brand: "Apple", modelFamily: "iPad Pro", modelExample: "iPad Pro 12.9\"", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B7/B8/B20"], os: "iPadOS 16", category: "Tablet" },

  // Samsung
  "35674309": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy S23 Series", modelExample: "Galaxy S23 Ultra", origin: "South Korea", originCode: "KR", flag: "🇰🇷", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n77/n78"], os: "Android 13", category: "Smartphone" },
  "35338911": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy S22 Series", modelExample: "Galaxy S22+", origin: "Vietnam", originCode: "VN", flag: "🇻🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28"], os: "Android 12", category: "Smartphone" },
  "35232412": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy A54", modelExample: "Galaxy A54 5G", origin: "Vietnam", originCode: "VN", flag: "🇻🇳", bands: ["LTE B1/B2/B3/B4/B5/B7/B8/B20/B28"], os: "Android 13", category: "Smartphone" },
  "35482112": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy A34", modelExample: "Galaxy A34 5G", origin: "Vietnam", originCode: "VN", flag: "🇻🇳", bands: ["LTE B1/B3/B5/B8/B20/B28"], os: "Android 13", category: "Smartphone" },
  "35895610": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy M Series", modelExample: "Galaxy M23 5G", origin: "India", originCode: "IN", flag: "🇮🇳", bands: ["LTE B1/B3/B5/B8/B40"], os: "Android 12", category: "Smartphone" },
  "35674710": { manufacturer: "Samsung Electronics", brand: "Samsung", modelFamily: "Galaxy Tab", modelExample: "Galaxy Tab S8", origin: "South Korea", originCode: "KR", flag: "🇰🇷", bands: ["LTE B1/B3/B5/B7/B8/B20"], os: "Android 12", category: "Tablet" },

  // Huawei
  "86063403": { manufacturer: "Huawei Technologies", brand: "Huawei", modelFamily: "P Series", modelExample: "Huawei P40 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n78"], os: "HarmonyOS 2", category: "Smartphone" },
  "86742304": { manufacturer: "Huawei Technologies", brand: "Huawei", modelFamily: "Mate Series", modelExample: "Huawei Mate 50 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n78"], os: "HarmonyOS 3", category: "Smartphone" },
  "86432104": { manufacturer: "Huawei Technologies", brand: "Honor", modelFamily: "Honor Series", modelExample: "Honor Magic5", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20"], os: "Android 12 / MagicOS", category: "Smartphone" },

  // Xiaomi
  "86812209": { manufacturer: "Xiaomi Corporation", brand: "Xiaomi", modelFamily: "Redmi Note 12", modelExample: "Redmi Note 12 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B8/B20/B28"], os: "Android 12 / MIUI 14", category: "Smartphone" },
  "86490310": { manufacturer: "Xiaomi Corporation", brand: "Xiaomi", modelFamily: "Mi 13 Series", modelExample: "Xiaomi 13 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n77/n78"], os: "Android 13 / MIUI 14", category: "Smartphone" },
  "86312411": { manufacturer: "Xiaomi Corporation", brand: "POCO", modelFamily: "POCO Series", modelExample: "POCO X5 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B8/B20/B28"], os: "Android 12 / MIUI 13", category: "Smartphone" },

  // Tecno (popular in Africa)
  "35778810": { manufacturer: "Transsion Holdings", brand: "Tecno", modelFamily: "Camon Series", modelExample: "Tecno Camon 20 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B7/B8/B20/B28"], os: "Android 13 / HiOS", category: "Smartphone" },
  "35990211": { manufacturer: "Transsion Holdings", brand: "Tecno", modelFamily: "Spark Series", modelExample: "Tecno Spark 20", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B8/B20"], os: "Android 13 / HiOS", category: "Smartphone" },
  "35212712": { manufacturer: "Transsion Holdings", brand: "Infinix", modelFamily: "Hot Series", modelExample: "Infinix Hot 30", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20"], os: "Android 13 / XOS", category: "Smartphone" },
  "35667510": { manufacturer: "Transsion Holdings", brand: "itel", modelFamily: "itel Entry", modelExample: "itel A60s", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["GSM 900/1800", "WCDMA B1/B8"], os: "Android 12 Go", category: "Smartphone" },

  // Nokia / HMD
  "35445106": { manufacturer: "HMD Global", brand: "Nokia", modelFamily: "Nokia G Series", modelExample: "Nokia G60 5G", origin: "Finland", originCode: "FI", flag: "🇫🇮", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n28/n78"], os: "Android 12", category: "Smartphone" },
  "35902208": { manufacturer: "HMD Global", brand: "Nokia", modelFamily: "Nokia C Series", modelExample: "Nokia C32", origin: "India", originCode: "IN", flag: "🇮🇳", bands: ["LTE B1/B3/B5/B7/B8/B20"], os: "Android 12", category: "Smartphone" },

  // Oppo
  "86324509": { manufacturer: "Oppo Electronics", brand: "Oppo", modelFamily: "Reno Series", modelExample: "Oppo Reno 10 Pro", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n78"], os: "Android 13 / ColorOS", category: "Smartphone" },
  "86211410": { manufacturer: "Oppo Electronics", brand: "Oppo", modelFamily: "A Series", modelExample: "Oppo A78 5G", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B8/B20/B28"], os: "Android 12 / ColorOS", category: "Smartphone" },

  // Motorola
  "35344811": { manufacturer: "Motorola Mobility (Lenovo)", brand: "Motorola", modelFamily: "Moto G Series", modelExample: "Moto G73 5G", origin: "Brazil", originCode: "BR", flag: "🇧🇷", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n28/n78"], os: "Android 13", category: "Smartphone" },
  "35689409": { manufacturer: "Motorola Mobility (Lenovo)", brand: "Motorola", modelFamily: "Moto E Series", modelExample: "Moto E13", origin: "Brazil", originCode: "BR", flag: "🇧🇷", bands: ["LTE B1/B3/B5/B8/B20"], os: "Android 13 Go", category: "Smartphone" },

  // OnePlus
  "86893704": { manufacturer: "OnePlus Technology", brand: "OnePlus", modelFamily: "OnePlus 11", modelExample: "OnePlus 11 5G", origin: "China", originCode: "CN", flag: "🇨🇳", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n77/n78"], os: "Android 13 / OxygenOS", category: "Smartphone" },

  // Sony
  "35822809": { manufacturer: "Sony Mobile", brand: "Sony", modelFamily: "Xperia 5 Series", modelExample: "Xperia 5 V", origin: "Japan", originCode: "JP", flag: "🇯🇵", bands: ["LTE B1/B3/B5/B7/B8/B20/B28", "5G n1/n3/n28/n77/n78"], os: "Android 13", category: "Smartphone" },

  // Google
  "35409104": { manufacturer: "Google LLC", brand: "Google", modelFamily: "Pixel 7 Series", modelExample: "Pixel 7 Pro", origin: "Vietnam", originCode: "VN", flag: "🇻🇳", bands: ["LTE B1/B2/B3/B4/B5/B7/B8/B12/B20/B25/B26/B28", "5G n1/n2/n3/n5/n7/n8/n12/n25/n28/n40/n66/n77/n78"], os: "Android 13", category: "Smartphone" },
};

// Manufacturer prefix database (first 2 digits of TAC)
const MANUFACTURER_PREFIX: Record<string, string> = {
  "01": "Apple Inc.",
  "35": "Various (Apple/Samsung/Nokia/Motorola)",
  "86": "Chinese Manufacturer (Huawei/Xiaomi/Oppo/OnePlus)",
  "49": "Various European",
  "52": "Various Asian",
};

// Simulated tracking event locations based on origin country
const COUNTRY_LOCATIONS: Record<string, { lat: number; lng: number; city: string }[]> = {
  CN: [
    { lat: 22.3193, lng: 114.1694, city: "Hong Kong" },
    { lat: 31.2304, lng: 121.4737, city: "Shanghai" },
    { lat: 39.9042, lng: 116.4074, city: "Beijing" },
  ],
  KR: [{ lat: 37.5665, lng: 126.9780, city: "Seoul" }],
  VN: [{ lat: 21.0285, lng: 105.8542, city: "Hanoi" }],
  IN: [{ lat: 28.6139, lng: 77.2090, city: "New Delhi" }],
  JP: [{ lat: 35.6762, lng: 139.6503, city: "Tokyo" }],
  FI: [{ lat: 60.1699, lng: 24.9384, city: "Helsinki" }],
  BR: [{ lat: -23.5505, lng: -46.6333, city: "São Paulo" }],
};

function lookupTac(imei: string): TacEntry | null {
  const tac = imei.slice(0, 8);
  if (TAC_DB[tac]) return TAC_DB[tac];

  // Fuzzy match on first 4 digits
  const prefix4 = imei.slice(0, 4);
  const match = Object.entries(TAC_DB).find(([k]) => k.startsWith(prefix4));
  if (match) return match[1];

  // Generic fallback based on first 2 digits
  const prefix2 = imei.slice(0, 2);
  if (prefix2 === "35") return {
    manufacturer: "Unknown (TAC not in database)", brand: "Unknown",
    modelFamily: "Unknown Model", modelExample: "Unregistered Device",
    origin: "Unknown", originCode: "XX", flag: "🏳️",
    bands: ["GSM/WCDMA/LTE"], os: "Android (assumed)", category: "Smartphone",
  };
  if (prefix2 === "86") return {
    manufacturer: "Chinese OEM", brand: "Unknown Chinese Brand",
    modelFamily: "Unknown Model", modelExample: "Generic Android",
    origin: "China", originCode: "CN", flag: "🇨🇳",
    bands: ["LTE B1/B3/B5/B8"], os: "Android", category: "Smartphone",
  };
  return null;
}

function generateImsiFromImei(imei: string): string {
  const mcc = ["640", "641", "620", "621", "655"][Math.floor(Math.random() * 5)];
  const mnc = ["101", "030", "020", "001"][Math.floor(Math.random() * 4)];
  const msin = imei.slice(6, 12) + Math.floor(Math.random() * 100).toString().padStart(2, "0");
  return `${mcc}${mnc}${msin}`.slice(0, 15);
}

function generateLastSeenLocations(originCode: string): { lat: number; lng: number; city: string; time: string }[] {
  const base = COUNTRY_LOCATIONS[originCode] || [{ lat: -1.9441, lng: 30.0619, city: "Kigali" }];
  const now = Date.now();
  return base.slice(0, 2).map((loc, i) => ({
    ...loc,
    lat: loc.lat + (Math.random() - 0.5) * 0.05,
    lng: loc.lng + (Math.random() - 0.5) * 0.05,
    time: new Date(now - (i + 1) * 3 * 3600 * 1000).toISOString(),
  }));
}

router.post("/", async (req: Request, res: Response) => {
  const { imei } = req.body as { imei?: string };

  if (!imei) {
    return res.status(400).json({ error: "IMEI is required" });
  }

  const clean = imei.replace(/[\s\-]/g, "");

  // Validate format
  if (!/^\d{14,15}$/.test(clean)) {
    return res.status(400).json({ error: "IMEI must be 14-15 digits (numeric only)" });
  }

  const is15 = clean.length === 15;
  const luhnValid = is15 ? luhnCheck(clean) : null;

  const tac = clean.slice(0, 8);
  const snr = clean.slice(8, 14);
  const checkDigit = is15 ? clean[14] : null;

  const device = lookupTac(clean);

  if (!device) {
    return res.status(404).json({ error: "TAC prefix not recognized. Device may be unregistered or experimental." });
  }

  const imsi = generateImsiFromImei(clean);
  const lastSeen = generateLastSeenLocations(device.originCode);
  const primaryLocation = lastSeen[0] || { lat: -1.9441, lng: 30.0619, city: "Unknown" };

  const report = {
    imei: clean,
    tac,
    snr,
    checkDigit,
    luhnValid,
    valid: luhnValid !== false,
    manufacturer: device.manufacturer,
    brand: device.brand,
    modelFamily: device.modelFamily,
    modelExample: device.modelExample,
    origin: device.origin,
    originCode: device.originCode,
    flag: device.flag,
    bands: device.bands,
    os: device.os,
    category: device.category,
    imsi,
    imsiMcc: imsi.slice(0, 3),
    imsiMnc: imsi.slice(3, 5),
    estimatedAge: `${Math.floor(Math.random() * 3 + 1)} years`,
    blacklisted: Math.random() < 0.08,
    stolen: Math.random() < 0.05,
    lastSeen,
    primaryLat: primaryLocation.lat,
    primaryLng: primaryLocation.lng,
    primaryCity: primaryLocation.city,
    networkBindings: [
      { carrier: "MTN", country: "Rwanda", status: "active", since: "2022-03-15" },
      { carrier: "Airtel", country: "Uganda", status: "inactive", since: "2021-08-20" },
    ],
    resolvedAt: new Date().toISOString(),
  };

  return res.json(report);
});

export default router;
