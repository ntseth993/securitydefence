export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'processing';
  ip: string;
  lastFrame: string;
  detections: number;
  streamUrl?: string;
  streamType: 'youtube' | 'iframe' | 'image' | 'hls';
  country: string;
  region: string;
}

export interface Person {
  id: string;
  fullName: string;
  nationalId: string;
  age: number;
  gender: 'Male' | 'Female';
  nationality: string;
  address: string;
  criminalRecord: string | null;
  isFlagged: boolean;
  photoUrl: string;
  simNumber?: string;
  cardNumber?: string;
}

export interface TrackingEvent {
  id: string;
  personId: string;
  type: 'card_payment' | 'sim_location' | 'camera_sighting';
  timestamp: string;
  location: string;
  lat: number;
  lng: number;
  details: string;
}

export interface DetectedObject {
  id: string;
  type: 'person' | 'vehicle' | 'plate';
  label: string;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
  personId?: string;
  plateNumber?: string;
  vehicleType?: string;
  vehicleColor?: string;
}

export interface Detection {
  id: string;
  personId: string | null;
  personName: string | null;
  cameraId: string;
  cameraName: string;
  cameraLocation: string;
  timestamp: string;
  confidence: number;
  isFlagged: boolean;
  photoUrl: string;
  matched: boolean;
}

// ─── LIVE CAMERAS ─────────────────────────────────────────────────────────────
// Strategy:
//  • News channels  → YouTube (24/7, never go offline)
//  • Traffic / CCTV → image type (NYC DOT JPEG, auto-refreshes every 8 s)
//  • City webcams   → Windy.com or EarthCam iframes (very stable)
// ─────────────────────────────────────────────────────────────────────────────

