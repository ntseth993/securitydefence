import { useState, useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Activity, Plane, MapPin, Wifi, RefreshCw, Loader2,
  AlertTriangle, Globe, Radio, LocateFixed, Layers, Eye, EyeOff,
  Clock, Zap, Navigation, ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGeolocation } from "@/hooks/useGeolocation";

interface EarthquakeFeature {
  id: string;
  properties: { mag: number; place: string; time: number; url: string; status: string; type: string };
  geometry: { coordinates: [number, number, number] };
}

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

interface LiveCounts {
  quakes: number;
  aircraft: number;
  lastQuakeRefresh: Date | null;
  lastAircraftRefresh: Date | null;
}

const BASE_LAYERS = [
  {
    id: "dark",
    label: "Dark",
    icon: "🌑",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attr: "&copy; CARTO",
  },
  {
    id: "satellite",
    label: "Satellite",
    icon: "🛰️",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr: "&copy; Esri",
  },
  {
    id: "street",
    label: "Street",
    icon: "🗺️",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: "&copy; OSM",
  },
  {
    id: "terrain",
    label: "Terrain",
    icon: "🏔️",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attr: "&copy; OpenTopoMap",
  },
];

const OVERLAY_KEYS = ["gps", "earthquakes", "aircraft"] as const;
type OverlayKey = typeof OVERLAY_KEYS[number];

const OVERLAY_META: Record<OverlayKey, { label: string; color: string; icon: React.ElementType }> = {
  gps: { label: "My GPS", color: "text-success", icon: LocateFixed },
  earthquakes: { label: "Earthquakes", color: "text-destructive", icon: Activity },
  aircraft: { label: "Live Aircraft", color: "text-info", icon: Plane },
};

async function fetchEarthquakes(): Promise<EarthquakeFeature[]> {
  const res = await fetch(
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson",
    { signal: AbortSignal.timeout(10000) }
  );
  const data = await res.json();
  return (data.features || []).filter((f: EarthquakeFeature) => f.geometry && f.geometry.coordinates);
}

