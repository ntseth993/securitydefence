import { useState, useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Activity,
  Plane,
  RefreshCw,
  Loader2,
  LocateFixed,
  Layers,
  Eye,
  EyeOff,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGeolocation } from "@/hooks/useGeolocation";

interface EarthquakeFeature {
  id: string;
  properties: {
    mag: number;
    place: string;
    time: number;
    url: string;
    status: string;
    type: string;
  };
  geometry: { coordinates: [number, number, number] };
}

type OpenSkyStateRow = [
  string,
  string | null,
  string,
  number | null,
  number,
  number | null,
  number | null,
  number | null,
  boolean,
  number | null,
  number | null,
  number | null,
  number[] | null,
  number | null,
  string | null,
  boolean,
  number
];

interface Aircraft {
  icao24: string;
  callsign: string;
  origin_country: string;
  lon: number;
  lat: number;
  geo_altitude: number | null;
  velocity: number | null;
  true_track: number | null;
  on_ground: boolean;
}

const BASE_LAYERS = [
  {
    id: "dark",
    label: "Dark",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attr: "&copy; CARTO",
  },
  {
    id: "satellite",
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr: "&copy; Esri",
  },
  {
    id: "street",
    label: "Street",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: "&copy; OSM",
  },
  {
    id: "terrain",
    label: "Terrain",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attr: "&copy; OpenTopoMap",
  },
];

const OVERLAY_KEYS = ["gps", "earthquakes", "aircraft"] as const;
type OverlayKey = (typeof OVERLAY_KEYS)[number];

const OVERLAY_META: Record<
  OverlayKey,
  { label: string; color: string; icon: React.ElementType }
