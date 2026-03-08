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

// Cameras with diverse LIVE streams — YouTube live, news, webcams, traffic cams
export const cameras: Camera[] = [
  // USA — Live Webcams & News
  { id: 'cam-001', name: 'CAM-NYC-01', location: 'Times Square, New York', country: 'USA', region: 'North America', status: 'online', ip: '192.168.1.101', lastFrame: '2026-03-08T14:32:11Z', detections: 47, streamUrl: 'https://www.youtube.com/embed/UVftxDFol90?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-002', name: 'CAM-NYC-02', location: 'Times Square South, NYC', country: 'USA', region: 'North America', status: 'online', ip: '192.168.1.102', lastFrame: '2026-03-08T14:32:09Z', detections: 123, streamUrl: 'https://www.youtube.com/embed/rnXIjl_Rzy4?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-003', name: 'CAM-NOLA-01', location: 'Bourbon Street, New Orleans', country: 'USA', region: 'North America', status: 'online', ip: '192.168.1.103', lastFrame: '2026-03-08T14:31:55Z', detections: 8, streamUrl: 'https://www.youtube.com/embed/DLmn7f9SJ5A?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-004', name: 'CAM-MIA-01', location: 'Miami Beach, Florida', country: 'USA', region: 'North America', status: 'online', ip: '192.168.1.104', lastFrame: '2026-03-08T14:30:00Z', detections: 31, streamUrl: 'https://www.youtube.com/embed/t_VfYNtprYE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-005', name: 'CAM-JFK-01', location: 'JFK Airport, New York', country: 'USA', region: 'North America', status: 'online', ip: '192.168.1.105', lastFrame: '2026-03-08T14:29:00Z', detections: 5, streamUrl: 'https://www.youtube.com/embed/hoIx2tn7ksg?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },

  // Europe — News & Webcams
  { id: 'cam-eu-001', name: 'NEWS-SKYNEWS', location: 'Sky News — London', country: 'UK', region: 'Europe', status: 'online', ip: '10.30.1.101', lastFrame: '2026-03-08T14:32:00Z', detections: 12, streamUrl: 'https://www.youtube.com/embed/9Auq9mYxFEE?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-eu-002', name: 'CAM-DUB-01', location: 'Dublin City, Ireland', country: 'Ireland', region: 'Europe', status: 'online', ip: '10.30.1.102', lastFrame: '2026-03-08T14:31:00Z', detections: 9, streamUrl: 'https://www.youtube.com/embed/WmYCZglRy78?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-eu-003', name: 'CAM-SYD-01', location: 'Sydney Harbour, Australia', country: 'Australia', region: 'Oceania', status: 'online', ip: '10.30.1.103', lastFrame: '2026-03-08T14:30:00Z', detections: 44, streamUrl: 'https://www.youtube.com/embed/SEg0VujJiFU?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-eu-004', name: 'NEWS-EURO', location: 'Euronews — Live', country: 'France', region: 'Europe', status: 'online', ip: '10.30.2.101', lastFrame: '2026-03-08T14:28:00Z', detections: 7, streamUrl: 'https://www.youtube.com/embed/pykpO5kQJ98?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-eu-005', name: 'CAM-PAR-01', location: 'Eiffel Tower, Paris', country: 'France', region: 'Europe', status: 'online', ip: '10.30.2.102', lastFrame: '2026-03-08T14:27:00Z', detections: 88, streamUrl: 'https://www.youtube.com/embed/cVsQLlk-T0s?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },

  // Rwanda — Kigali & Borders
  { id: 'cam-rw-001', name: 'CAM-KGL-01', location: 'KN 5 Rd, Kigali City Center', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.1.101', lastFrame: '2026-03-08T14:32:11Z', detections: 67, streamUrl: 'https://www.youtube.com/embed/ydYDqZQpim8?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-rw-002', name: 'CAM-KGL-02', location: 'Kigali Convention Center', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.1.102', lastFrame: '2026-03-08T14:31:55Z', detections: 89, streamUrl: 'https://www.youtube.com/embed/W0LHTWG-UmQ?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-rw-003', name: 'CAM-KGL-03', location: 'Kimironko Market, Kigali', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.1.103', lastFrame: '2026-03-08T14:30:22Z', detections: 134, streamUrl: 'https://www.youtube.com/embed/j3_Flfganig?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-rw-004', name: 'NEWS-ALJAZEERA', location: 'Al Jazeera English — Live', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.1.104', lastFrame: '2026-03-08T14:29:10Z', detections: 201, streamUrl: 'https://www.youtube.com/embed/F-POY4Q0QSI?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-rw-005', name: 'CAM-BDR-01', location: 'Gatuna Border Post (Uganda)', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.2.101', lastFrame: '2026-03-08T14:28:44Z', detections: 45, streamUrl: 'https://www.youtube.com/embed/86YLFOog4GM?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-rw-006', name: 'CAM-BDR-02', location: 'Rusumo Border (Tanzania)', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.2.102', lastFrame: '2026-03-08T14:27:33Z', detections: 38, streamUrl: 'https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-rw-007', name: 'NEWS-FRANCE24', location: 'France 24 English — Live', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.2.103', lastFrame: '2026-03-08T14:26:15Z', detections: 72, streamUrl: 'https://www.youtube.com/embed/h3MuIUNCCzI?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-rw-008', name: 'CAM-HWY-01', location: 'Kigali-Huye Highway (NR1)', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.3.101', lastFrame: '2026-03-08T14:25:00Z', detections: 56, streamUrl: 'https://www.youtube.com/embed/iEKLFS-aKcw?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-rw-009', name: 'NEWS-DW', location: 'DW News — Live', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.3.102', lastFrame: '2026-03-08T14:24:11Z', detections: 41, streamUrl: 'https://www.youtube.com/embed/GE_SfNVNyqk?autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-rw-010', name: 'CAM-HWY-03', location: 'Kigali-Rwamagana Highway', country: 'Rwanda', region: 'East Africa', status: 'online', ip: '10.20.3.103', lastFrame: '2026-03-08T14:23:05Z', detections: 63, streamUrl: 'https://www.youtube.com/embed/dp8PhLsUcFE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },

  // Asia & Middle East
  { id: 'cam-as-001', name: 'CAM-TKY-01', location: 'Tokyo Bay, Japan', country: 'Japan', region: 'Asia', status: 'online', ip: '10.40.1.101', lastFrame: '2026-03-08T14:20:00Z', detections: 156, streamUrl: 'https://www.youtube.com/embed/faogT8-Nu8A?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-as-002', name: 'CAM-TKY-02', location: 'Odaiba Rainbow Bridge, Tokyo', country: 'Japan', region: 'Asia', status: 'online', ip: '10.40.1.102', lastFrame: '2026-03-08T14:19:00Z', detections: 22, streamUrl: 'https://www.youtube.com/embed/JDZ4ApWdq7w?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-as-003', name: 'CAM-TPE-01', location: 'Xiangshan Overlook, Taipei', country: 'Taiwan', region: 'Asia', status: 'online', ip: '10.40.2.101', lastFrame: '2026-03-08T14:18:00Z', detections: 15, streamUrl: 'https://www.youtube.com/embed/z_fY1pj1VBw?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },

  // Road & Traffic Cameras — Global
  { id: 'cam-trf-001', name: 'TRF-LA-01', location: 'I-405 Freeway, Los Angeles', country: 'USA', region: 'North America', status: 'online', ip: '10.50.1.101', lastFrame: '2026-03-08T14:32:00Z', detections: 210, streamUrl: 'https://www.youtube.com/embed/_6yGmS8ErjA?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-002', name: 'TRF-BAL-01', location: 'Baltimore Shipping Channel', country: 'USA', region: 'North America', status: 'online', ip: '10.50.1.102', lastFrame: '2026-03-08T14:31:00Z', detections: 178, streamUrl: 'https://www.youtube.com/embed/t_VfYNtprYE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-003', name: 'TRF-SYD-01', location: 'Sydney Harbour PTZ', country: 'Australia', region: 'Oceania', status: 'online', ip: '10.50.1.103', lastFrame: '2026-03-08T14:30:00Z', detections: 95, streamUrl: 'https://www.youtube.com/embed/7pcL-0Wo77U?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-004', name: 'TRF-LON-01', location: 'M25 Motorway, London', country: 'UK', region: 'Europe', status: 'online', ip: '10.50.2.101', lastFrame: '2026-03-08T14:29:00Z', detections: 145, streamUrl: 'https://www.youtube.com/embed/9Auq9mYxFEE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-005', name: 'TRF-DUB-01', location: 'Dublin City Center', country: 'Ireland', region: 'Europe', status: 'online', ip: '10.50.2.102', lastFrame: '2026-03-08T14:28:00Z', detections: 112, streamUrl: 'https://www.youtube.com/embed/WmYCZglRy78?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-006', name: 'TRF-DXB-01', location: 'Sheikh Zayed Road, Dubai', country: 'UAE', region: 'Middle East', status: 'online', ip: '10.50.3.101', lastFrame: '2026-03-08T14:27:00Z', detections: 198, streamUrl: 'https://www.youtube.com/embed/cPvCNaiszhs?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-007', name: 'TRF-BKK-01', location: 'Sukhumvit Road, Bangkok', country: 'Thailand', region: 'Asia', status: 'online', ip: '10.50.3.102', lastFrame: '2026-03-08T14:26:00Z', detections: 167, streamUrl: 'https://www.youtube.com/embed/_k-5U7IeK8g?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-008', name: 'TRF-SEL-01', location: 'Gangnam Intersection, Seoul', country: 'South Korea', region: 'Asia', status: 'online', ip: '10.50.3.103', lastFrame: '2026-03-08T14:25:00Z', detections: 133, streamUrl: 'https://www.youtube.com/embed/gFRtAAmiFbE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-009', name: 'TRF-MOS-01', location: 'MKAD Ring Road, Moscow', country: 'Russia', region: 'Europe', status: 'online', ip: '10.50.4.101', lastFrame: '2026-03-08T14:24:00Z', detections: 187, streamUrl: 'https://www.youtube.com/embed/s2t3_8RvisE?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-010', name: 'TRF-SAO-01', location: 'Marginal Pinheiros, São Paulo', country: 'Brazil', region: 'South America', status: 'online', ip: '10.50.4.102', lastFrame: '2026-03-08T14:23:00Z', detections: 221, streamUrl: 'https://www.youtube.com/embed/mUGz0S8MBUk?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-011', name: 'TRF-NBI-01', location: 'Thika Superhighway, Nairobi', country: 'Kenya', region: 'East Africa', status: 'online', ip: '10.50.5.101', lastFrame: '2026-03-08T14:22:00Z', detections: 76, streamUrl: 'https://www.youtube.com/embed/eGMKGqd1RaA?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
  { id: 'cam-trf-012', name: 'TRF-JHB-01', location: 'N1 Highway, Johannesburg', country: 'South Africa', region: 'Southern Africa', status: 'online', ip: '10.50.5.102', lastFrame: '2026-03-08T14:21:00Z', detections: 142, streamUrl: 'https://www.youtube.com/embed/F3RBvMlLbdY?autoplay=1&mute=1&controls=0&loop=1', streamType: 'youtube' },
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
  'cam-rw-003': [
    { id: 'do-015', type: 'person', label: 'Person', confidence: 89.9, bbox: { x: 45, y: 15, w: 10, h: 30 }, personId: 'p-009' },
    { id: 'do-016', type: 'person', label: 'Person', confidence: 76.2, bbox: { x: 70, y: 25, w: 9, h: 28 } },
  ],
  'cam-rw-004': [
    { id: 'do-017', type: 'vehicle', label: 'Truck', confidence: 92.5, bbox: { x: 20, y: 40, w: 30, h: 28 }, vehicleType: 'Cargo Truck', vehicleColor: 'White' },
    { id: 'do-018', type: 'plate', label: 'Plate', confidence: 90.3, bbox: { x: 28, y: 62, w: 14, h: 5 }, plateNumber: 'RAB 891 C' },
  ],
  'cam-rw-005': [
    { id: 'do-019', type: 'person', label: 'Person', confidence: 88.1, bbox: { x: 25, y: 22, w: 11, h: 32 }, personId: 'p-009' },
    { id: 'do-020', type: 'vehicle', label: 'Pickup', confidence: 85.7, bbox: { x: 55, y: 48, w: 22, h: 20 }, vehicleType: 'Pickup', vehicleColor: 'Red' },
  ],
  'cam-rw-006': [
    { id: 'do-021', type: 'vehicle', label: 'Tanker', confidence: 91.8, bbox: { x: 15, y: 42, w: 32, h: 26 }, vehicleType: 'Tanker Truck', vehicleColor: 'Silver' },
    { id: 'do-022', type: 'plate', label: 'Plate', confidence: 93.2, bbox: { x: 22, y: 64, w: 13, h: 5 }, plateNumber: 'T 456 BXR' },
  ],
  'cam-rw-007': [
    { id: 'do-023', type: 'person', label: 'Person', confidence: 90.5, bbox: { x: 60, y: 20, w: 10, h: 30 } },
    { id: 'do-024', type: 'vehicle', label: 'Van', confidence: 86.4, bbox: { x: 20, y: 50, w: 24, h: 22 }, vehicleType: 'Cargo Van', vehicleColor: 'White' },
  ],
  'cam-rw-008': [
    { id: 'do-025', type: 'vehicle', label: 'Bus', confidence: 93.7, bbox: { x: 30, y: 38, w: 30, h: 28 }, vehicleType: 'Intercity Bus', vehicleColor: 'Orange' },
    { id: 'do-026', type: 'plate', label: 'Plate', confidence: 89.5, bbox: { x: 38, y: 60, w: 14, h: 5 }, plateNumber: 'RAC 112 B' },
  ],
  'cam-rw-009': [
    { id: 'do-027', type: 'person', label: 'Person', confidence: 82.3, bbox: { x: 48, y: 28, w: 10, h: 28 } },
    { id: 'do-028', type: 'vehicle', label: 'Truck', confidence: 90.1, bbox: { x: 10, y: 45, w: 28, h: 25 }, vehicleType: 'Truck', vehicleColor: 'Blue' },
  ],
  'cam-rw-010': [
    { id: 'do-029', type: 'vehicle', label: 'SUV', confidence: 88.9, bbox: { x: 40, y: 42, w: 22, h: 22 }, vehicleType: 'SUV', vehicleColor: 'Black' },
    { id: 'do-030', type: 'plate', label: 'Plate', confidence: 94.6, bbox: { x: 45, y: 58, w: 12, h: 5 }, plateNumber: 'RAD 789 D' },
  ],
};

export const detections: Detection[] = [
  { id: 'd-001', personId: 'p-003', personName: 'Viktor Petrov', cameraId: 'cam-002', cameraName: 'CAM-NYC-02', cameraLocation: 'Times Square South, NYC', timestamp: '2026-03-08T14:31:42Z', confidence: 94.7, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-002', personId: 'p-001', personName: 'Ahmed Al-Rashid', cameraId: 'cam-001', cameraName: 'CAM-NYC-01', cameraLocation: 'Times Square, New York', timestamp: '2026-03-08T14:28:11Z', confidence: 88.3, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-003', personId: null, personName: null, cameraId: 'cam-003', cameraName: 'CAM-NYC-03', cameraLocation: 'Broadway & 42nd, NYC', timestamp: '2026-03-08T14:25:33Z', confidence: 0, isFlagged: false, photoUrl: '', matched: false },
  { id: 'd-004', personId: 'p-005', personName: "James O'Brien", cameraId: 'cam-003', cameraName: 'CAM-NYC-03', cameraLocation: 'Broadway & 42nd, NYC', timestamp: '2026-03-08T14:22:07Z', confidence: 91.2, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-005', personId: 'p-002', personName: 'Sara Hadid', cameraId: 'cam-001', cameraName: 'CAM-NYC-01', cameraLocation: 'Times Square, New York', timestamp: '2026-03-08T14:18:55Z', confidence: 96.1, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-006', personId: 'p-007', personName: 'Jean-Pierre Habimana', cameraId: 'cam-rw-001', cameraName: 'CAM-KGL-01', cameraLocation: 'KN 5 Rd, Kigali City Center', timestamp: '2026-03-08T14:15:20Z', confidence: 93.2, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-007', personId: 'p-008', personName: 'Diane Uwimana', cameraId: 'cam-rw-002', cameraName: 'CAM-KGL-02', cameraLocation: 'Kigali Convention Center Roundabout', timestamp: '2026-03-08T14:10:44Z', confidence: 95.8, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-008', personId: 'p-009', personName: 'Emmanuel Nshimiyimana', cameraId: 'cam-rw-003', cameraName: 'CAM-KGL-03', cameraLocation: 'Kimironko Market, Kigali', timestamp: '2026-03-08T14:05:12Z', confidence: 89.9, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-009', personId: 'p-009', personName: 'Emmanuel Nshimiyimana', cameraId: 'cam-rw-005', cameraName: 'CAM-BDR-01', cameraLocation: 'Gatuna Border Post (Uganda)', timestamp: '2026-03-08T13:45:30Z', confidence: 88.1, isFlagged: true, photoUrl: '', matched: true },
];

/** Vehicle image map based on vehicle type keywords */
export const getVehicleImage = (vehicleType?: string): string => {
  if (!vehicleType) return '/vehicles/sedan.jpg';
  const t = vehicleType.toLowerCase();
  if (t.includes('bus')) return '/vehicles/bus.jpg';
  if (t.includes('suv')) return '/vehicles/suv.jpg';
  if (t.includes('truck') || t.includes('cargo') || t.includes('tanker')) return '/vehicles/truck.jpg';
  if (t.includes('pickup')) return '/vehicles/truck.jpg';
  return '/vehicles/sedan.jpg';
};

/** Mock tracking events for persons */
export const trackingEvents: TrackingEvent[] = [
  // Viktor Petrov (p-003) - flagged
  { id: 'te-001', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-08T08:15:00Z', location: 'Starbucks, 42nd St, NYC', lat: 40.7549, lng: -73.9840, details: 'Card payment $12.45 — Coffee & pastry' },
  { id: 'te-002', personId: 'p-003', type: 'sim_location', timestamp: '2026-03-08T09:30:00Z', location: 'Cell Tower #NYC-4821, Midtown Manhattan', lat: 40.7580, lng: -73.9855, details: 'SIM ping — Tower triangulation' },
  { id: 'te-003', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-08T11:42:00Z', location: 'Walgreens, Times Square, NYC', lat: 40.7570, lng: -73.9860, details: 'Card payment $34.99 — Prepaid phone' },
  { id: 'te-004', personId: 'p-003', type: 'camera_sighting', timestamp: '2026-03-08T12:05:00Z', location: 'CAM-NYC-02, Times Square South', lat: 40.7565, lng: -73.9862, details: 'Facial recognition match — 94.7% confidence' },
  { id: 'te-005', personId: 'p-003', type: 'sim_location', timestamp: '2026-03-08T13:20:00Z', location: 'Cell Tower #NYC-5102, Hell\'s Kitchen', lat: 40.7623, lng: -73.9936, details: 'SIM ping — Moving west' },
  { id: 'te-006', personId: 'p-003', type: 'card_payment', timestamp: '2026-03-08T14:10:00Z', location: 'Hertz Car Rental, W 57th St', lat: 40.7646, lng: -73.9798, details: 'Card payment $189.00 — Rental deposit' },

  // Emmanuel Nshimiyimana (p-009) - flagged
  { id: 'te-010', personId: 'p-009', type: 'sim_location', timestamp: '2026-03-08T06:00:00Z', location: 'Cell Tower #KGL-101, Muhanga', lat: -2.0833, lng: 29.7500, details: 'SIM ping — Home area' },
  { id: 'te-011', personId: 'p-009', type: 'card_payment', timestamp: '2026-03-08T07:30:00Z', location: 'Total Energies, Muhanga', lat: -2.0840, lng: 29.7510, details: 'Card payment 15,000 RWF — Fuel' },
  { id: 'te-012', personId: 'p-009', type: 'sim_location', timestamp: '2026-03-08T09:15:00Z', location: 'Cell Tower #KGL-205, Kicukiro', lat: -1.9720, lng: 30.0750, details: 'SIM ping — Approaching Kigali' },
  { id: 'te-013', personId: 'p-009', type: 'camera_sighting', timestamp: '2026-03-08T10:05:00Z', location: 'CAM-KGL-03, Kimironko Market', lat: -1.9400, lng: 30.1100, details: 'Facial recognition — 89.9% confidence' },
  { id: 'te-014', personId: 'p-009', type: 'card_payment', timestamp: '2026-03-08T10:45:00Z', location: 'MTN Mobile Money Agent, Kimironko', lat: -1.9405, lng: 30.1108, details: 'Card payment 250,000 RWF — Large cash withdrawal' },
  { id: 'te-015', personId: 'p-009', type: 'sim_location', timestamp: '2026-03-08T12:30:00Z', location: 'Cell Tower #KGL-312, Gasabo', lat: -1.9280, lng: 30.1200, details: 'SIM ping — Moving north' },
  { id: 'te-016', personId: 'p-009', type: 'camera_sighting', timestamp: '2026-03-08T13:45:00Z', location: 'CAM-BDR-01, Gatuna Border', lat: -1.2790, lng: 29.8170, details: 'Facial recognition — 88.1% at border' },

  // James O'Brien (p-005) - flagged
  { id: 'te-020', personId: 'p-005', type: 'card_payment', timestamp: '2026-03-08T09:00:00Z', location: 'Hilton Hotel, 6th Ave, NYC', lat: 40.7632, lng: -73.9800, details: 'Card payment $450.00 — Room charge' },
  { id: 'te-021', personId: 'p-005', type: 'sim_location', timestamp: '2026-03-08T10:30:00Z', location: 'Cell Tower #NYC-3391, Broadway', lat: 40.7585, lng: -73.9850, details: 'SIM ping — Heading south on Broadway' },
  { id: 'te-022', personId: 'p-005', type: 'card_payment', timestamp: '2026-03-08T12:15:00Z', location: 'ATM, Chase Bank, 42nd St', lat: 40.7554, lng: -73.9827, details: 'ATM withdrawal $500.00' },
  { id: 'te-023', personId: 'p-005', type: 'camera_sighting', timestamp: '2026-03-08T13:22:00Z', location: 'CAM-NYC-03, Broadway & 42nd', lat: 40.7560, lng: -73.9870, details: 'Facial recognition — 91.2% confidence' },

  // Ahmed (p-001)
  { id: 'te-030', personId: 'p-001', type: 'sim_location', timestamp: '2026-03-08T12:00:00Z', location: 'Cell Tower #NYC-2001, Times Square', lat: 40.7580, lng: -73.9855, details: 'SIM ping — Stationary' },
  { id: 'te-031', personId: 'p-001', type: 'card_payment', timestamp: '2026-03-08T13:15:00Z', location: 'Shake Shack, Times Square', lat: 40.7577, lng: -73.9857, details: 'Card payment $18.50 — Lunch' },

  // Jean-Pierre (p-007)
  { id: 'te-040', personId: 'p-007', type: 'sim_location', timestamp: '2026-03-08T11:00:00Z', location: 'Cell Tower #KGL-102, Kigali CBD', lat: -1.9500, lng: 30.0588, details: 'SIM ping — City center' },
  { id: 'te-041', personId: 'p-007', type: 'card_payment', timestamp: '2026-03-08T12:30:00Z', location: 'Bourbon Coffee, KN 5 Rd', lat: -1.9510, lng: 30.0595, details: 'Card payment 5,500 RWF — Coffee' },
];
