import { Router, Request, Response } from "express";
import { parsePhoneNumber } from "awesome-phonenumber";

const router = Router();

// ─── Country → real capital coordinates + metadata ────────────────────────────
interface CountryInfo {
  name: string;
  capital: string;
  lat: number;
  lng: number;
  flag: string;
  callingCode: string;
  timezones: string[];
}

const COUNTRY_DB: Record<string, CountryInfo> = {
  US: { name: "United States", capital: "Washington, D.C.", lat: 38.8951, lng: -77.0364, flag: "🇺🇸", callingCode: "1", timezones: ["America/New_York", "America/Los_Angeles"] },
  CA: { name: "Canada", capital: "Ottawa", lat: 45.4215, lng: -75.6972, flag: "🇨🇦", callingCode: "1", timezones: ["America/Toronto"] },
  GB: { name: "United Kingdom", capital: "London", lat: 51.5074, lng: -0.1278, flag: "🇬🇧", callingCode: "44", timezones: ["Europe/London"] },
  IE: { name: "Ireland", capital: "Dublin", lat: 53.3498, lng: -6.2603, flag: "🇮🇪", callingCode: "353", timezones: ["Europe/Dublin"] },
  FR: { name: "France", capital: "Paris", lat: 48.8566, lng: 2.3522, flag: "🇫🇷", callingCode: "33", timezones: ["Europe/Paris"] },
  DE: { name: "Germany", capital: "Berlin", lat: 52.5200, lng: 13.4050, flag: "🇩🇪", callingCode: "49", timezones: ["Europe/Berlin"] },
  IT: { name: "Italy", capital: "Rome", lat: 41.9028, lng: 12.4964, flag: "🇮🇹", callingCode: "39", timezones: ["Europe/Rome"] },
  ES: { name: "Spain", capital: "Madrid", lat: 40.4168, lng: -3.7038, flag: "🇪🇸", callingCode: "34", timezones: ["Europe/Madrid"] },
  PT: { name: "Portugal", capital: "Lisbon", lat: 38.7223, lng: -9.1393, flag: "🇵🇹", callingCode: "351", timezones: ["Europe/Lisbon"] },
  NL: { name: "Netherlands", capital: "Amsterdam", lat: 52.3676, lng: 4.9041, flag: "🇳🇱", callingCode: "31", timezones: ["Europe/Amsterdam"] },
  BE: { name: "Belgium", capital: "Brussels", lat: 50.8503, lng: 4.3517, flag: "🇧🇪", callingCode: "32", timezones: ["Europe/Brussels"] },
  CH: { name: "Switzerland", capital: "Bern", lat: 46.9480, lng: 7.4474, flag: "🇨🇭", callingCode: "41", timezones: ["Europe/Zurich"] },
  AT: { name: "Austria", capital: "Vienna", lat: 48.2082, lng: 16.3738, flag: "🇦🇹", callingCode: "43", timezones: ["Europe/Vienna"] },
  SE: { name: "Sweden", capital: "Stockholm", lat: 59.3293, lng: 18.0686, flag: "🇸🇪", callingCode: "46", timezones: ["Europe/Stockholm"] },
  NO: { name: "Norway", capital: "Oslo", lat: 59.9139, lng: 10.7522, flag: "🇳🇴", callingCode: "47", timezones: ["Europe/Oslo"] },
  DK: { name: "Denmark", capital: "Copenhagen", lat: 55.6761, lng: 12.5683, flag: "🇩🇰", callingCode: "45", timezones: ["Europe/Copenhagen"] },
  FI: { name: "Finland", capital: "Helsinki", lat: 60.1699, lng: 24.9384, flag: "🇫🇮", callingCode: "358", timezones: ["Europe/Helsinki"] },
  PL: { name: "Poland", capital: "Warsaw", lat: 52.2297, lng: 21.0122, flag: "🇵🇱", callingCode: "48", timezones: ["Europe/Warsaw"] },
  CZ: { name: "Czechia", capital: "Prague", lat: 50.0755, lng: 14.4378, flag: "🇨🇿", callingCode: "420", timezones: ["Europe/Prague"] },
  GR: { name: "Greece", capital: "Athens", lat: 37.9838, lng: 23.7275, flag: "🇬🇷", callingCode: "30", timezones: ["Europe/Athens"] },
  TR: { name: "Turkey", capital: "Ankara", lat: 39.9334, lng: 32.8597, flag: "🇹🇷", callingCode: "90", timezones: ["Europe/Istanbul"] },
  RU: { name: "Russia", capital: "Moscow", lat: 55.7558, lng: 37.6176, flag: "🇷🇺", callingCode: "7", timezones: ["Europe/Moscow"] },
  UA: { name: "Ukraine", capital: "Kyiv", lat: 50.4501, lng: 30.5234, flag: "🇺🇦", callingCode: "380", timezones: ["Europe/Kyiv"] },
  // ── Africa ──────────────────────────────────────────────────────────────────
  EG: { name: "Egypt", capital: "Cairo", lat: 30.0444, lng: 31.2357, flag: "🇪🇬", callingCode: "20", timezones: ["Africa/Cairo"] },
  MA: { name: "Morocco", capital: "Rabat", lat: 34.0209, lng: -6.8417, flag: "🇲🇦", callingCode: "212", timezones: ["Africa/Casablanca"] },
  ZA: { name: "South Africa", capital: "Johannesburg", lat: -26.2041, lng: 28.0473, flag: "🇿🇦", callingCode: "27", timezones: ["Africa/Johannesburg"] },
  NG: { name: "Nigeria", capital: "Lagos", lat: 6.5244, lng: 3.3792, flag: "🇳🇬", callingCode: "234", timezones: ["Africa/Lagos"] },
  KE: { name: "Kenya", capital: "Nairobi", lat: -1.2921, lng: 36.8219, flag: "🇰🇪", callingCode: "254", timezones: ["Africa/Nairobi"] },
  ET: { name: "Ethiopia", capital: "Addis Ababa", lat: 9.0320, lng: 38.7421, flag: "🇪🇹", callingCode: "251", timezones: ["Africa/Addis_Ababa"] },
  TZ: { name: "Tanzania", capital: "Dar es Salaam", lat: -6.7924, lng: 39.2083, flag: "🇹🇿", callingCode: "255", timezones: ["Africa/Dar_es_Salaam"] },
  RW: { name: "Rwanda", capital: "Kigali", lat: -1.9441, lng: 30.0619, flag: "🇷🇼", callingCode: "250", timezones: ["Africa/Kigali"] },
  UG: { name: "Uganda", capital: "Kampala", lat: 0.3476, lng: 32.5825, flag: "🇺🇬", callingCode: "256", timezones: ["Africa/Kampala"] },
  BI: { name: "Burundi", capital: "Bujumbura", lat: -3.3731, lng: 29.3644, flag: "🇧🇮", callingCode: "257", timezones: ["Africa/Bujumbura"] },
  CD: { name: "DR Congo", capital: "Kinshasa", lat: -4.4419, lng: 15.2663, flag: "🇨🇩", callingCode: "243", timezones: ["Africa/Kinshasa"] },
  GH: { name: "Ghana", capital: "Accra", lat: 5.6037, lng: -0.1870, flag: "🇬🇭", callingCode: "233", timezones: ["Africa/Accra"] },
  SN: { name: "Senegal", capital: "Dakar", lat: 14.7167, lng: -17.4677, flag: "🇸🇳", callingCode: "221", timezones: ["Africa/Dakar"] },
  CI: { name: "Côte d'Ivoire", capital: "Abidjan", lat: 5.3600, lng: -4.0083, flag: "🇨🇮", callingCode: "225", timezones: ["Africa/Abidjan"] },
  CM: { name: "Cameroon", capital: "Yaoundé", lat: 3.8480, lng: 11.5021, flag: "🇨🇲", callingCode: "237", timezones: ["Africa/Douala"] },
  DZ: { name: "Algeria", capital: "Algiers", lat: 36.7372, lng: 3.0865, flag: "🇩🇿", callingCode: "213", timezones: ["Africa/Algiers"] },
  TN: { name: "Tunisia", capital: "Tunis", lat: 36.8065, lng: 10.1815, flag: "🇹🇳", callingCode: "216", timezones: ["Africa/Tunis"] },
  ZM: { name: "Zambia", capital: "Lusaka", lat: -15.4167, lng: 28.2833, flag: "🇿🇲", callingCode: "260", timezones: ["Africa/Lusaka"] },
  ZW: { name: "Zimbabwe", capital: "Harare", lat: -17.8252, lng: 31.0335, flag: "🇿🇼", callingCode: "263", timezones: ["Africa/Harare"] },
  MZ: { name: "Mozambique", capital: "Maputo", lat: -25.9653, lng: 32.5892, flag: "🇲🇿", callingCode: "258", timezones: ["Africa/Maputo"] },
  AO: { name: "Angola", capital: "Luanda", lat: -8.8368, lng: 13.2343, flag: "🇦🇴", callingCode: "244", timezones: ["Africa/Luanda"] },
  MG: { name: "Madagascar", capital: "Antananarivo", lat: -18.9137, lng: 47.5361, flag: "🇲🇬", callingCode: "261", timezones: ["Indian/Antananarivo"] },
  SD: { name: "Sudan", capital: "Khartoum", lat: 15.5007, lng: 32.5599, flag: "🇸🇩", callingCode: "249", timezones: ["Africa/Khartoum"] },
  LY: { name: "Libya", capital: "Tripoli", lat: 32.9020, lng: 13.1800, flag: "🇱🇾", callingCode: "218", timezones: ["Africa/Tripoli"] },
  // ── Middle East ──────────────────────────────────────────────────────────────
  AE: { name: "United Arab Emirates", capital: "Dubai", lat: 25.2048, lng: 55.2708, flag: "🇦🇪", callingCode: "971", timezones: ["Asia/Dubai"] },
  SA: { name: "Saudi Arabia", capital: "Riyadh", lat: 24.7136, lng: 46.6753, flag: "🇸🇦", callingCode: "966", timezones: ["Asia/Riyadh"] },
  QA: { name: "Qatar", capital: "Doha", lat: 25.2854, lng: 51.5310, flag: "🇶🇦", callingCode: "974", timezones: ["Asia/Qatar"] },
  KW: { name: "Kuwait", capital: "Kuwait City", lat: 29.3759, lng: 47.9774, flag: "🇰🇼", callingCode: "965", timezones: ["Asia/Kuwait"] },
  BH: { name: "Bahrain", capital: "Manama", lat: 26.2285, lng: 50.5860, flag: "🇧🇭", callingCode: "973", timezones: ["Asia/Bahrain"] },
  OM: { name: "Oman", capital: "Muscat", lat: 23.5859, lng: 58.4059, flag: "🇴🇲", callingCode: "968", timezones: ["Asia/Muscat"] },
  JO: { name: "Jordan", capital: "Amman", lat: 31.9454, lng: 35.9284, flag: "🇯🇴", callingCode: "962", timezones: ["Asia/Amman"] },
  LB: { name: "Lebanon", capital: "Beirut", lat: 33.8938, lng: 35.5018, flag: "🇱🇧", callingCode: "961", timezones: ["Asia/Beirut"] },
  IL: { name: "Israel", capital: "Tel Aviv", lat: 32.0853, lng: 34.7818, flag: "🇮🇱", callingCode: "972", timezones: ["Asia/Jerusalem"] },
  IR: { name: "Iran", capital: "Tehran", lat: 35.6892, lng: 51.3890, flag: "🇮🇷", callingCode: "98", timezones: ["Asia/Tehran"] },
  IQ: { name: "Iraq", capital: "Baghdad", lat: 33.3152, lng: 44.3661, flag: "🇮🇶", callingCode: "964", timezones: ["Asia/Baghdad"] },
  // ── Asia ─────────────────────────────────────────────────────────────────────
  CN: { name: "China", capital: "Beijing", lat: 39.9042, lng: 116.4074, flag: "🇨🇳", callingCode: "86", timezones: ["Asia/Shanghai"] },
  JP: { name: "Japan", capital: "Tokyo", lat: 35.6762, lng: 139.6503, flag: "🇯🇵", callingCode: "81", timezones: ["Asia/Tokyo"] },
  KR: { name: "South Korea", capital: "Seoul", lat: 37.5665, lng: 126.9780, flag: "🇰🇷", callingCode: "82", timezones: ["Asia/Seoul"] },
  IN: { name: "India", capital: "New Delhi", lat: 28.6139, lng: 77.2090, flag: "🇮🇳", callingCode: "91", timezones: ["Asia/Kolkata"] },
  PK: { name: "Pakistan", capital: "Islamabad", lat: 33.6844, lng: 73.0479, flag: "🇵🇰", callingCode: "92", timezones: ["Asia/Karachi"] },
  BD: { name: "Bangladesh", capital: "Dhaka", lat: 23.8103, lng: 90.4125, flag: "🇧🇩", callingCode: "880", timezones: ["Asia/Dhaka"] },
  ID: { name: "Indonesia", capital: "Jakarta", lat: -6.2088, lng: 106.8456, flag: "🇮🇩", callingCode: "62", timezones: ["Asia/Jakarta"] },
  TH: { name: "Thailand", capital: "Bangkok", lat: 13.7563, lng: 100.5018, flag: "🇹🇭", callingCode: "66", timezones: ["Asia/Bangkok"] },
  VN: { name: "Vietnam", capital: "Ho Chi Minh City", lat: 10.8231, lng: 106.6297, flag: "🇻🇳", callingCode: "84", timezones: ["Asia/Ho_Chi_Minh"] },
  PH: { name: "Philippines", capital: "Manila", lat: 14.5995, lng: 120.9842, flag: "🇵🇭", callingCode: "63", timezones: ["Asia/Manila"] },
  MY: { name: "Malaysia", capital: "Kuala Lumpur", lat: 3.1390, lng: 101.6869, flag: "🇲🇾", callingCode: "60", timezones: ["Asia/Kuala_Lumpur"] },
  SG: { name: "Singapore", capital: "Singapore", lat: 1.3521, lng: 103.8198, flag: "🇸🇬", callingCode: "65", timezones: ["Asia/Singapore"] },
  HK: { name: "Hong Kong", capital: "Hong Kong", lat: 22.3193, lng: 114.1694, flag: "🇭🇰", callingCode: "852", timezones: ["Asia/Hong_Kong"] },
  TW: { name: "Taiwan", capital: "Taipei", lat: 25.0330, lng: 121.5654, flag: "🇹🇼", callingCode: "886", timezones: ["Asia/Taipei"] },
  AF: { name: "Afghanistan", capital: "Kabul", lat: 34.5553, lng: 69.2075, flag: "🇦🇫", callingCode: "93", timezones: ["Asia/Kabul"] },
  // ── Oceania ───────────────────────────────────────────────────────────────────
  AU: { name: "Australia", capital: "Sydney", lat: -33.8688, lng: 151.2093, flag: "🇦🇺", callingCode: "61", timezones: ["Australia/Sydney"] },
  NZ: { name: "New Zealand", capital: "Wellington", lat: -41.2865, lng: 174.7762, flag: "🇳🇿", callingCode: "64", timezones: ["Pacific/Auckland"] },
  // ── Americas ──────────────────────────────────────────────────────────────────
  MX: { name: "Mexico", capital: "Mexico City", lat: 19.4326, lng: -99.1332, flag: "🇲🇽", callingCode: "52", timezones: ["America/Mexico_City"] },
  BR: { name: "Brazil", capital: "São Paulo", lat: -23.5505, lng: -46.6333, flag: "🇧🇷", callingCode: "55", timezones: ["America/Sao_Paulo"] },
  AR: { name: "Argentina", capital: "Buenos Aires", lat: -34.6037, lng: -58.3816, flag: "🇦🇷", callingCode: "54", timezones: ["America/Argentina/Buenos_Aires"] },
  CL: { name: "Chile", capital: "Santiago", lat: -33.4489, lng: -70.6693, flag: "🇨🇱", callingCode: "56", timezones: ["America/Santiago"] },
  CO: { name: "Colombia", capital: "Bogotá", lat: 4.7110, lng: -74.0721, flag: "🇨🇴", callingCode: "57", timezones: ["America/Bogota"] },
  PE: { name: "Peru", capital: "Lima", lat: -12.0464, lng: -77.0428, flag: "🇵🇪", callingCode: "51", timezones: ["America/Lima"] },
  HU: { name: "Hungary", capital: "Budapest", lat: 47.4979, lng: 19.0402, flag: "🇭🇺", callingCode: "36", timezones: ["Europe/Budapest"] },
  RO: { name: "Romania", capital: "Bucharest", lat: 44.4268, lng: 26.1025, flag: "🇷🇴", callingCode: "40", timezones: ["Europe/Bucharest"] },
  BG: { name: "Bulgaria", capital: "Sofia", lat: 42.6977, lng: 23.3219, flag: "🇧🇬", callingCode: "359", timezones: ["Europe/Sofia"] },
  HR: { name: "Croatia", capital: "Zagreb", lat: 45.8150, lng: 15.9819, flag: "🇭🇷", callingCode: "385", timezones: ["Europe/Zagreb"] },
  RS: { name: "Serbia", capital: "Belgrade", lat: 44.7866, lng: 20.4489, flag: "🇷🇸", callingCode: "381", timezones: ["Europe/Belgrade"] },
  GG: { name: "Guernsey", capital: "Saint Peter Port", lat: 49.4555, lng: -2.5368, flag: "🇬🇬", callingCode: "44", timezones: ["Europe/Guernsey"] },
  JE: { name: "Jersey", capital: "Saint Helier", lat: 49.1869, lng: -2.1066, flag: "🇯🇪", callingCode: "44", timezones: ["Europe/Jersey"] },
  IM: { name: "Isle of Man", capital: "Douglas", lat: 54.1509, lng: -4.4814, flag: "🇮🇲", callingCode: "44", timezones: ["Europe/Isle_of_Man"] },
  PR: { name: "Puerto Rico", capital: "San Juan", lat: 18.4655, lng: -66.1057, flag: "🇵🇷", callingCode: "1", timezones: ["America/Puerto_Rico"] },
};