> = {
  gps: { label: "My Location", color: "text-primary", icon: LocateFixed },
  earthquakes: { label: "Earthquakes (USGS)", color: "text-destructive", icon: Activity },
  aircraft: { label: "Aircraft (OpenSky)", color: "text-info", icon: Plane },
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function magColor(mag: number): string {
  if (mag >= 5) return "#ef4444";
  if (mag >= 4) return "#f97316";
  if (mag >= 3) return "#f59e0b";
  if (mag >= 2) return "#eab308";
  return "#10b981";
}

function magRadius(mag: number): number {
  return Math.max(4, mag * 3.2);
}

async function fetchEarthquakes(): Promise<EarthquakeFeature[]> {
  const res = await fetch(
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson",
    { signal: AbortSignal.timeout(10000) }
  );
  if (!res.ok) throw new Error(`USGS HTTP ${res.status}`);
  const data = (await res.json()) as { features?: EarthquakeFeature[] };
  return (data.features ?? []).filter((f) => f.geometry?.coordinates);
}

async function fetchAircraftForBounds(bounds: L.LatLngBounds): Promise<Aircraft[]> {
  const lamin = Math.max(-85, bounds.getSouth());
  const lamax = Math.min(85, bounds.getNorth());
  const lomin = Math.max(-180, bounds.getWest());
  const lomax = Math.min(180, bounds.getEast());

  const url = `https://opensky-network.org/api/states/all?lamin=${lamin.toFixed(2)}&lomin=${lomin.toFixed(2)}&lamax=${lamax.toFixed(2)}&lomax=${lomax.toFixed(2)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (res.status === 429) throw new Error("OpenSky rate limit reached. Wait a moment and refresh.");
  if (!res.ok) throw new Error(`OpenSky HTTP ${res.status}`);

  const data = (await res.json()) as { states?: OpenSkyStateRow[] | null };
  return (data.states ?? [])
    .filter((s) => s[5] !== null && s[6] !== null)
    .map((s) => ({
      icao24: s[0],
      callsign: (s[1] || "N/A").trim() || "N/A",
      origin_country: s[2] || "Unknown",
      lon: s[5]!,
      lat: s[6]!,
      geo_altitude: s[13],
      velocity: s[9],
      true_track: s[10],
      on_ground: s[8],
    }));
}

export const LiveMapPanel = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const baseLayers = useRef<Record<string, L.TileLayer>>({});
  const layerGroups = useRef<Record<OverlayKey, L.LayerGroup>>({
    gps: L.layerGroup(),
    earthquakes: L.layerGroup(),
    aircraft: L.layerGroup(),
  });
  const centeredOnGeo = useRef(false);

  const [activeBase, setActiveBase] = useState("dark");
  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({
    gps: true,
    earthquakes: true,
    aircraft: true,
  });
  const [quakes, setQuakes] = useState<EarthquakeFeature[]>([]);
  const [planes, setPlanes] = useState<Aircraft[]>([]);
  const [quakeError, setQuakeError] = useState<string | null>(null);
  const [aircraftError, setAircraftError] = useState<string | null>(null);
  const [lastQuakeRefresh, setLastQuakeRefresh] = useState<Date | null>(null);
  const [lastAircraftRefresh, setLastAircraftRefresh] = useState<Date | null>(null);
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingA, setLoadingA] = useState(false);
  const [layerPanelOpen, setLayerPanelOpen] = useState(true);

  const { status: geoStatus, location: geoLoc, request: requestGeo } = useGeolocation(true);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
      center: [20, 0],
      zoom: 3,
    });
    mapInstance.current = map;
    L.control.zoom({ position: "bottomright" }).addTo(map);

    BASE_LAYERS.forEach((bl) => {
      const tl = L.tileLayer(bl.url, { maxZoom: 19, attribution: bl.attr });
      baseLayers.current[bl.id] = tl;
      if (bl.id === "dark") tl.addTo(map);
    });

    OVERLAY_KEYS.forEach((k) => layerGroups.current[k].addTo(map));

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    Object.entries(baseLayers.current).forEach(([id, tl]) => {
      if (id === activeBase && !map.hasLayer(tl)) tl.addTo(map);
      if (id !== activeBase && map.hasLayer(tl)) map.removeLayer(tl);
    });
  }, [activeBase]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    OVERLAY_KEYS.forEach((k) => {
      const lg = layerGroups.current[k];
      if (overlays[k] && !map.hasLayer(lg)) lg.addTo(map);
      if (!overlays[k] && map.hasLayer(lg)) map.removeLayer(lg);
    });
  }, [overlays]);

  useEffect(() => {
    if (!geoLoc) return;
    const lg = layerGroups.current.gps;
    lg.clearLayers();

    const dot = L.circleMarker([geoLoc.lat, geoLoc.lng], {
      radius: 8,
      fillColor: "#10b981",
      color: "#0f172a",
      weight: 2,
      fillOpacity: 0.95,
    });
    const acc = L.circle([geoLoc.lat, geoLoc.lng], {
      radius: geoLoc.accuracy,
      color: "#10b981",
      fillColor: "#10b981",
      weight: 1,
      opacity: 0.35,
      fillOpacity: 0.06,
    });

    dot.bindPopup(
      `<div style="font-size:12px;line-height:1.4">
        <div style="font-weight:600;color:#10b981">${geoLoc.source === "ip" ? "Approximate IP Location" : "GPS Location"}</div>
        <div style="font-family:monospace">${geoLoc.lat.toFixed(5)}, ${geoLoc.lng.toFixed(5)}</div>
        <div style="color:#94a3b8;font-size:11px">Accuracy: ±${Math.round(geoLoc.accuracy)} m</div>
      </div>`,
      { className: "dark-popup" }
    );

    lg.addLayer(acc);
    lg.addLayer(dot);

    if (mapInstance.current && overlays.gps && !centeredOnGeo.current) {
      centeredOnGeo.current = true;
      mapInstance.current.setView([geoLoc.lat, geoLoc.lng], 6);
    }
  }, [geoLoc, overlays.gps]);

  useEffect(() => {
    const lg = layerGroups.current.earthquakes;
    lg.clearLayers();
    quakes.forEach((eq) => {
      const [lon, lat, depth] = eq.geometry.coordinates;
      const mag = eq.properties.mag;
      const color = magColor(mag);
      const time = new Date(eq.properties.time).toLocaleTimeString();

      const circle = L.circleMarker([lat, lon], {
        radius: magRadius(mag),
        fillColor: color,
        color: "#0f172a",
        weight: 1,
        fillOpacity: 0.75,
      });
      circle.bindPopup(
        `<div style="font-size:12px;line-height:1.4;min-width:190px">
          <div style="font-weight:600;color:${color}">M${mag.toFixed(1)} Earthquake</div>
          <div>${escapeHtml(eq.properties.place || "Unknown location")}</div>
          <div style="color:#94a3b8;font-size:11px">Depth: ${depth.toFixed(1)} km · ${escapeHtml(time)}</div>
        </div>`,
        { className: "dark-popup" }
      );
      lg.addLayer(circle);
    });
  }, [quakes]);

  useEffect(() => {
    const lg = layerGroups.current.aircraft;
    lg.clearLayers();
    planes.slice(0, 120).forEach((ac) => {
      const track = ac.true_track ?? 0;
      const speed = ac.velocity ? `${Math.round(ac.velocity * 3.6)} km/h` : "N/A";
      const alt = ac.geo_altitude ? `${Math.round(ac.geo_altitude)} m` : ac.on_ground ? "Ground" : "N/A";
      const color = ac.on_ground ? "#94a3b8" : "#38bdf8";

      const icon = L.divIcon({
        html: `<div style="transform:rotate(${track}deg);color:${color};font-size:14px;line-height:1;">▲</div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
        className: "",
      });

      const marker = L.marker([ac.lat, ac.lon], { icon });
      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.4;min-width:180px">
          <div style="font-weight:600;color:${color}">${escapeHtml(ac.callsign)}</div>
          <div>ICAO: <span style="font-family:monospace">${escapeHtml(ac.icao24)}</span></div>
          <div>Origin: ${escapeHtml(ac.origin_country)}</div>
          <div style="color:#94a3b8;font-size:11px">Alt: ${escapeHtml(alt)} · Speed: ${escapeHtml(speed)}</div>
        </div>`,
        { className: "dark-popup" }
      );
      lg.addLayer(marker);
    });
  }, [planes]);

  const refreshQuakes = useCallback(async () => {
    setLoadingQ(true);
    setQuakeError(null);
    try {
      const data = await fetchEarthquakes();
      setQuakes(data);
      setLastQuakeRefresh(new Date());
    } catch (err) {
      setQuakeError(err instanceof Error ? err.message : "Failed to fetch USGS earthquake feed");
    } finally {
      setLoadingQ(false);
    }
  }, []);

  const refreshAircraft = useCallback(async () => {
    const map = mapInstance.current;
    if (!map) return;
    setLoadingA(true);
    setAircraftError(null);
    try {
      const data = await fetchAircraftForBounds(map.getBounds());
      setPlanes(data);
      setLastAircraftRefresh(new Date());
    } catch (err) {
      setAircraftError(err instanceof Error ? err.message : "Failed to fetch OpenSky aircraft feed");
    } finally {
      setLoadingA(false);
    }
  }, []);

  useEffect(() => {
    refreshQuakes();
    refreshAircraft();
  }, [refreshQuakes, refreshAircraft]);

  useEffect(() => {
    const qTimer = setInterval(refreshQuakes, 120_000);
    return () => clearInterval(qTimer);
  }, [refreshQuakes]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Live Map</span>
          <span aria-hidden="true">·</span>
          <span>
            {geoStatus === "granted"
              ? geoLoc?.source === "ip"
                ? "IP location (approx.)"
                : "GPS active"
              : geoStatus === "requesting"
                ? "Locating…"
                : "Location off"}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{quakes.length} earthquakes (last hr)</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{planes.length} aircraft in view</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refreshQuakes}
            disabled={loadingQ}
            className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3 w-3", loadingQ && "animate-spin")} />
            Quakes
          </button>
          <button
            type="button"
            onClick={refreshAircraft}
            disabled={loadingA}
            className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3 w-3", loadingA && "animate-spin")} />
            Aircraft in view
          </button>
          {geoStatus !== "granted" && (
            <button
              type="button"
              onClick={requestGeo}
              className="flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              <LocateFixed className="h-3 w-3" />
              Locate me
            </button>
          )}
        </div>
      </div>

      {(quakeError || aircraftError) && (
        <div className="space-y-1.5 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning">
          {quakeError && (
            <p className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              USGS feed: {quakeError}
            </p>
          )}
          {aircraftError && (
            <p className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              OpenSky feed: {aircraftError}
            </p>
          )}
        </div>
      )}

      <div
        className="relative overflow-hidden rounded-lg border border-border bg-card"
        style={{ height: "calc(100vh - 340px)", minHeight: 480 }}
      >
        <div ref={mapRef} className="h-full w-full" />

        <div className="absolute left-3 top-3 z-[1000] w-52 overflow-hidden rounded-lg border border-border bg-popover/95 shadow-xl">
          <button
            type="button"
            onClick={() => setLayerPanelOpen((p) => !p)}
            className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted/60"
          >
            <span className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Layers
            </span>
            <ChevronDown
              className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", layerPanelOpen && "rotate-180")}
            />
          </button>

          {layerPanelOpen && (
            <div className="space-y-3 border-t border-border p-3">
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Base map</p>
                <div className="grid grid-cols-2 gap-1">
                  {BASE_LAYERS.map((bl) => (
                    <button
                      key={bl.id}
                      type="button"
                      onClick={() => setActiveBase(bl.id)}
                      className={cn(
                        "rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors",
                        activeBase === bl.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/50 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {bl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Data overlays</p>
                <div className="space-y-1">
                  {OVERLAY_KEYS.map((key) => {
                    const meta = OVERLAY_META[key];
                    const on = overlays[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setOverlays((prev) => ({ ...prev, [key]: !prev[key] }))}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
                          on ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/50"
                        )}
                      >
                        {on ? (
                          <Eye className={cn("h-3.5 w-3.5 shrink-0", meta.color)} />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-foreground">
            <LocateFixed className="h-3.5 w-3.5 text-primary" />
            Your Position
          </div>
          {geoLoc ? (
            <div className="space-y-1 text-xs">
              <p className="font-mono text-foreground tabular-nums">
                {geoLoc.lat.toFixed(5)}, {geoLoc.lng.toFixed(5)}
              </p>
              <p className="text-muted-foreground">
                Accuracy: ±{Math.round(geoLoc.accuracy)} m · {geoLoc.source === "ip" ? "IP estimate" : "GPS"}
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {geoStatus === "requesting" ? "Requesting location…" : "Location unavailable or denied."}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-foreground">
            <span className="flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-destructive" />
              Recent Earthquakes
            </span>
            {loadingQ && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
          </div>
          {quakes.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {quakeError || (loadingQ ? "Fetching USGS feed…" : "No earthquakes in the past hour.")}
            </p>
          ) : (
            <div className="space-y-1 text-xs">
              {quakes.slice(0, 4).map((eq) => (
                <div key={eq.id} className="flex items-center gap-2">
                  <span
                    className="shrink-0 font-mono font-semibold tabular-nums"
                    style={{ color: magColor(eq.properties.mag) }}
                  >
                    M{eq.properties.mag.toFixed(1)}
                  </span>
                  <span className="truncate text-muted-foreground">{eq.properties.place}</span>
                </div>
              ))}
            </div>
          )}
          {lastQuakeRefresh && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Updated {lastQuakeRefresh.toLocaleTimeString()}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-foreground">
            <span className="flex items-center gap-2">
              <Plane className="h-3.5 w-3.5 text-info" />
              Aircraft in Viewport
            </span>
            {loadingA && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
          </div>
          {planes.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {aircraftError || (loadingA ? "Querying OpenSky Network…" : "Pan or zoom map and click Aircraft in view.")}
            </p>
          ) : (
            <div className="space-y-1 text-xs">
              {planes.slice(0, 4).map((ac) => (
                <div key={ac.icao24} className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-info">{ac.callsign}</span>
                  <span className="truncate text-muted-foreground">{ac.origin_country}</span>
                  <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                    {ac.on_ground ? "GND" : ac.geo_altitude ? `${Math.round(ac.geo_altitude)}m` : "AIR"}
                  </span>
                </div>
              ))}
            </div>
          )}
          {lastAircraftRefresh && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Updated {lastAircraftRefresh.toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
