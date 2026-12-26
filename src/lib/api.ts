const BASE = "/api";

export interface WatchlistPerson {
  id: string;
  user_id?: string;
  full_name: string;
  national_id: string | null;
  age: number | null;
  gender: string | null;
  nationality: string | null;
  address: string | null;
  criminal_record: string | null;
  is_flagged: boolean;
  photo_url: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface EventRecord {
  id: string;
  user_id?: string;
  person_id: string | null;
  camera_id: string;
  camera_name: string;
  camera_location: string;
  detection_type: string;
  label: string | null;
  confidence: number;
  lat: number | null;
  lng: number | null;
  plate_number: string | null;
  vehicle_type: string | null;
  vehicle_color: string | null;
  is_flagged: boolean;
  matched: boolean;
  created_at: string;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error("Service unavailable — please try again later.");
    }
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export async function logEvent(payload: {
  person_id?: string | null;
  camera_id: string;
  camera_name: string;
  camera_location: string;
  detection_type:
    | "sighting"
    | "phone_lookup"
    | "imei_lookup"
    | "bluetooth_scan"
    | "watchlist"
    | "camera"
    | "observation";
  label: string;
  confidence?: number;
  lat?: number | null;
  lng?: number | null;
  is_flagged?: boolean;
  matched?: boolean;
}): Promise<EventRecord | null> {
  try {
    return await apiRequest<EventRecord>("/detections", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    return null;
  }
}
