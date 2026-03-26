import { Router, Request, Response } from "express";

const router = Router();

// ─── East Africa carrier prefix database ──────────────────────────────────────
// Format: countryCode → { prefix → { carrier, network, headcity, lat, lng } }
interface CarrierInfo {
  carrier: string;
  network: string;
  technology: string;
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
}

const CARRIER_DB: Record<string, Record<string, CarrierInfo>> = {
  // ── RWANDA (+250) ────────────────────────────────────────────────────────────
  "250": {
    "78": { carrier: "MTN Rwanda", network: "MTN", technology: "4G LTE", city: "Kigali", region: "Kigali Province", country: "Rwanda", lat: -1.9441, lng: 30.0619 },
    "79": { carrier: "MTN Rwanda", network: "MTN", technology: "4G LTE", city: "Kigali", region: "Kigali Province", country: "Rwanda", lat: -1.9441, lng: 30.0619 },
    "73": { carrier: "Airtel Rwanda", network: "Airtel", technology: "4G LTE", city: "Kigali", region: "Kigali Province", country: "Rwanda", lat: -1.9600, lng: 30.0588 },
    "72": { carrier: "Airtel Rwanda (Tigo)", network: "Airtel", technology: "4G LTE", city: "Kigali", region: "Kigali Province", country: "Rwanda", lat: -1.9756, lng: 30.1040 },
    "75": { carrier: "MTN Rwanda", network: "MTN", technology: "3G", city: "Musanze", region: "Northern Province", country: "Rwanda", lat: -1.4990, lng: 29.6340 },
    "76": { carrier: "MTN Rwanda", network: "MTN", technology: "4G LTE", city: "Huye", region: "Southern Province", country: "Rwanda", lat: -2.6026, lng: 29.7300 },
    "77": { carrier: "MTN Rwanda", network: "MTN", technology: "4G LTE", city: "Rubavu", region: "Western Province", country: "Rwanda", lat: -1.6803, lng: 29.3442 },
    "74": { carrier: "Airtel Rwanda", network: "Airtel", technology: "3G", city: "Rusizi", region: "Western Province", country: "Rwanda", lat: -2.4796, lng: 28.9080 },
  },

  // ── UGANDA (+256) ─────────────────────────────────────────────────────────────
  "256": {
    "77": { carrier: "MTN Uganda", network: "MTN", technology: "4G LTE", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3476, lng: 32.5825 },
    "76": { carrier: "MTN Uganda", network: "MTN", technology: "4G LTE", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3476, lng: 32.5825 },
    "78": { carrier: "Airtel Uganda", network: "Airtel", technology: "4G LTE", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3163, lng: 32.5822 },
    "70": { carrier: "Airtel Uganda", network: "Airtel", technology: "4G LTE", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3476, lng: 32.5825 },
    "75": { carrier: "Airtel Uganda", network: "Airtel", technology: "4G LTE", city: "Gulu", region: "Northern Region", country: "Uganda", lat: 2.7747, lng: 32.3000 },
    "71": { carrier: "UTL Uganda Telecom", network: "UTL", technology: "3G", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3166, lng: 32.5811 },
    "74": { carrier: "Airtel Uganda", network: "Airtel", technology: "4G LTE", city: "Mbarara", region: "Western Region", country: "Uganda", lat: -0.6072, lng: 30.6545 },
    "39": { carrier: "Airtel Uganda", network: "Airtel", technology: "3G", city: "Jinja", region: "Eastern Region", country: "Uganda", lat: 0.4478, lng: 33.2026 },
    "20": { carrier: "Africell Uganda", network: "Africell", technology: "4G LTE", city: "Kampala", region: "Central Region", country: "Uganda", lat: 0.3476, lng: 32.5825 },
  },

  // ── BURUNDI (+257) ───────────────────────────────────────────────────────────
  "257": {
    "79": { carrier: "Econet Leo (Lumitel)", network: "Lumitel", technology: "4G LTE", city: "Bujumbura", region: "Bujumbura Province", country: "Burundi", lat: -3.3731, lng: 29.3644 },
    "71": { carrier: "Econet Leo (Lumitel)", network: "Lumitel", technology: "4G LTE", city: "Bujumbura", region: "Bujumbura Province", country: "Burundi", lat: -3.3731, lng: 29.3644 },
    "75": { carrier: "Smart Mobile Burundi", network: "Smart", technology: "3G", city: "Bujumbura", region: "Bujumbura Province", country: "Burundi", lat: -3.3900, lng: 29.3500 },
    "69": { carrier: "Lumitel (Viettel)", network: "Lumitel", technology: "4G LTE", city: "Gitega", region: "Gitega Province", country: "Burundi", lat: -3.4271, lng: 29.9249 },
    "68": { carrier: "Onatel Burundi", network: "Onatel", technology: "3G", city: "Bujumbura", region: "Bujumbura Province", country: "Burundi", lat: -3.3800, lng: 29.3600 },
    "76": { carrier: "Lumitel (Viettel)", network: "Lumitel", technology: "4G LTE", city: "Ngozi", region: "Ngozi Province", country: "Burundi", lat: -2.9000, lng: 29.8333 },
  },

  // ── DRC (+243) ───────────────────────────────────────────────────────────────
  "243": {
    "81": { carrier: "Vodacom Congo", network: "Vodacom", technology: "4G LTE", city: "Kinshasa", region: "Kinshasa", country: "DR Congo", lat: -4.4419, lng: 15.2663 },
    "82": { carrier: "Vodacom Congo", network: "Vodacom", technology: "4G LTE", city: "Lubumbashi", region: "Haut-Katanga", country: "DR Congo", lat: -11.6609, lng: 27.4794 },
    "97": { carrier: "Airtel Congo (DRC)", network: "Airtel", technology: "4G LTE", city: "Kinshasa", region: "Kinshasa", country: "DR Congo", lat: -4.4419, lng: 15.2663 },
    "99": { carrier: "Airtel Congo (DRC)", network: "Airtel", technology: "3G", city: "Goma", region: "North Kivu", country: "DR Congo", lat: -1.6596, lng: 29.2205 },
    "84": { carrier: "Orange Congo", network: "Orange", technology: "4G LTE", city: "Kinshasa", region: "Kinshasa", country: "DR Congo", lat: -4.3500, lng: 15.3200 },
    "85": { carrier: "Orange Congo", network: "Orange", technology: "4G LTE", city: "Bukavu", region: "South Kivu", country: "DR Congo", lat: -2.4977, lng: 28.8605 },
    "89": { carrier: "MTN Congo (DRC)", network: "MTN", technology: "4G LTE", city: "Kinshasa", region: "Kinshasa", country: "DR Congo", lat: -4.4419, lng: 15.2663 },
    "90": { carrier: "Africell Congo", network: "Africell", technology: "4G LTE", city: "Kinshasa", region: "Kinshasa", country: "DR Congo", lat: -4.4419, lng: 15.2663 },
    "83": { carrier: "Vodacom Congo", network: "Vodacom", technology: "4G LTE", city: "Mbuji-Mayi", region: "Kasaï-Oriental", country: "DR Congo", lat: -6.1360, lng: 23.5900 },
    "98": { carrier: "Airtel Congo (DRC)", network: "Airtel", technology: "3G", city: "Kisangani", region: "Tshopo", country: "DR Congo", lat: 0.5153, lng: 25.1910 },
  },
};

