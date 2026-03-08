import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { type TrackingEvent } from "@/data/mockData";
import { cn } from "@/lib/utils";

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const typeColors: Record<TrackingEvent["type"], string> = {
  card_payment: "#22c55e",
  sim_location: "#0ea5e9",
  camera_sighting: "#f59e0b",
};

const typeLabels: Record<TrackingEvent["type"], string> = {
  card_payment: "💳 CARD",
  sim_location: "📡 SIM",
  camera_sighting: "📷 CAM",
};

interface TrackingMapProps {
  events: TrackingEvent[];
  className?: string;
}

export const TrackingMap = ({ events, className }: TrackingMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || events.length === 0) return;

    // Clean up previous map
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
    });
    mapInstanceRef.current = map;

    // Base layers
    const darkLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
    });

    const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://openstreetmap.org">OSM</a>',
    });

    const satelliteLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 19,
      attribution: '&copy; Esri',
    });

    const topoLayer = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      maxZoom: 17,
      attribution: '&copy; OpenTopoMap',
    });

    // Default to dark
    darkLayer.addTo(map);

    // Layer control
    const baseMaps: Record<string, L.TileLayer> = {
      "🌑 Dark": darkLayer,
      "🗺️ Street": streetLayer,
      "🛰️ Satellite": satelliteLayer,
      "🏔️ Terrain": topoLayer,
    };

    L.control.layers(baseMaps, {}, { position: "topright", collapsed: true }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    const markers: L.LatLng[] = [];

    // Draw path line
    const sortedEvents = [...events].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const pathCoords = sortedEvents.map((e) => [e.lat, e.lng] as [number, number]);
    if (pathCoords.length > 1) {
      L.polyline(pathCoords, {
        color: "#f59e0b",
        weight: 2,
        opacity: 0.6,
        dashArray: "8, 6",
      }).addTo(map);
    }

    sortedEvents.forEach((event, i) => {
      const isLatest = i === sortedEvents.length - 1;
      const color = typeColors[event.type];
      const radius = isLatest ? 10 : 6;

      const circle = L.circleMarker([event.lat, event.lng], {
        radius,
        fillColor: isLatest ? "#ef4444" : color,
        color: isLatest ? "#ef4444" : color,
        weight: isLatest ? 3 : 2,
        opacity: 1,
        fillOpacity: isLatest ? 0.8 : 0.5,
      }).addTo(map);

      // Pulsing ring for latest
      if (isLatest) {
        L.circleMarker([event.lat, event.lng], {
          radius: 18,
          fillColor: "transparent",
          color: "#ef4444",
          weight: 1,
          opacity: 0.4,
          className: "animate-ping",
        }).addTo(map);
      }

      const time = new Date(event.timestamp).toLocaleTimeString("en-US", { hour12: false });
      circle.bindPopup(
        `<div style="font-family:monospace;font-size:11px;min-width:180px">
          <div style="font-weight:bold;color:${color};margin-bottom:4px">${typeLabels[event.type]}${isLatest ? ' <span style="color:#ef4444">● LATEST</span>' : ""}</div>
          <div style="margin-bottom:2px">${event.details}</div>
          <div style="color:#888;font-size:10px">📍 ${event.location}</div>
          <div style="color:#888;font-size:10px">🕐 ${time} — ${event.lat.toFixed(4)}°, ${event.lng.toFixed(4)}°</div>
        </div>`,
        { className: "dark-popup" }
      );

      markers.push(L.latLng(event.lat, event.lng));
    });

    // Fit bounds
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [events]);

  return (
    <div className={cn("relative h-full w-full", className)}>
      <div ref={mapRef} className="h-full w-full rounded-lg" />
      {/* Map overlay header */}
      <div className="absolute top-2 left-2 z-[1000] flex items-center gap-1.5 rounded bg-background/90 border border-warning/30 px-2.5 py-1">
        <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
        <span className="font-mono text-[9px] font-bold text-warning uppercase">Live GPS Tracking</span>
      </div>
      {/* Legend */}
      <div className="absolute bottom-2 left-2 z-[1000] rounded bg-background/90 border border-border px-2.5 py-1.5 space-y-0.5">
        {(["card_payment", "sim_location", "camera_sighting"] as const).map((type) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: typeColors[type] }} />
            <span className="font-mono text-[8px] text-muted-foreground">{typeLabels[type]}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-destructive" />
          <span className="font-mono text-[8px] text-muted-foreground">● LATEST</span>
        </div>
      </div>
    </div>
  );
};
