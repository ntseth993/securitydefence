import { useState, useEffect, useCallback } from "react";

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
  source?: "gps" | "ip";
}

export type GeoStatus = "idle" | "requesting" | "granted" | "denied" | "unavailable";

/** Fall back to IP-based geolocation via ipapi.co (no key required). */
async function fetchIpLocation(): Promise<GeoLocation | null> {
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("ipapi error");
    const d = await res.json();
    if (!d.latitude || !d.longitude) return null;
    return {
      lat: d.latitude,
      lng: d.longitude,
      accuracy: 50000, // IP geolocation accuracy ~50 km
      timestamp: Date.now(),
      source: "ip",
    };
  } catch {
    return null;
  }
}

export function useGeolocation(autoRequest = false) {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(async () => {
    if (!navigator.geolocation) {
      // No GPS API at all — try IP fallback immediately
      setStatus("requesting");
      const ipLoc = await fetchIpLocation();
      if (ipLoc) { setLocation(ipLoc); setStatus("granted"); }
      else { setStatus("unavailable"); setError("Geolocation unavailable."); }
      return;
    }

    setStatus("requesting");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
          source: "gps",
        });
        setStatus("granted");
        setError(null);
      },
      async (err) => {
        // GPS denied/blocked (common in iframes) — fall back to IP location
        const ipLoc = await fetchIpLocation();
        if (ipLoc) {
          setLocation(ipLoc);
          setStatus("granted");
          setError(null);
        } else {
          setStatus("denied");
          setError(err.message);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    if (autoRequest) request();
  }, [autoRequest, request]);

  return { status, location, error, request };
}