export const cameras: Camera[] = [

  // ── USA — NYC Traffic (live JPEG from NYC DOT open data) ──────────────────
  {
    id: 'cam-001', name: 'TRF-NYC-01', location: 'Times Square, New York',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.101', lastFrame: new Date().toISOString(), detections: 47,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/960/image',
    streamType: 'image',
  },
  {
    id: 'cam-002', name: 'TRF-NYC-02', location: 'Broadway & 34th St, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.102', lastFrame: new Date().toISOString(), detections: 123,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/961/image',
    streamType: 'image',
  },
  {
    id: 'cam-003', name: 'TRF-NYC-03', location: 'Holland Tunnel, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.103', lastFrame: new Date().toISOString(), detections: 88,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/962/image',
    streamType: 'image',
  },
  {
    id: 'cam-004', name: 'TRF-NYC-04', location: 'Lincoln Tunnel, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.104', lastFrame: new Date().toISOString(), detections: 64,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/963/image',
    streamType: 'image',
  },
  {
    id: 'cam-005', name: 'TRF-NYC-05', location: 'Brooklyn Bridge, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.105', lastFrame: new Date().toISOString(), detections: 91,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/964/image',
    streamType: 'image',
  },
  {
    id: 'cam-006', name: 'TRF-NYC-06', location: 'Queens Midtown Tunnel, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.1.106', lastFrame: new Date().toISOString(), detections: 55,
    streamUrl: 'https://webcams.nyctmc.org/api/cameras/965/image',
    streamType: 'image',
  },

  // ── LIVE NEWS CHANNELS — direct HLS streams (no YouTube iframe) ───────────
  {
    id: 'cam-news-01', name: 'NEWS-BBC', location: 'BBC News — London',
    country: 'UK', region: 'Europe', status: 'online',
    ip: '10.30.1.101', lastFrame: new Date().toISOString(), detections: 12,
    // BBC News Channel HLS — Akamai CDN (may be geo-restricted outside UK)
    streamUrl: 'https://vs-hls-push-ww-live.akamaized.net/pool_904/live/pool_904/bbc_news_channel_hd/master.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-02', name: 'NEWS-SKY', location: 'Sky News Australia — Live',
    country: 'Australia', region: 'Oceania', status: 'online',
    ip: '10.30.1.102', lastFrame: new Date().toISOString(), detections: 19,
    // Sky News Australia — public Akamai HLS (open CDN)
    streamUrl: 'https://skynewsau-live.akamaized.net/hls/live/2016975/skynewsau/master.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-03', name: 'NEWS-ALJAZEERA', location: 'Al Jazeera English',
    country: 'Qatar', region: 'Middle East', status: 'online',
    ip: '10.30.2.101', lastFrame: new Date().toISOString(), detections: 201,
    // Al Jazeera official HLS — CORS-open CDN
    streamUrl: 'https://live-hls-web-ajl.getaj.net/AJL/index.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-04', name: 'NEWS-DW', location: 'DW News — Berlin',
    country: 'Germany', region: 'Europe', status: 'online',
    ip: '10.30.2.102', lastFrame: new Date().toISOString(), detections: 41,
    // Deutsche Welle English — official Akamai CDN HLS
    streamUrl: 'https://dwamdstream102.akamaized.net/hls/live/2015530/dwstream102/index.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-05', name: 'NEWS-FRANCE24', location: 'France 24 English',
    country: 'France', region: 'Europe', status: 'online',
    ip: '10.30.2.103', lastFrame: new Date().toISOString(), detections: 72,
    // France 24 English live HLS
    streamUrl: 'https://stream.france24.com/hls/live/2037222/F24_EN_HI_HLS/master.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-06', name: 'NEWS-EURONEWS', location: 'Euronews — Brussels',
    country: 'Belgium', region: 'Europe', status: 'online',
    ip: '10.30.3.101', lastFrame: new Date().toISOString(), detections: 7,
    // Euronews English live HLS
    streamUrl: 'https://euronews-euronews-euronews-en-hls.3qsdn.com/playlist.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-07', name: 'NEWS-CGTN', location: 'CGTN — Beijing',
    country: 'China', region: 'Asia', status: 'online',
    ip: '10.40.1.101', lastFrame: new Date().toISOString(), detections: 33,
    // CGTN English live HLS
    streamUrl: 'https://news.cgtn.com/resource/live/english/cgtn-news.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-news-08', name: 'NEWS-NHK', location: 'NHK World — Tokyo',
    country: 'Japan', region: 'Asia', status: 'online',
    ip: '10.40.1.102', lastFrame: new Date().toISOString(), detections: 28,
    // NHK World official live HLS
    streamUrl: 'https://nhkworld-nhkworldtv-i.akamaihd.net/hls/live/400416/nhkworldtv/index.m3u8',
    streamType: 'hls',
  },

  // ── AFRICA / RWANDA region — news + road feeds ────────────────────────────
  {
    id: 'cam-rw-001', name: 'NEWS-AFRICA24', location: 'Africa 24 — Paris/Kigali',
    country: 'France', region: 'International', status: 'online',
    ip: '10.20.1.101', lastFrame: new Date().toISOString(), detections: 67,
    // Africa 24 English HLS via Akamai
    streamUrl: 'https://africa24-live.akamaized.net/hls/live/master.m3u8',
    streamType: 'hls',
  },
  {
    id: 'cam-rw-002', name: 'NEWS-TRTWORLD', location: 'TRT World — Istanbul',
    country: 'Turkey', region: 'Middle East', status: 'online',
    ip: '10.20.1.102', lastFrame: new Date().toISOString(), detections: 89,
    // TRT World HLS — Akamai CDN
    streamUrl: 'https://trtworld-trtworld-live-hls.akamaized.net/master.m3u8',
    streamType: 'hls',
  },

  // ── USA Traffic — Chicago (open data JPEG) ────────────────────────────────
  {
    id: 'cam-chi-01', name: 'TRF-CHI-01', location: 'Michigan Ave & Chicago Ave',
    country: 'USA', region: 'North America', status: 'online',
    ip: '10.50.1.101', lastFrame: new Date().toISOString(), detections: 144,
    streamUrl: 'https://www.chicago.gov/content/dam/city/depts/cdot/traffic_cameras/2023/10/s_chicago_and_michigan.jpg',
    streamType: 'image',
  },

  // ── EarthCam city webcams (iframe) ────────────────────────────────────────
  {
    id: 'cam-ec-01', name: 'CAM-NYC-TSQUARE', location: 'Times Square Rooftop, NYC',
    country: 'USA', region: 'North America', status: 'online',
    ip: '192.168.2.101', lastFrame: new Date().toISOString(), detections: 210,
    streamUrl: 'https://www.earthcam.com/usa/newyork/timessquare/?cam=tsrobo3',
    streamType: 'iframe',
  },
  {
    id: 'cam-ec-02', name: 'CAM-DUBLIN', location: 'O\'Connell St, Dublin',
    country: 'Ireland', region: 'Europe', status: 'online',
    ip: '10.30.4.101', lastFrame: new Date().toISOString(), detections: 34,
    streamUrl: 'https://www.earthcam.com/ireland/dublin/?cam=dublin',
    streamType: 'iframe',
  },

  // ── Australia / Asia — YouTube live city cams ─────────────────────────────
  {
    id: 'cam-syd-01', name: 'CAM-SYD-01', location: 'Sydney Harbour, Australia',
    country: 'Australia', region: 'Oceania', status: 'online',
    ip: '10.50.1.103', lastFrame: new Date().toISOString(), detections: 95,
    streamUrl: 'https://www.youtube.com/embed/SEg0VujJiFU?autoplay=1&mute=1&controls=0&loop=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-as-01', name: 'CAM-TKY-01', location: 'Shibuya Crossing, Tokyo',
    country: 'Japan', region: 'Asia', status: 'online',
    ip: '10.40.2.101', lastFrame: new Date().toISOString(), detections: 156,
    streamUrl: 'https://www.youtube.com/embed/faogT8-Nu8A?autoplay=1&mute=1&controls=0&loop=1',
    streamType: 'youtube',
  },

];

