export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'processing';
  ip?: string;
  lastFrame?: string;
  detections?: number;
  streamUrl?: string;
  posterUrl?: string;
  sourceUrl?: string;
  streamType: 'mp4' | 'youtube' | 'iframe' | 'image' | 'hls';
  country: string;
  region: string;
  source?: string;
  isCustom?: boolean;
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
  personId: string | null;
  type: 'sighting' | 'phone_lookup' | 'imei_lookup' | 'bluetooth_scan' | 'observation' | 'camera' | 'watchlist';
  timestamp: string;
  location: string;
  lat: number;
  lng: number;
  details: string;
  isFlagged?: boolean;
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

const proxyImg = (url: string) => `/api/cameras/image?url=${encodeURIComponent(url)}`;
const proxyVideo = (url: string) => `/api/cameras/video?url=${encodeURIComponent(url)}`;
const tflCam = (id: string, code: string, location: string): Camera => {
  const base = `https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/${code}`;
  return {
    id,
    name: `TFL-${code.split('.').pop()}`,
    location: `${location}, London`,
    country: 'UK',
    region: 'Europe',
    status: 'online',
    source: 'TfL JamCam',
    streamUrl: proxyVideo(`${base}.mp4`),
    posterUrl: proxyImg(`${base}.jpg`),
    sourceUrl: `${base}.mp4`,
    streamType: 'mp4',
  };
};