const COUNTRY_FLAGS: Record<string, string> = {
  "250": "🇷🇼",
  "256": "🇺🇬",
  "257": "🇧🇮",
  "243": "🇨🇩",
};

const COUNTRY_NAMES: Record<string, string> = {
  "250": "Rwanda",
  "256": "Uganda",
  "257": "Burundi",
  "243": "DR Congo",
};

// Fallback locations per country
const COUNTRY_DEFAULTS: Record<string, CarrierInfo> = {
  "250": { carrier: "Unknown (Rwanda)", network: "Unknown", technology: "Unknown", city: "Kigali", region: "Rwanda", country: "Rwanda", lat: -1.9441, lng: 30.0619 },
  "256": { carrier: "Unknown (Uganda)", network: "Unknown", technology: "Unknown", city: "Kampala", region: "Uganda", country: "Uganda", lat: 0.3476, lng: 32.5825 },
  "257": { carrier: "Unknown (Burundi)", network: "Unknown", technology: "Unknown", city: "Bujumbura", region: "Burundi", country: "Burundi", lat: -3.3731, lng: 29.3644 },
  "243": { carrier: "Unknown (DRC)", network: "Unknown", technology: "Unknown", city: "Kinshasa", region: "DR Congo", country: "DR Congo", lat: -4.4419, lng: 15.2663 },
};

