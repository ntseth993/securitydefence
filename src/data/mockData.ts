export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'processing';
  ip: string;
  lastFrame: string;
  detections: number;
  streamUrl?: string;
  streamType: 'youtube' | 'iframe' | 'image';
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

// Using YouTube channel live embeds — these auto-resolve to the current live stream
export const cameras: Camera[] = [
  { id: 'cam-001', name: 'CAM-001', location: 'Times Square, New York', status: 'online', ip: '192.168.1.101', lastFrame: '2026-03-08T14:32:11Z', detections: 47, streamUrl: 'https://www.youtube.com/embed/QTTTY_ra2Tg?autoplay=1&mute=1&controls=0&modestbranding=1&playsinline=1', streamType: 'youtube' },
  { id: 'cam-002', name: 'CAM-002', location: 'Shibuya Crossing, Tokyo', status: 'online', ip: '192.168.1.102', lastFrame: '2026-03-08T14:32:09Z', detections: 123, streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCoMdktPbSTixAyNGwb-UYkQ&autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-003', name: 'CAM-003', location: 'Venice, Italy', status: 'online', ip: '192.168.1.103', lastFrame: '2026-03-08T14:31:55Z', detections: 8, streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UC3o_gaqvLoPSRVMc2GmkDrg&autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-004', name: 'CAM-004', location: 'Jackson Hole, Wyoming', status: 'online', ip: '192.168.1.104', lastFrame: '2026-03-08T14:32:10Z', detections: 89, streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCDGknxyOsYhsrsFKqxOblNw&autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-005', name: 'CAM-005', location: 'Namie Town, Japan', status: 'online', ip: '192.168.1.105', lastFrame: '2026-03-08T14:32:33Z', detections: 56, streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCgdHxnHSXvcAi4PaMIY1Gfg&autoplay=1&mute=1&controls=0', streamType: 'youtube' },
  { id: 'cam-006', name: 'CAM-006', location: 'Bratislava, Slovakia', status: 'online', ip: '192.168.1.106', lastFrame: '2026-03-08T14:32:12Z', detections: 214, streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCt1-a0lOOhJFnbMnqViYwTg&autoplay=1&mute=1&controls=0', streamType: 'youtube' },
];

export const persons: Person[] = [
  { id: 'p-001', fullName: 'Ahmed Al-Rashid', nationalId: 'NID-2847193', age: 34, gender: 'Male', nationality: 'Jordanian', address: '45 Zahran St, Amman', criminalRecord: null, isFlagged: false, photoUrl: '' },
  { id: 'p-002', fullName: 'Sara Hadid', nationalId: 'NID-9182734', age: 28, gender: 'Female', nationality: 'Lebanese', address: '12 Hamra Blvd, Beirut', criminalRecord: null, isFlagged: false, photoUrl: '' },
  { id: 'p-003', fullName: 'Viktor Petrov', nationalId: 'PSP-RU4821', age: 41, gender: 'Male', nationality: 'Russian', address: 'Unknown', criminalRecord: 'Fraud, Identity Theft — Interpol Red Notice', isFlagged: true, photoUrl: '' },
  { id: 'p-004', fullName: 'Maria Santos', nationalId: 'NID-BR77231', age: 29, gender: 'Female', nationality: 'Brazilian', address: '88 Copacabana Ave, Rio', criminalRecord: null, isFlagged: false, photoUrl: '' },
  { id: 'p-005', fullName: "James O'Brien", nationalId: 'PSP-UK9921', age: 52, gender: 'Male', nationality: 'British', address: '7 Baker St, London', criminalRecord: 'Armed Robbery — Wanted by Europol', isFlagged: true, photoUrl: '' },
  { id: 'p-006', fullName: 'Yuki Tanaka', nationalId: 'NID-JP33821', age: 37, gender: 'Female', nationality: 'Japanese', address: '3-14 Shibuya, Tokyo', criminalRecord: null, isFlagged: false, photoUrl: '' },
];

export const detections: Detection[] = [
  { id: 'd-001', personId: 'p-003', personName: 'Viktor Petrov', cameraId: 'cam-002', cameraName: 'CAM-002', cameraLocation: 'Shibuya Crossing, Tokyo', timestamp: '2026-03-08T14:31:42Z', confidence: 94.7, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-002', personId: 'p-001', personName: 'Ahmed Al-Rashid', cameraId: 'cam-001', cameraName: 'CAM-001', cameraLocation: 'Times Square, New York', timestamp: '2026-03-08T14:28:11Z', confidence: 88.3, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-003', personId: null, personName: null, cameraId: 'cam-004', cameraName: 'CAM-004', cameraLocation: 'Jackson Hole, Wyoming', timestamp: '2026-03-08T14:25:33Z', confidence: 0, isFlagged: false, photoUrl: '', matched: false },
  { id: 'd-004', personId: 'p-005', personName: "James O'Brien", cameraId: 'cam-003', cameraName: 'CAM-003', cameraLocation: 'Venice, Italy', timestamp: '2026-03-08T14:22:07Z', confidence: 91.2, isFlagged: true, photoUrl: '', matched: true },
  { id: 'd-005', personId: 'p-002', personName: 'Sara Hadid', cameraId: 'cam-001', cameraName: 'CAM-001', cameraLocation: 'Times Square, New York', timestamp: '2026-03-08T14:18:55Z', confidence: 96.1, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-006', personId: null, personName: null, cameraId: 'cam-005', cameraName: 'CAM-005', cameraLocation: 'Namie Town, Japan', timestamp: '2026-03-08T14:15:20Z', confidence: 0, isFlagged: false, photoUrl: '', matched: false },
  { id: 'd-007', personId: 'p-006', personName: 'Yuki Tanaka', cameraId: 'cam-004', cameraName: 'CAM-004', cameraLocation: 'Jackson Hole, Wyoming', timestamp: '2026-03-08T14:10:44Z', confidence: 87.9, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-008', personId: 'p-004', personName: 'Maria Santos', cameraId: 'cam-002', cameraName: 'CAM-002', cameraLocation: 'Shibuya Crossing, Tokyo', timestamp: '2026-03-08T14:05:12Z', confidence: 92.5, isFlagged: false, photoUrl: '', matched: true },
  { id: 'd-009', personId: 'p-003', personName: 'Viktor Petrov', cameraId: 'cam-006', cameraName: 'CAM-006', cameraLocation: 'Bratislava, Slovakia', timestamp: '2026-03-08T13:45:30Z', confidence: 89.1, isFlagged: true, photoUrl: '', matched: true },
];