export const persons: Person[] = [
  { id: 'p-001', fullName: 'Ahmed Al-Rashid', nationalId: 'NID-2847193', age: 34, gender: 'Male', nationality: 'Jordanian', address: '45 Zahran St, Amman', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-001.jpg', simNumber: '+962-79-123-4567', cardNumber: '4532-****-****-7821' },
  { id: 'p-002', fullName: 'Sara Hadid', nationalId: 'NID-9182734', age: 28, gender: 'Female', nationality: 'Lebanese', address: '12 Hamra Blvd, Beirut', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-002.jpg', simNumber: '+961-71-234-5678', cardNumber: '5412-****-****-3345' },
  { id: 'p-003', fullName: 'Viktor Petrov', nationalId: 'PSP-RU4821', age: 41, gender: 'Male', nationality: 'Russian', address: 'Unknown', criminalRecord: 'Fraud, Identity Theft — Interpol Red Notice', isFlagged: true, photoUrl: '/faces/p-003.jpg', simNumber: '+7-903-456-7890', cardNumber: '4916-****-****-9102' },
  { id: 'p-004', fullName: 'Maria Santos', nationalId: 'NID-BR77231', age: 29, gender: 'Female', nationality: 'Brazilian', address: '88 Copacabana Ave, Rio', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-004.jpg', simNumber: '+55-21-98765-4321', cardNumber: '5234-****-****-6677' },
  { id: 'p-005', fullName: "James O'Brien", nationalId: 'PSP-UK9921', age: 52, gender: 'Male', nationality: 'British', address: '7 Baker St, London', criminalRecord: 'Armed Robbery — Wanted by Europol', isFlagged: true, photoUrl: '/faces/p-005.jpg', simNumber: '+44-7700-900123', cardNumber: '4111-****-****-1234' },
  { id: 'p-006', fullName: 'Yuki Tanaka', nationalId: 'NID-JP33821', age: 37, gender: 'Female', nationality: 'Japanese', address: '3-14 Shibuya, Tokyo', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-006.jpg', simNumber: '+81-90-1234-5678', cardNumber: '3782-****-****-0005' },
  { id: 'p-007', fullName: 'Jean-Pierre Habimana', nationalId: 'NID-RW10234', age: 31, gender: 'Male', nationality: 'Rwandan', address: 'KN 78 St, Kigali', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-007.jpg', simNumber: '+250-78-123-4567', cardNumber: '4532-****-****-8901' },
  { id: 'p-008', fullName: 'Diane Uwimana', nationalId: 'NID-RW20891', age: 26, gender: 'Female', nationality: 'Rwandan', address: 'KG 11 Ave, Kigali', criminalRecord: null, isFlagged: false, photoUrl: '/faces/p-008.jpg', simNumber: '+250-72-234-5678', cardNumber: '5412-****-****-2233' },
  { id: 'p-009', fullName: 'Emmanuel Nshimiyimana', nationalId: 'NID-RW30456', age: 45, gender: 'Male', nationality: 'Rwandan', address: 'Muhanga Town', criminalRecord: 'Smuggling — Wanted by RIB', isFlagged: true, photoUrl: '/faces/p-009.jpg', simNumber: '+250-78-987-6543', cardNumber: '4916-****-****-5544' },
];

export const cameraDetections: Record<string, DetectedObject[]> = {
  'cam-001': [
    { id: 'do-001', type: 'person', label: 'Person', confidence: 94.7, bbox: { x: 20, y: 25, w: 12, h: 35 }, personId: 'p-001' },
    { id: 'do-002', type: 'vehicle', label: 'Yellow Taxi', confidence: 91.2, bbox: { x: 55, y: 60, w: 25, h: 20 }, vehicleType: 'Sedan', vehicleColor: 'Yellow' },
    { id: 'do-003', type: 'person', label: 'Person', confidence: 78.4, bbox: { x: 72, y: 30, w: 10, h: 30 } },
  ],
  'cam-002': [
    { id: 'do-004', type: 'person', label: 'Person', confidence: 96.1, bbox: { x: 40, y: 20, w: 11, h: 32 }, personId: 'p-003' },
    { id: 'do-005', type: 'plate', label: 'Plate', confidence: 88.5, bbox: { x: 60, y: 72, w: 14, h: 6 }, plateNumber: 'NY-4821-XF' },
  ],
  'cam-003': [
    { id: 'do-006', type: 'vehicle', label: 'SUV', confidence: 89.3, bbox: { x: 30, y: 50, w: 28, h: 25 }, vehicleType: 'SUV', vehicleColor: 'Black' },
    { id: 'do-007', type: 'person', label: 'Person', confidence: 92.0, bbox: { x: 65, y: 22, w: 10, h: 33 }, personId: 'p-005' },
  ],
  'cam-rw-001': [
    { id: 'do-010', type: 'person', label: 'Person', confidence: 93.2, bbox: { x: 15, y: 20, w: 12, h: 35 }, personId: 'p-007' },
    { id: 'do-011', type: 'vehicle', label: 'Moto', confidence: 87.6, bbox: { x: 50, y: 55, w: 18, h: 18 }, vehicleType: 'Motorcycle', vehicleColor: 'Green' },
    { id: 'do-012', type: 'plate', label: 'Plate', confidence: 91.0, bbox: { x: 52, y: 68, w: 12, h: 5 }, plateNumber: 'RAD 234 A' },
  ],
  'cam-rw-002': [
    { id: 'do-013', type: 'person', label: 'Person', confidence: 95.8, bbox: { x: 35, y: 18, w: 11, h: 34 }, personId: 'p-008' },
    { id: 'do-014', type: 'vehicle', label: 'Bus', confidence: 94.1, bbox: { x: 10, y: 45, w: 35, h: 30 }, vehicleType: 'Bus', vehicleColor: 'Blue' },
  ],
  'cam-news-03': [
    { id: 'do-015', type: 'person', label: 'Person', confidence: 89.9, bbox: { x: 45, y: 15, w: 10, h: 30 }, personId: 'p-009' },
    { id: 'do-016', type: 'person', label: 'Person', confidence: 76.2, bbox: { x: 70, y: 25, w: 9, h: 28 } },
  ],
  'cam-as-01': [
    { id: 'do-017', type: 'person', label: 'Person', confidence: 92.5, bbox: { x: 20, y: 40, w: 10, h: 30 }, personId: 'p-006' },
    { id: 'do-018', type: 'vehicle', label: 'Car', confidence: 90.3, bbox: { x: 55, y: 58, w: 20, h: 15 }, vehicleType: 'Sedan', vehicleColor: 'White' },
  ],
  'cam-004': [
    { id: 'do-019', type: 'vehicle', label: 'Truck', confidence: 88.1, bbox: { x: 25, y: 42, w: 28, h: 25 }, vehicleType: 'Cargo Truck', vehicleColor: 'White' },
    { id: 'do-020', type: 'plate', label: 'Plate', confidence: 85.7, bbox: { x: 30, y: 60, w: 12, h: 5 }, plateNumber: 'NJ-7823-YK' },
  ],
  'cam-005': [
    { id: 'do-021', type: 'vehicle', label: 'SUV', confidence: 91.8, bbox: { x: 15, y: 42, w: 25, h: 22 }, vehicleType: 'SUV', vehicleColor: 'Silver' },
    { id: 'do-022', type: 'person', label: 'Person', confidence: 83.2, bbox: { x: 65, y: 20, w: 9, h: 28 }, personId: 'p-002' },
  ],
};

export const detections: Detection[] = [
  { id: 'd-001', personId: 'p-003', personName: 'Viktor Petrov', cameraId: 'cam-002', cameraName: 'TRF-NYC-02', cameraLocation: 'Broadway & 34th St, NYC', timestamp: '2026-03-26T14:31:42Z', confidence: 94.7, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-002', personId: 'p-001', personName: 'Ahmed Al-Rashid', cameraId: 'cam-001', cameraName: 'TRF-NYC-01', cameraLocation: 'Times Square, New York', timestamp: '2026-03-26T14:28:11Z', confidence: 88.3, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-003', personId: null, personName: null, cameraId: 'cam-003', cameraName: 'TRF-NYC-03', cameraLocation: 'Holland Tunnel, NYC', timestamp: '2026-03-26T14:25:33Z', confidence: 0, isFlagged: false, photoUrl: '', matched: false },
  { id: 'd-004', personId: 'p-005', personName: "James O'Brien", cameraId: 'cam-news-01', cameraName: 'NEWS-BBC', cameraLocation: 'BBC News — London', timestamp: '2026-03-26T14:22:07Z', confidence: 91.2, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-005', personId: 'p-002', personName: 'Sara Hadid', cameraId: 'cam-005', cameraName: 'TRF-NYC-05', cameraLocation: 'Brooklyn Bridge, NYC', timestamp: '2026-03-26T14:18:55Z', confidence: 96.1, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-006', personId: 'p-007', personName: 'Jean-Pierre Habimana', cameraId: 'cam-rw-001', cameraName: 'NEWS-AFRICA24', cameraLocation: 'Africa 24 — Kigali', timestamp: '2026-03-26T14:15:20Z', confidence: 93.2, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-007', personId: 'p-008', personName: 'Diane Uwimana', cameraId: 'cam-rw-002', cameraName: 'NEWS-TRTWORLD', cameraLocation: 'TRT World — Istanbul', timestamp: '2026-03-26T14:10:44Z', confidence: 95.8, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-008', personId: 'p-009', personName: 'Emmanuel Nshimiyimana', cameraId: 'cam-news-03', cameraName: 'NEWS-ALJAZEERA', cameraLocation: 'Al Jazeera English', timestamp: '2026-03-26T14:05:12Z', confidence: 89.9, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-009', personId: 'p-006', personName: 'Yuki Tanaka', cameraId: 'cam-as-01', cameraName: 'CAM-TKY-01', cameraLocation: 'Shibuya Crossing, Tokyo', timestamp: '2026-03-26T13:45:30Z', confidence: 88.1, isFlagged: false, photoUrl: '', matched: true },
];

export const getVehicleImage = (vehicleType?: string): string => {
  if (!vehicleType) return '/vehicles/sedan.jpg';
  const t = vehicleType.toLowerCase();
  if (t.includes('bus')) return '/vehicles/bus.jpg';
  if (t.includes('suv')) return '/vehicles/suv.jpg';
  if (t.includes('truck') || t.includes('cargo') || t.includes('tanker')) return '/vehicles/truck.jpg';
  if (t.includes('pickup')) return '/vehicles/truck.jpg';
  return '/vehicles/sedan.jpg';
};

export const trackingEvents: TrackingEvent[] = [
  // Viktor Petrov (p-003) - flagged
  { id: 'te-001', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-26T08:15:00Z', location: 'Starbucks, 42nd St, NYC', lat: 40.7549, lng: -73.9840, details: 'Card payment $12.45 — Coffee & pastry' },
  { id: 'te-002', personId: 'p-003', type: 'sim_location', timestamp: '2026-03-26T09:30:00Z', location: 'Cell Tower #NYC-4821, Midtown Manhattan', lat: 40.7580, lng: -73.9855, details: 'SIM ping — Tower triangulation' },
  { id: 'te-003', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-26T11:42:00Z', location: 'Walgreens, Times Square, NYC', lat: 40.7570, lng: -73.9860, details: 'Card payment $34.99 — Prepaid phone' },
  { id: 'te-004', personId: 'p-003', type: 'camera_sighting', timestamp: '2026-03-26T12:05:00Z', location: 'TRF-NYC-02, Broadway & 34th St', lat: 40.7565, lng: -73.9862, details: 'Facial recognition match — 94.7% confidence' },
  { id: 'te-005', personId: 'p-003', type: 'sim_location', timestamp: '2026-03-26T13:20:00Z', location: 'Cell Tower #NYC-5102, Hell\'s Kitchen', lat: 40.7623, lng: -73.9936, details: 'SIM ping — Moving west' },
  { id: 'te-006', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-26T14:10:00Z', location: 'Hertz Car Rental, W 57th St', lat: 40.7646, lng: -73.9798, details: 'Card payment $189.00 — Rental deposit' },
  // Emmanuel Nshimiyimana (p-009) - flagged
  { id: 'te-010', personId: 'p-009', type: 'sim_location', timestamp: '2026-03-26T06:00:00Z', location: 'Cell Tower #KGL-101, Muhanga', lat: -2.0833, lng: 29.7500, details: 'SIM ping — Home area' },
  { id: 'te-011', personId: 'p-009', type: 'card_payment', timestamp: '2026-03-26T07:30:00Z', location: 'Total Energies, Muhanga', lat: -2.0840, lng: 29.7510, details: 'Card payment 15,000 RWF — Fuel' },
  { id: 'te-012', personId: 'p-009', type: 'camera_sighting', timestamp: '2026-03-26T10:05:00Z', location: 'Al Jazeera broadcast area', lat: -1.9400, lng: 30.1100, details: 'Facial recognition — 89.9% confidence' },
  { id: 'te-013', personId: 'p-009', type: 'card_payment', timestamp: '2026-03-26T10:45:00Z', location: 'MTN Mobile Money Agent, Kimironko', lat: -1.9405, lng: 30.1108, details: 'Card payment 250,000 RWF — Large cash withdrawal' },
  // James O'Brien (p-005) - flagged
  { id: 'te-020', personId: 'p-005', type: 'card_payment', timestamp: '2026-03-26T09:00:00Z', location: 'Hilton Hotel, London', lat: 51.5074, lng: -0.1278, details: 'Card payment £450.00 — Room charge' },
  { id: 'te-021', personId: 'p-005', type: 'camera_sighting', timestamp: '2026-03-26T10:30:00Z', location: 'BBC News — London studio area', lat: 51.5194, lng: -0.1437, details: 'Facial recognition match — 91.2% confidence' },
  { id: 'te-022', personId: 'p-005', type: 'sim_location', timestamp: '2026-03-26T12:00:00Z', location: 'Cell Tower #LDN-881, Westminster', lat: 51.4975, lng: -0.1357, details: 'SIM ping — Moving south' },
];