// ─── Carrier prefix database ──────────────────────────────────────────────────
// Maps "<ISO>:<national-prefix>" → carrier name.
// Sources: ITU national number plan documents + telecom regulator allocations.
const CARRIER_DB: Record<string, string> = {
  // ── Rwanda (RURA allocations) ─────────────────────────────────────────────
  "RW:72": "Airtel Rwanda",
  "RW:73": "MTN Rwanda",
  "RW:75": "Airtel Rwanda",
  "RW:76": "Airtel Rwanda",
  "RW:78": "MTN Rwanda",
  "RW:79": "Airtel Rwanda",
  // ── Uganda (UCC allocations) ──────────────────────────────────────────────
  "UG:70": "Airtel Uganda",
  "UG:74": "Africell Uganda",
  "UG:75": "Airtel Uganda",
  "UG:76": "Africell Uganda",
  "UG:77": "MTN Uganda",
  "UG:78": "MTN Uganda",
  "UG:200": "MTN Uganda",
  "UG:312": "Airtel Uganda",
  // ── Burundi (ARCT allocations) ────────────────────────────────────────────
  "BI:61": "Onatel Burundi",
  "BI:68": "Econet Leo",
  "BI:69": "Econet Leo",
  "BI:71": "Lumitel (Viettel)",
  "BI:76": "Smart Mobile",
  "BI:77": "Onatel Burundi",
  "BI:79": "Lumitel (Viettel)",
  // ── DR Congo (ARPTC allocations) ──────────────────────────────────────────
  "CD:81": "Vodacom Congo",
  "CD:82": "Vodacom Congo",
  "CD:83": "Vodacom Congo",
  "CD:84": "Orange RDC",
  "CD:85": "Orange RDC",
  "CD:89": "Orange RDC",
  "CD:90": "Africell RDC",
  "CD:97": "Airtel RDC",
  "CD:99": "Airtel RDC",
  // ── Kenya (CA allocations) ────────────────────────────────────────────────
  "KE:70": "Safaricom",
  "KE:71": "Safaricom",
  "KE:72": "Safaricom",
  "KE:74": "Safaricom",
  "KE:79": "Safaricom",
  "KE:73": "Airtel Kenya",
  "KE:75": "Telkom Kenya",
  "KE:77": "Telkom Kenya",
  "KE:78": "Airtel Kenya",
  "KE:110": "Safaricom",
  "KE:111": "Airtel Kenya",
  // ── Tanzania (TCRA allocations) ───────────────────────────────────────────
  "TZ:65": "Tigo Tanzania",
  "TZ:67": "Tigo Tanzania",
  "TZ:68": "Airtel Tanzania",
  "TZ:69": "Airtel Tanzania",
  "TZ:71": "Tigo Tanzania",
  "TZ:74": "Vodacom Tanzania",
  "TZ:75": "Vodacom Tanzania",
  "TZ:76": "Vodacom Tanzania",
  "TZ:78": "Airtel Tanzania",
  "TZ:77": "Halotel Tanzania",
  "TZ:62": "TTCL (Halopesa)",
  // ── Nigeria (NCC allocations) ─────────────────────────────────────────────
  "NG:701": "Airtel Nigeria",
  "NG:802": "Airtel Nigeria",
  "NG:803": "MTN Nigeria",
  "NG:805": "Glo Mobile",
  "NG:806": "MTN Nigeria",
  "NG:807": "Glo Mobile",
  "NG:808": "Airtel Nigeria",
  "NG:809": "9mobile",
  "NG:811": "Glo Mobile",
  "NG:812": "Airtel Nigeria",
  "NG:813": "MTN Nigeria",
  "NG:814": "MTN Nigeria",
  "NG:815": "Glo Mobile",
  "NG:816": "MTN Nigeria",
  "NG:817": "9mobile",
  "NG:818": "9mobile",
  "NG:902": "Airtel Nigeria",
  "NG:903": "MTN Nigeria",
  "NG:905": "Glo Mobile",
  "NG:906": "MTN Nigeria",
  "NG:907": "Airtel Nigeria",
  "NG:908": "9mobile",
  "NG:909": "9mobile",
  // ── South Africa (ICASA allocations) ─────────────────────────────────────
  "ZA:60": "Telkom Mobile SA",
  "ZA:61": "Telkom Mobile SA",
  "ZA:72": "Vodacom SA",
  "ZA:73": "MTN SA",
  "ZA:74": "Cell C",
  "ZA:76": "Telkom Mobile SA",
  "ZA:78": "MTN SA",
  "ZA:79": "Vodacom SA",
  "ZA:81": "Telkom Mobile SA",
  "ZA:82": "Vodacom SA",
  "ZA:83": "MTN SA",
  "ZA:84": "Cell C",
  // ── Ghana (NCA allocations) ───────────────────────────────────────────────
  "GH:20": "Vodafone Ghana",
  "GH:24": "MTN Ghana",
  "GH:26": "AirtelTigo",
  "GH:27": "AirtelTigo",
  "GH:50": "Vodafone Ghana",
  "GH:54": "MTN Ghana",
  "GH:55": "MTN Ghana",
  "GH:56": "AirtelTigo",
  "GH:57": "AirtelTigo",
  "GH:59": "MTN Ghana",
  // ── Egypt (NTRA allocations) ──────────────────────────────────────────────
  "EG:10": "Vodafone Egypt",
  "EG:11": "Etisalat Misr (e&)",
  "EG:12": "Orange Egypt",
  "EG:15": "WE (Telecom Egypt)",
  // ── Ethiopia (ECA allocations) ────────────────────────────────────────────
  "ET:91": "Ethio Telecom",
  "ET:92": "Safaricom Ethiopia",
  "ET:93": "Ethio Telecom",
  "ET:94": "Ethio Telecom",
  "ET:95": "Safaricom Ethiopia",
  "ET:96": "Ethio Telecom",
  // ── Morocco ───────────────────────────────────────────────────────────────
  "MA:60": "Maroc Telecom",
  "MA:61": "Orange Maroc",
  "MA:62": "Inwi",
  "MA:63": "Maroc Telecom",
  "MA:64": "Orange Maroc",
  "MA:65": "Inwi",
  "MA:66": "Maroc Telecom",
  "MA:67": "Orange Maroc",
  "MA:68": "Inwi",
  // ── United Kingdom (Ofcom allocations) ───────────────────────────────────
  "GB:74": "EE / BT Mobile",
  "GB:75": "Vodafone UK",
  "GB:77": "Vodafone UK",
  "GB:78": "O2 UK",
  "GB:79": "Three UK",
  // ── France ────────────────────────────────────────────────────────────────
  "FR:6": "Orange / SFR / Bouygues / Free Mobile",
  "FR:7": "Orange / SFR / Bouygues / Free Mobile",
  // ── Germany (BNetzA allocations) ─────────────────────────────────────────
  "DE:151": "Telekom Deutschland",
  "DE:160": "Telekom Deutschland",
  "DE:170": "Telekom Deutschland",
  "DE:171": "Telekom Deutschland",
  "DE:175": "Telekom Deutschland",
  "DE:152": "Vodafone DE",
  "DE:162": "Vodafone DE",
  "DE:172": "Vodafone DE",
  "DE:173": "Vodafone DE",
  "DE:174": "Vodafone DE",
  "DE:155": "Telefónica O2 DE",
  "DE:157": "Telefónica O2 DE",
  "DE:159": "Telefónica O2 DE",
  "DE:176": "Telefónica O2 DE",
  "DE:177": "Telefónica O2 DE",
  "DE:179": "Telefónica O2 DE",
  // ── Spain ─────────────────────────────────────────────────────────────────
  "ES:6": "Movistar / Vodafone / Orange ES",
  "ES:7": "Movistar / Vodafone / Orange ES",
  // ── Italy ─────────────────────────────────────────────────────────────────
  "IT:3": "TIM / Vodafone IT / Wind Tre / Iliad",
  // ── India (TRAI allocations) ──────────────────────────────────────────────
  "IN:6": "Jio / Airtel / Vi (India)",
  "IN:7": "Jio / Airtel / Vi (India)",
  "IN:8": "Jio / Airtel / Vi (India)",
  "IN:9": "Jio / Airtel / Vi (India)",
  // ── China ─────────────────────────────────────────────────────────────────
  "CN:13": "China Mobile / Unicom / Telecom",
  "CN:14": "China Mobile / Unicom / Telecom",
  "CN:15": "China Mobile / Unicom / Telecom",
  "CN:16": "China Unicom",
  "CN:17": "China Mobile / Unicom / Telecom",
  "CN:18": "China Mobile / Unicom / Telecom",
  "CN:19": "China Telecom",
  // ── Saudi Arabia (CITC allocations) ──────────────────────────────────────
  "SA:50": "STC (Saudi Telecom)",
  "SA:53": "STC (Saudi Telecom)",
  "SA:54": "Mobily (Etihad Etisalat)",
  "SA:55": "STC (Saudi Telecom)",
  "SA:56": "STC (Saudi Telecom)",
  "SA:57": "Zain KSA",
  "SA:58": "Mobily (Etihad Etisalat)",
  "SA:59": "Zain KSA",
  // ── UAE (TRA allocations) ─────────────────────────────────────────────────
  "AE:50": "Etisalat (e&)",
  "AE:52": "Virgin Mobile UAE",
  "AE:54": "Etisalat (e&)",
  "AE:55": "du",
  "AE:56": "du",
  "AE:58": "du",
  // ── Pakistan (PTA allocations) ────────────────────────────────────────────
  "PK:300": "Jazz (Mobilink)",
  "PK:301": "Jazz (Mobilink)",
  "PK:302": "Jazz (Mobilink)",
  "PK:303": "Jazz (Mobilink)",
  "PK:304": "Jazz (Mobilink)",
  "PK:305": "Ufone (PTCL)",
  "PK:31": "Zong (China Mobile PK)",
  "PK:331": "Ufone (PTCL)",
  "PK:333": "Ufone (PTCL)",
  "PK:336": "Telenor Pakistan",
  "PK:340": "Telenor Pakistan",
  "PK:345": "Telenor Pakistan",
  "PK:346": "Telenor Pakistan",
};