// Verified live public video streams first, followed by YouTube Live and snapshot-only government traffic feeds
export const cameras: Camera[] = [
  // London — Transport for London (TfL) JamCams (real moving H.264 MP4 traffic video clips, refreshed continuously)
  tflCam('tfl-07450', '00001.07450', 'Piccadilly Circus'),
  tflCam('tfl-08858', '00001.08858', 'Oxford St & Orchard St'),
  tflCam('tfl-08750', '00001.08750', 'Hyde Park Corner'),
  tflCam('tfl-03500', '00001.03500', 'Tower Bridge Approach'),
  tflCam('tfl-06519', '00001.06519', 'Buckingham Palace Rd'),
  tflCam('tfl-02500', '00001.02500', 'Victoria Embankment'),
  tflCam('tfl-06511', '00001.06511', 'Victoria St & Wilton Rd'),
  tflCam('tfl-07387', '00001.07387', 'Euston Rd & Conway St'),
  tflCam('tfl-06593', '00001.06593', 'Knightsbridge, Albert Gate'),

  // Live city YouTube cams (continuous streaming)
  {
    id: 'cam-syd-01',
    name: 'SYD-HARBOUR',
    location: 'Sydney Harbour, Australia',
    country: 'Australia',
    region: 'Oceania',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/SEg0VujJiFU?autoplay=1&mute=1&loop=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-as-01',
    name: 'TKY-SHIBUYA',
    location: 'Shibuya Crossing, Tokyo',
    country: 'Japan',
    region: 'Asia',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/faogT8-Nu8A?autoplay=1&mute=1&loop=1',
    streamType: 'youtube',
  },

  // Live news broadcasts — YouTube embeds
  {
    id: 'cam-news-01',
    name: 'BBC-LIVE',
    location: 'BBC News — London',
    country: 'UK',
    region: 'Europe',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UC16niRr50-MSBwiO3YDb3RA&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-02',
    name: 'SKY-LIVE',
    location: 'Sky News — UK Live',
    country: 'UK',
    region: 'Europe',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCoMdktPbSTixAyNGwb-UYkQ&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-03',
    name: 'AJE-LIVE',
    location: 'Al Jazeera English',
    country: 'Qatar',
    region: 'Middle East',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCNye-wNBqNL5ZzHSJj3l8Bg&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-04',
    name: 'DW-LIVE',
    location: 'DW News — Berlin',
    country: 'Germany',
    region: 'Europe',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCknLrEdhRCp1aegoMqRaCZg&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-05',
    name: 'F24-LIVE',
    location: 'France 24 English',
    country: 'France',
    region: 'Europe',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCQfwfsi5VrQ8yKZ-UWmAEFg&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-06',
    name: 'EURONEWS',
    location: 'Euronews — Brussels',
    country: 'Belgium',
    region: 'Europe',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCSrZ3UV4jOidv8ppoVuvW9Q&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-news-08',
    name: 'ABC-LIVE',
    location: 'ABC News Live — USA',
    country: 'USA',
    region: 'North America',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UCBi2mrWuNuyYy4gbM6fU18Q&autoplay=1&mute=1',
    streamType: 'youtube',
  },
  {
    id: 'cam-rw-002',
    name: 'TRT-WORLD',
    location: 'TRT World — Istanbul',
    country: 'Turkey',
    region: 'Middle East',
    status: 'online',
    source: 'YouTube Live',
    streamUrl: 'https://www.youtube.com/embed/live_stream?channel=UC7fWeaHhqgM4Ry-RMpM2YYw&autoplay=1&mute=1',
    streamType: 'youtube',
  },

  // Snapshot-only government traffic cameras (no video stream published by these open APIs)
  {
    id: 'sg-2701',
    name: 'LTA-2701',
    location: 'Woodlands Checkpoint, Singapore',
    country: 'Singapore',
    region: 'Asia',
    status: 'online',
    source: 'SG LTA Snapshot',
    streamUrl: '/api/cameras/sg/2701',
    sourceUrl: 'https://api.data.gov.sg/v1/transport/traffic-images',
    streamType: 'image',
  },
  {
    id: 'sg-2702',
    name: 'LTA-2702',
    location: 'BKE Woodlands Approach, Singapore',
    country: 'Singapore',
    region: 'Asia',
    status: 'online',
    source: 'SG LTA Snapshot',
    streamUrl: '/api/cameras/sg/2702',
    sourceUrl: 'https://api.data.gov.sg/v1/transport/traffic-images',
    streamType: 'image',
  },
  {
    id: 'sg-4703',
    name: 'LTA-4703',
    location: 'Tuas Second Link, Singapore',
    country: 'Singapore',
    region: 'Asia',
    status: 'online',
    source: 'SG LTA Snapshot',
    streamUrl: '/api/cameras/sg/4703',
    sourceUrl: 'https://api.data.gov.sg/v1/transport/traffic-images',
    streamType: 'image',
  },
  {
    id: 'fi-c0151301',
    name: 'FI-C0151301',
    location: 'Ring I Pakila, Helsinki',
    country: 'Finland',
    region: 'Europe',
    status: 'online',
    source: 'Fintraffic Snapshot',
    streamUrl: proxyImg('https://weathercam.digitraffic.fi/C0151301.jpg'),
    sourceUrl: 'https://weathercam.digitraffic.fi/C0151301.jpg',
    streamType: 'image',
  },
  {
    id: 'fi-c0152301',
    name: 'FI-C0152301',
    location: 'Highway 4 Tattarisuo, Helsinki',
    country: 'Finland',
    region: 'Europe',
    status: 'online',
    source: 'Fintraffic Snapshot',
    streamUrl: proxyImg('https://weathercam.digitraffic.fi/C0152301.jpg'),
    sourceUrl: 'https://weathercam.digitraffic.fi/C0152301.jpg',
    streamType: 'image',
  },
  {
    id: 'fi-c0152600',
    name: 'FI-C0152600',
    location: 'Ring III, Espoo',
    country: 'Finland',
    region: 'Europe',
    status: 'online',
    source: 'Fintraffic Snapshot',
    streamUrl: proxyImg('https://weathercam.digitraffic.fi/C0152600.jpg'),
    sourceUrl: 'https://weathercam.digitraffic.fi/C0152600.jpg',
    streamType: 'image',
  },
  {
    id: 'hk-h204f',
    name: 'HK-H204F',
    location: 'Hong Kong Island Corridor',
    country: 'Hong Kong',
    region: 'Asia',
    status: 'online',
    source: 'HK TD Snapshot',
    streamUrl: proxyImg('https://tdcctv.data.one.gov.hk/H204F.JPG'),
    sourceUrl: 'https://tdcctv.data.one.gov.hk/H204F.JPG',
    streamType: 'image',
  },
  {
    id: 'hk-k107f',
    name: 'HK-K107F',
    location: 'Kowloon Arterial View',
    country: 'Hong Kong',
    region: 'Asia',
    status: 'online',
    source: 'HK TD Snapshot',
    streamUrl: proxyImg('https://tdcctv.data.one.gov.hk/K107F.JPG'),
    sourceUrl: 'https://tdcctv.data.one.gov.hk/K107F.JPG',
    streamType: 'image',
  },
];

// Kept empty so no fabricated records appear anywhere
export const persons: Person[] = [];
export const cameraDetections: Record<string, DetectedObject[]> = {};
export const detections: Detection[] = [];
export const trackingEvents: TrackingEvent[] = [];

export const getVehicleImage = (vehicleType?: string): string => {
  if (!vehicleType) return '/vehicles/sedan.jpg';
  const t = vehicleType.toLowerCase();
  if (t.includes('bus')) return '/vehicles/bus.jpg';
  if (t.includes('suv')) return '/vehicles/suv.jpg';
  if (t.includes('truck') || t.includes('cargo') || t.includes('tanker')) return '/vehicles/truck.jpg';
  if (t.includes('pickup')) return '/vehicles/truck.jpg';
  return '/vehicles/sedan.jpg';
};
