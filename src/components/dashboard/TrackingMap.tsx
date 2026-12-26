import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { TrackingEvent } from "@/data/mockData";
import { cn } from "@/lib/utils";

const TYPE_META: Record<string, { color: string; label: string }> = {
  sighting: { color: "#10b981", label: "Sighting" },
  observation: { color: "#38bdf8", label: "Observation" },
  phone_lookup: { color: "#f59e0b", label: "Phone Lookup" },
  imei_lookup: { color: "#a78bfa", label: "IMEI Lookup" },
  bluetooth_scan: { color: "#38bdf8", label: "Bluetooth" },
  camera: { color: "#10b981", label: "Camera" },
  watchlist: { color: "#f87171", label: "Watchlist" },
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface TrackingMapProps {
  events: TrackingEvent[];
  className?: string;
}

export const TrackingMap = ({ events, className }: TrackingMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || events.length === 0) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
    });
    mapInstanceRef.current = map;

    const darkLayer = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19, attribution: '&copy; <a href="https://carto.com/">CARTO</a>' }
    );
    const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://openstreetmap.org">OSM</a>',
    });
    const satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 19, attribution: "&copy; Esri" }
    );

    darkLayer.addTo(map);
    L.control
      .layers(
        { Dark: darkLayer, Street: streetLayer, Satellite: satelliteLayer },
        {},
        { position: "topright", collapsed: true }
      )
      .addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    const sortedEvents = [...events].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const pathCoords = sortedEvents.map((e) => [e.lat, e.lng] as [number, number]);
    if (pathCoords.length > 1) {
      L.polyline(pathCoords, {
        color: "#10b981",
        weight: 2,
        opacity: 0.7,
        dashArray: "6, 6",
      }).addTo(map);
    }

    const markers: L.LatLng[] = [];

    sortedEvents.forEach((event, idx) => {
      const isLatest = idx === sortedEvents.length - 1;
      const meta = TYPE_META[event.type] ?? { color: "#10b981", label: event.type };
      const fill = event.isFlagged ? "#ef4444" : meta.color;

      const circle = L.circleMarker([event.lat, event.lng], {
        radius: isLatest ? 9 : 6,
        fillColor: fill,
        color: "#0f172a",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      }).addTo(map);

      const time = new Date(event.timestamp).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      circle.bindPopup(
        `<div style="font-size:12px;line-height:1.4;min-width:190px">
          <div style="font-weight:600;color:${fill};margin-bottom:2px">
            ${escapeHtml(meta.label)}${isLatest ? " · Latest" : ""}
          </div>
          <div style="margin-bottom:3px">${escapeHtml(event.details)}</div>
          <div style="color:#94a3b8;font-size:11px">${escapeHtml(event.location)}</div>
          <div style="color:#94a3b8;font-size:11px;font-family:monospace">${escapeHtml(time)} · ${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}</div>
        </div>`,
        { className: "dark-popup" }
      );

      markers.push(L.latLng(event.lat, event.lng));
    });

    if (markers.length === 1) {
      map.setView(markers[0], 13);
    } else if (markers.length > 1) {
      map.fitBounds(L.latLngBounds(markers), { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [events]);

  return (
    <div className={cn("relative h-full w-full", className)}>
      <div ref={mapRef} className="h-full w-full rounded-lg" />
    </div>
  );
};