// ─── Per-carrier technology data ─────────────────────────────────────────────
// Real network generation deployed by carrier. Sources: GSMA, carrier websites.
const CARRIER_TECH: Record<string, string> = {
  "MTN Rwanda": "4G LTE / 5G NR (NSA)",
  "Airtel Rwanda": "4G LTE",
  "Safaricom": "4G LTE / 5G",
  "Airtel Kenya": "4G LTE",
  "Telkom Kenya": "4G LTE",
  "MTN Uganda": "4G LTE",
  "Airtel Uganda": "4G LTE",
  "Africell Uganda": "4G LTE",
  "Lumitel (Viettel)": "4G LTE",
  "Econet Leo": "3G / 4G LTE",
  "Onatel Burundi": "3G",
  "Vodacom Congo": "4G LTE",
  "Airtel RDC": "4G LTE",
  "Orange RDC": "4G LTE",
  "Africell RDC": "4G LTE",
  "Vodacom Tanzania": "4G LTE",
  "Airtel Tanzania": "4G LTE",
  "Tigo Tanzania": "4G LTE",
  "Halotel Tanzania": "4G LTE",
  "MTN Nigeria": "4G LTE / 5G",
  "Airtel Nigeria": "4G LTE",
  "Glo Mobile": "4G LTE",
  "9mobile": "4G LTE",
  "Vodacom SA": "4G LTE / 5G",
  "MTN SA": "4G LTE / 5G",
  "Cell C": "4G LTE",
  "Safaricom Ethiopia": "4G LTE",
  "Ethio Telecom": "4G LTE",
  "MTN Ghana": "4G LTE",
  "Vodafone Ghana": "4G LTE",
  "AirtelTigo": "4G LTE",
  "Vodafone Egypt": "4G LTE / 5G",
  "Etisalat Misr (e&)": "4G LTE / 5G",
  "Orange Egypt": "4G LTE",
  "WE (Telecom Egypt)": "4G LTE",
  "Maroc Telecom": "4G LTE / 5G",
  "Orange Maroc": "4G LTE",
  "Inwi": "4G LTE",
  "EE / BT Mobile": "4G LTE / 5G",
  "Vodafone UK": "4G LTE / 5G",
  "O2 UK": "4G LTE / 5G",
  "Three UK": "4G LTE / 5G",
  "Telekom Deutschland": "4G LTE / 5G",
  "Vodafone DE": "4G LTE / 5G",
  "Telefónica O2 DE": "4G LTE / 5G",
  "Etisalat (e&)": "4G LTE / 5G",
  "du": "4G LTE / 5G",
  "STC (Saudi Telecom)": "4G LTE / 5G",
  "Mobily (Etihad Etisalat)": "4G LTE / 5G",
  "Zain KSA": "4G LTE / 5G",
};