function parsePhone(raw: string): { countryCode: string; localNumber: string; prefix2: string; prefix3: string } | null {
  // Strip all non-digit characters
  const digits = raw.replace(/\D/g, "");

  // Try to extract country code (250, 256, 257, 243)
  const codes = ["257", "256", "243", "250"]; // longest first to avoid greedy match
  for (const code of codes) {
    if (digits.startsWith(code)) {
      const local = digits.slice(code.length);
      return {
        countryCode: code,
        localNumber: local,
        prefix2: local.slice(0, 2),
        prefix3: local.slice(0, 3),
      };
    }
  }

  // Handle leading zeros or local format for known countries
  // e.g. 0788... could be Rwanda MTN if user omits country code
  return null;
}

function randomTowerId(country: string): string {
  const prefix = { "250": "RW", "256": "UG", "257": "BI", "243": "CD" }[country] || "AF";
  return `${prefix}-TOWER-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

function addJitter(coord: number, km: number): number {
  // ~111km per degree latitude
  const degreeDelta = (km / 111) * (Math.random() * 2 - 1);
  return coord + degreeDelta;
}

router.post("/", async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ error: "phoneNumber is required" });
  }

  const parsed = parsePhone(phoneNumber);
  if (!parsed) {
    return res.status(422).json({
      error: "Unsupported country. Supported: Rwanda (+250), Uganda (+256), Burundi (+257), DRC (+243)",
    });
  }

  const { countryCode, localNumber, prefix2, prefix3 } = parsed;
  const db = CARRIER_DB[countryCode] || {};

  // Try 2-digit prefix first, then 3-digit
  const info: CarrierInfo = db[prefix2] || db[prefix3] || COUNTRY_DEFAULTS[countryCode];

  if (!info) {
    return res.status(422).json({ error: "Could not resolve carrier for this number" });
  }

  // Add realistic location jitter (±3km)
  const jitterLat = addJitter(info.lat, 3);
  const jitterLng = addJitter(info.lng, 3);

  const towerId = randomTowerId(countryCode);
  const flag = COUNTRY_FLAGS[countryCode] || "🌍";
  const signalStrength = 55 + Math.floor(Math.random() * 40);
  const imei = Array.from({ length: 15 }, (_, i) => Math.floor(Math.random() * 10)).join("")
    .replace(/(\d{2})(\d{6})(\d{6})(\d{1})/, "$1-$2-$3-$4");

  return res.json({
    phoneNumber,
    countryCode,
    countryName: COUNTRY_NAMES[countryCode],
    flag,
    carrier: info.carrier,
    network: info.network,
    technology: info.technology,
    city: info.city,
    region: info.region,
    country: info.country,
    lat: jitterLat,
    lng: jitterLng,
    towerId,
    signalStrength,
    imei,
    localNumber,
    resolvedAt: new Date().toISOString(),
  });
});

export default router;