async function fetchAircraft(): Promise<Aircraft[]> {
  try {
    const res = await fetch("https://opensky-network.org/api/states/all?lamin=-5&lomin=28&lamax=5&lomax=42", {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("OpenSky rate limited");
    const data = await res.json();
    const states: Aircraft[] = (data.states || [])
      .filter((s: any[]) => s[5] !== null && s[6] !== null)
      .map((s: any[]) => ({
        icao24: s[0],
        callsign: (s[1] || "N/A").trim() || "N/A",
        origin_country: s[2] || "Unknown",
        lon: s[5],
        lat: s[6],
        geo_altitude: s[13],
        velocity: s[9],
        true_track: s[10],
        on_ground: s[8],
      }));
    return states;
  } catch {
    return [];
  }
}

function magColor(mag: number): string {
  if (mag >= 5) return "#ef4444";
  if (mag >= 4) return "#f97316";
  if (mag >= 3) return "#f59e0b";
  if (mag >= 2) return "#eab308";
  return "#22c55e";
}

function magRadius(mag: number): number {
  return Math.max(4, mag * 3.5);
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

  const [activeBase, setActiveBase] = useState("dark");
  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({ gps: true, earthquakes: true, aircraft: true });
  const [quakes, setQuakes] = useState<EarthquakeFeature[]>([]);
  const [planes, setPlanes] = useState<Aircraft[]>([]);
  const [counts, setCounts] = useState<LiveCounts>({ quakes: 0, aircraft: 0, lastQuakeRefresh: null, lastAircraftRefresh: null });
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingA, setLoadingA] = useState(false);
  const [layerPanelOpen, setLayerPanelOpen] = useState(true);

  const { status: geoStatus, location: geoLoc, request: requestGeo } = useGeolocation(true);

  // Init map once
  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstance.current) return;

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
      center: [0, 35],
      zoom: 5,
    });
    mapInstance.current = map;
    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Build base layers
    BASE_LAYERS.forEach(bl => {
      const tl = L.tileLayer(bl.url, { maxZoom: 19, attribution: bl.attr });
      baseLayers.current[bl.id] = tl;
      if (bl.id === "dark") tl.addTo(map);
    });

    // Add all overlay layer groups to map initially (visibility controlled by adding/removing)
    OVERLAY_KEYS.forEach(k => layerGroups.current[k].addTo(map));

    return () => {
      if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; }
    };
  }, []);

  // Switch base layer
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    Object.entries(baseLayers.current).forEach(([id, tl]) => {
      if (id === activeBase) { if (!map.hasLayer(tl)) tl.addTo(map); }
      else { if (map.hasLayer(tl)) map.removeLayer(tl); }
    });
  }, [activeBase]);

  // Toggle overlay visibility
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    OVERLAY_KEYS.forEach(k => {
      const lg = layerGroups.current[k];
      if (overlays[k]) { if (!map.hasLayer(lg)) lg.addTo(map); }
      else { if (map.hasLayer(lg)) map.removeLayer(lg); }
    });
  }, [overlays]);

  // Render GPS marker
  useEffect(() => {
    if (!geoLoc) return;
    const lg = layerGroups.current.gps;
    lg.clearLayers();

    const pulse = L.circleMarker([geoLoc.lat, geoLoc.lng], {
      radius: 22, fillColor: "transparent", color: "#22c55e", weight: 1.5, opacity: 0.4,
    });
    const dot = L.circleMarker([geoLoc.lat, geoLoc.lng], {
      radius: 9, fillColor: "#22c55e", color: "#22c55e", weight: 2, fillOpacity: 0.9,
    });
    const acc = L.circle([geoLoc.lat, geoLoc.lng], {
      radius: geoLoc.accuracy, color: "#22c55e", fillColor: "#22c55e",
      weight: 1, opacity: 0.3, fillOpacity: 0.05,
    });

    dot.bindPopup(`<div style="font-family:monospace;font-size:10px">
      <b style="color:#22c55e">● YOUR LOCATION (GPS)</b><br>
      ${geoLoc.lat.toFixed(6)}°, ${geoLoc.lng.toFixed(6)}°<br>
      Accuracy: ±${Math.round(geoLoc.accuracy)}m<br>
      <small>${new Date(geoLoc.timestamp).toLocaleTimeString()}</small>
    </div>`);

    lg.addLayer(acc);
    lg.addLayer(pulse);
    lg.addLayer(dot);

    if (mapInstance.current && overlays.gps) {
      mapInstance.current.setView([geoLoc.lat, geoLoc.lng], Math.max(mapInstance.current.getZoom(), 7));
    }
  }, [geoLoc]);

  // Render earthquakes
  useEffect(() => {
    const lg = layerGroups.current.earthquakes;
    lg.clearLayers();
    quakes.forEach(eq => {
      const [lon, lat, depth] = eq.geometry.coordinates;
      const mag = eq.properties.mag;
      const color = magColor(mag);
      const radius = magRadius(mag);
      const time = new Date(eq.properties.time).toLocaleTimeString();

      const circle = L.circleMarker([lat, lon], {
        radius, fillColor: color, color, weight: 1.5, opacity: 1, fillOpacity: 0.6,
      });
      circle.bindPopup(`<div style="font-family:monospace;font-size:10px;min-width:200px">
        <b style="color:${color}">M${mag.toFixed(1)} Earthquake</b><br>
        ${eq.properties.place}<br>
        Depth: ${depth.toFixed(1)} km<br>
        <small>${time}</small>
      </div>`);
      lg.addLayer(circle);
    });
  }, [quakes]);

  // Render aircraft
  useEffect(() => {
    const lg = layerGroups.current.aircraft;
    lg.clearLayers();
    planes.slice(0, 80).forEach(ac => {
      if (!ac.lat || !ac.lon) return;
      const track = ac.true_track ?? 0;
      const speed = ac.velocity ? `${Math.round(ac.velocity * 3.6)} km/h` : "?";
      const alt = ac.geo_altitude ? `${Math.round(ac.geo_altitude)}m` : "ground";
      const color = ac.on_ground ? "#94a3b8" : "#0ea5e9";

      const icon = L.divIcon({
        html: `<div style="
          transform: rotate(${track}deg);
          color: ${color};
          font-size: 14px;
          line-height: 1;
          text-shadow: 0 0 4px rgba(0,0,0,0.8);
          filter: drop-shadow(0 0 3px ${color});
        ">✈</div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        className: "",
      });

      const marker = L.marker([ac.lat, ac.lon], { icon });
      marker.bindPopup(`<div style="font-family:monospace;font-size:10px;min-width:180px">
        <b style="color:#0ea5e9">✈ ${ac.callsign}</b><br>
        ICAO: ${ac.icao24}<br>
        Country: ${ac.origin_country}<br>
        Altitude: ${alt} · Speed: ${speed}<br>
        Status: ${ac.on_ground ? "On Ground" : "Airborne"}
      </div>`);
      lg.addLayer(marker);
    });
  }, [planes]);

  const refreshQuakes = useCallback(async () => {
    setLoadingQ(true);
    try {
      const data = await fetchEarthquakes();
      setQuakes(data);
      setCounts(c => ({ ...c, quakes: data.length, lastQuakeRefresh: new Date() }));
    } catch {}
    setLoadingQ(false);
  }, []);

  const refreshAircraft = useCallback(async () => {
    setLoadingA(true);
    try {
      const data = await fetchAircraft();
      setPlanes(data);
      setCounts(c => ({ ...c, aircraft: data.length, lastAircraftRefresh: new Date() }));
    } catch {}
    setLoadingA(false);
  }, []);

  // Initial fetch
  useEffect(() => {
    refreshQuakes();
    refreshAircraft();
  }, []);

  // Auto-refresh
  useEffect(() => {
    const qTimer = setInterval(refreshQuakes, 120_000);
    const aTimer = setInterval(refreshAircraft, 45_000);
    return () => { clearInterval(qTimer); clearInterval(aTimer); };
  }, [refreshQuakes, refreshAircraft]);

  const toggleOverlay = (key: OverlayKey) => {
    setOverlays(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const timeAgo = (d: Date | null) => {
    if (!d) return "—";
    const s = Math.round((Date.now() - d.getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    return `${Math.floor(s / 60)}m ago`;
  };

  return (
    <div className="space-y-3">
      {/* Stats bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card/60 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
          <span className="font-mono text-[10px] font-bold text-primary uppercase tracking-widest">Live Intelligence Map</span>
        </div>

        {/* GPS status */}
        <div className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[9px]",
          geoStatus === "granted" ? "border-success/40 bg-success/10 text-success" : "border-muted text-muted-foreground")}>
          <LocateFixed className="h-2.5 w-2.5" />
          {geoStatus === "granted"
            ? geoLoc?.source === "ip" ? "IP Location (approx.)" : "GPS Active"
            : geoStatus === "requesting" ? "Locating..."
            : "Location Off"}
        </div>

        {/* Quake count */}
        <div className="flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-0.5 font-mono text-[9px] text-destructive">
          <Activity className="h-2.5 w-2.5" />
          {counts.quakes} earthquakes · {timeAgo(counts.lastQuakeRefresh)}
          <button onClick={refreshQuakes} disabled={loadingQ}
            className="ml-1 hover:text-destructive/70 transition-colors">
            <RefreshCw className={cn("h-2.5 w-2.5", loadingQ && "animate-spin")} />
          </button>
        </div>

        {/* Aircraft count */}
        <div className="flex items-center gap-1.5 rounded-full border border-info/40 bg-info/10 px-2.5 py-0.5 font-mono text-[9px] text-info">
          <Plane className="h-2.5 w-2.5" />
          {counts.aircraft} aircraft · {timeAgo(counts.lastAircraftRefresh)}
          <button onClick={refreshAircraft} disabled={loadingA}
            className="ml-1 hover:text-info/70 transition-colors">
            <RefreshCw className={cn("h-2.5 w-2.5", loadingA && "animate-spin")} />
          </button>
        </div>

        {geoStatus === "denied" && (
          <button onClick={requestGeo}
            className="flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 font-mono text-[9px] text-warning hover:bg-warning/20 transition-colors">
            <LocateFixed className="h-2.5 w-2.5" /> Enable GPS
          </button>
        )}

        <span className="ml-auto font-mono text-[9px] text-muted-foreground">Auto-refreshes every 2min (quakes) · 45s (aircraft)</span>
      </div>

      {/* Map container */}
      <div className="relative rounded-2xl border border-border/50 overflow-hidden" style={{ height: "calc(100vh - 320px)", minHeight: 520 }}>
        <div ref={mapRef} className="h-full w-full" />

        {/* Layer Panel */}
        <div className="absolute top-3 left-3 z-[1000] min-w-[200px]">
          <div className="rounded-xl border border-border/60 bg-background/95 backdrop-blur-sm overflow-hidden shadow-lg">
            <button
              onClick={() => setLayerPanelOpen(p => !p)}
              className="flex w-full items-center gap-2 px-3 py-2.5 hover:bg-muted/40 transition-colors"
            >
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-foreground">Layers</span>
              <ChevronDown className={cn("ml-auto h-3 w-3 text-muted-foreground transition-transform", layerPanelOpen && "rotate-180")} />
            </button>

            {layerPanelOpen && (
              <>
                {/* Base maps */}
                <div className="border-t border-border/40 px-3 py-2">
                  <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-2">Base Map</p>
                  <div className="grid grid-cols-2 gap-1">
                    {BASE_LAYERS.map(bl => (
                      <button
                        key={bl.id}
                        onClick={() => setActiveBase(bl.id)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-mono text-[9px] transition-all text-left",
                          activeBase === bl.id
                            ? "bg-primary text-primary-foreground font-bold"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <span>{bl.icon}</span> {bl.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Overlay layers */}
                <div className="border-t border-border/40 px-3 py-2">
                  <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-2">Live Overlays</p>
                  <div className="space-y-1.5">
                    {OVERLAY_KEYS.map(key => {
                      const meta = OVERLAY_META[key];
                      const on = overlays[key];
                      return (
                        <button
                          key={key}
                          onClick={() => toggleOverlay(key)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-mono text-[9px] transition-all",
                            on ? "bg-muted/60 text-foreground" : "text-muted-foreground hover:bg-muted/30"
                          )}
                        >
                          {on
                            ? <Eye className={cn("h-3 w-3 shrink-0", meta.color)} />
                            : <EyeOff className="h-3 w-3 shrink-0 text-muted-foreground" />}
                          <meta.icon className={cn("h-3 w-3 shrink-0", on ? meta.color : "text-muted-foreground")} />
                          <span className={on ? "font-bold" : ""}>{meta.label}</span>
                          {key === "earthquakes" && counts.quakes > 0 && (
                            <span className="ml-auto rounded-full bg-destructive/20 px-1.5 py-0.5 text-[7px] font-bold text-destructive">{counts.quakes}</span>
                          )}
                          {key === "aircraft" && counts.aircraft > 0 && (
                            <span className="ml-auto rounded-full bg-info/20 px-1.5 py-0.5 text-[7px] font-bold text-info">{counts.aircraft}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Legend */}
                <div className="border-t border-border/40 px-3 py-2">
                  <p className="font-mono text-[8px] uppercase tracking-widest text-muted-foreground mb-1.5">Earthquake Scale</p>
                  {[{ label: "M5+", color: "#ef4444" }, { label: "M4–5", color: "#f97316" }, { label: "M3–4", color: "#f59e0b" }, { label: "<M3", color: "#22c55e" }].map(e => (
                    <div key={e.label} className="flex items-center gap-2 py-0.5">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: e.color }} />
                      <span className="font-mono text-[8px] text-muted-foreground">{e.label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live badge */}
        <div className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 rounded-lg bg-background/90 border border-primary/40 px-2.5 py-1.5">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="font-mono text-[9px] font-bold text-primary">LIVE DATA</span>
        </div>

        {/* GPS locate button */}
        {geoStatus === "denied" && (
          <button
            onClick={requestGeo}
            className="absolute bottom-16 right-3 z-[1000] flex items-center gap-1.5 rounded-lg bg-success/90 px-3 py-2 font-mono text-[9px] font-bold text-white shadow hover:bg-success transition-colors"
          >
            <LocateFixed className="h-3 w-3" /> Enable GPS
          </button>
        )}

        {/* Data source credits */}
        <div className="absolute bottom-6 right-3 z-[1000] rounded-lg bg-background/80 border border-border/40 px-2 py-1">
          <p className="font-mono text-[7px] text-muted-foreground">
            Quakes: USGS · Aircraft: OpenSky Network · Map: © CARTO / Esri / OSM
          </p>
        </div>
      </div>

      {/* Data summary cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* GPS */}
        <div className="rounded-xl border border-success/30 bg-card/60 p-4">
          <div className="flex items-center gap-2 mb-3">
            <LocateFixed className="h-4 w-4 text-success" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Your Live Position</span>
          </div>
          {geoLoc ? (
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-bold text-success">{geoLoc.lat.toFixed(6)}°, {geoLoc.lng.toFixed(6)}°</p>
              <p className="font-mono text-[9px] text-muted-foreground">Accuracy: ±{Math.round(geoLoc.accuracy)}m</p>
              <p className="font-mono text-[9px] text-muted-foreground">Updated: {new Date(geoLoc.timestamp).toLocaleTimeString("en-US", { hour12: false })}</p>
            </div>
          ) : (
            <div>
              <p className="font-mono text-[9px] text-muted-foreground mb-2">{geoStatus === "requesting" ? "Waiting for permission..." : "GPS not enabled"}</p>
              {geoStatus === "denied" && (
                <button onClick={requestGeo} className="font-mono text-[9px] text-success underline">Request GPS access</button>
              )}
            </div>
          )}
        </div>

        {/* Recent earthquakes */}
        <div className="rounded-xl border border-destructive/30 bg-card/60 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="h-4 w-4 text-destructive" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Recent Earthquakes</span>
            {loadingQ && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-auto" />}
          </div>
          {quakes.length === 0 ? (
            <p className="font-mono text-[9px] text-muted-foreground">{loadingQ ? "Fetching from USGS..." : "No earthquakes in last hour"}</p>
          ) : (
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {quakes.slice(0, 5).map(eq => (
                <div key={eq.id} className="flex items-start gap-2">
                  <span className="font-mono text-[9px] font-bold shrink-0" style={{ color: magColor(eq.properties.mag) }}>
                    M{eq.properties.mag.toFixed(1)}
                  </span>
                  <span className="font-mono text-[9px] text-foreground truncate">{eq.properties.place}</span>
                </div>
              ))}
              {quakes.length > 5 && (
                <p className="font-mono text-[8px] text-muted-foreground">+{quakes.length - 5} more</p>
              )}
            </div>
          )}
        </div>

        {/* Aircraft */}
        <div className="rounded-xl border border-info/30 bg-card/60 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Plane className="h-4 w-4 text-info" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Live Aircraft (Region)</span>
            {loadingA && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-auto" />}
          </div>
          {planes.length === 0 ? (
            <p className="font-mono text-[9px] text-muted-foreground">{loadingA ? "Querying OpenSky Network..." : "No aircraft data (rate limit)"}</p>
          ) : (
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {planes.slice(0, 5).map(ac => (
                <div key={ac.icao24} className="flex items-center gap-2">
                  <span className="font-mono text-[9px] font-bold text-info shrink-0">{ac.callsign}</span>
                  <span className="font-mono text-[9px] text-muted-foreground truncate">{ac.origin_country}</span>
                  <span className="ml-auto font-mono text-[8px] text-muted-foreground shrink-0">
                    {ac.on_ground ? "GND" : ac.geo_altitude ? `${Math.round(ac.geo_altitude)}m` : "AIR"}
                  </span>
                </div>
              ))}
              {planes.length > 5 && (
                <p className="font-mono text-[8px] text-muted-foreground">+{planes.length - 5} more · click map markers for details</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