function lookupCarrier(regionCode: string, nationalNumber: string): string | null {
  // Try longest prefix match (4 → 3 → 2 → 1 digits)
  for (let len = 4; len >= 1; len--) {
    const key = `${regionCode}:${nationalNumber.slice(0, len)}`;
    if (CARRIER_DB[key]) return CARRIER_DB[key];
  }
  return null;
}

function regionToInfo(region: string | null): CountryInfo | null {
  if (!region || region === "ZZ") return null;
  return COUNTRY_DB[region.toUpperCase()] || null;
}

router.post("/", async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ error: "phoneNumber is required" });
  }

  const raw = String(phoneNumber).trim();
  const candidate = raw.startsWith("+") || raw.startsWith("00")
    ? raw.replace(/^00/, "+")
    : `+${raw.replace(/\D/g, "")}`;

  let parsed;
  try {
    parsed = parsePhoneNumber(candidate);
  } catch {
    return res.status(422).json({ error: "Could not parse phone number — please include country code (e.g. +1, +44, +250)." });
  }

  if (!parsed.valid) {
    return res.status(422).json({
      error: parsed.possible
        ? "Number has the right length but is not a valid assignment for that country."
        : "Phone number is not valid for any region — check the country code and length.",
    });
  }

  const region = parsed.regionCode || "ZZ";
  const countryCode = String(parsed.countryCode || "");
  const nationalNumber = parsed.number?.significant || "";
  const e164 = parsed.number?.e164 || candidate;
  const intl = parsed.number?.international || candidate;
  const national = parsed.number?.national || nationalNumber;
  const numberType = parsed.type || "unknown";

  const countryInfo = regionToInfo(region);

  // Real carrier name from national prefix DB; fall back to generic operator label
  const carrierName =
    lookupCarrier(region, nationalNumber) ||
    (parsed.typeIsMobile
      ? `${countryInfo?.name || region} Mobile Network`
      : `${countryInfo?.name || region} Telecom`);

  // Real technology from carrier map, or derive from number type
  const technology =
    CARRIER_TECH[carrierName] ||
    (numberType === "fixed-line" ? "PSTN / Fiber"
    : numberType === "voip"     ? "VoIP / OTT"
    : parsed.typeIsMobile       ? "4G LTE"
    :                             "GSM / PSTN");

  // Use exact country capital — no random jitter
  const lat = countryInfo?.lat ?? 0;
  const lng = countryInfo?.lng ?? 0;

  return res.json({
    phoneNumber: intl,
    nationalFormat: national,
    e164,
    countryCode,
    countryName: countryInfo?.name || region,
    flag: countryInfo?.flag || "🌍",
    carrier: carrierName,
    network: carrierName.split(/[\s/(]+/)[0] || "Unknown",
    technology,
    numberType,
    isValid: true,
    isPossible: parsed.possible,
    isMobile: parsed.typeIsMobile ?? false,
    city: countryInfo?.capital || "Unknown",
    region: countryInfo?.name || region,
    country: countryInfo?.name || region,
    countryIso: region,
    lat,
    lng,
    timezones: countryInfo?.timezones || [],
    localNumber: nationalNumber,
    resolvedAt: new Date().toISOString(),
    // Data source transparency
    locationSource: "country-level (ITU E.164 prefix)",
    carrierSource: nationalNumber.slice(0, 3)
      ? "national number allocation (prefix-based)"
      : "country prefix only",
  });
});

export default router;
