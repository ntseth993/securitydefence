import { useState } from "react";
import { MapPin, Crosshair, Plus, Navigation, Clock, Trash2 } from "lucide-react";
import { apiRequest, logEvent, type EventRecord, type WatchlistPerson } from "@/lib/api";
import type { TrackingEvent } from "@/data/mockData";
import { TrackingMap } from "./TrackingMap";
import { useGeolocation } from "@/hooks/useGeolocation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface TrackingPanelProps {
  persons: WatchlistPerson[];
  events: EventRecord[];
  loading: boolean;
  onEventLogged: () => void;
}

export const TrackingPanel = ({
  persons,
  events,
  loading,
  onEventLogged,
}: TrackingPanelProps) => {
  const { location: gpsLocation, status: gpsStatus, request: requestGeo } = useGeolocation();
  const [selectedPersonId, setSelectedPersonId] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);

  const [personId, setPersonId] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [details, setDetails] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [isFlagged, setIsFlagged] = useState(false);
  const [saving, setSaving] = useState(false);

  const geoEvents: EventRecord[] = events.filter(
    (e) => e.lat !== null && e.lng !== null && Number.isFinite(e.lat) && Number.isFinite(e.lng)
  );

  const visibleGeoEvents =
    selectedPersonId === "all"
      ? geoEvents
      : geoEvents.filter((e) => e.person_id === selectedPersonId);

  const mapEvents: TrackingEvent[] = visibleGeoEvents.map((e) => ({
    id: e.id,
    personId: e.person_id,
    type: (e.detection_type as TrackingEvent["type"]) || "sighting",
    timestamp: e.created_at,
    location: e.camera_location,
    lat: e.lat!,
    lng: e.lng!,
    details: e.label || e.camera_name,
    isFlagged: e.is_flagged,
  }));

  const handleUseGPS = () => {
    if (gpsLocation) {
      setLat(gpsLocation.lat.toFixed(6));
      setLng(gpsLocation.lng.toFixed(6));
      if (!locationLabel.trim()) {
        setLocationLabel(gpsLocation.source === "ip" ? "Approximate IP location" : "Current GPS position");
      }
      toast.success("Coordinates filled from browser location");
    } else {
      requestGeo();
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      toast.error("Enter a valid latitude (-90 to 90)");
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      toast.error("Enter a valid longitude (-180 to 180)");
      return;
    }
    if (!details.trim()) {
      toast.error("Enter sighting notes");
      return;
    }

    setSaving(true);
    const saved = await logEvent({
      person_id: personId || null,
      camera_id: "gps-sighting",
      camera_name: "Field Sighting",
      camera_location: locationLabel.trim() || `${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)}`,
      detection_type: "sighting",
      label: details.trim(),
      lat: parsedLat,
      lng: parsedLng,
      is_flagged: isFlagged,
      matched: Boolean(personId),
    });
    setSaving(false);

    if (saved) {
      toast.success("Sighting pinned on map");
      setPersonId("");
      setLocationLabel("");
      setDetails("");
      setLat("");
      setLng("");
      setIsFlagged(false);
      setShowForm(false);
      onEventLogged();
    } else {
      toast.error("Failed to save sighting");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/detections/${id}`, { method: "DELETE" });
      toast.success("Sighting removed");
      onEventLogged();
    } catch {
      toast.error("Failed to remove sighting");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Location Tracking</h2>
          <p className="text-xs text-muted-foreground">
            Plot real sightings with coordinates and link them to watchlist records. No simulated card or cell tower feeds are fabricated.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Log sighting
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2 lg:grid-cols-4"
        >
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Sighting details *</label>
            <input
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Verified sighting at station entrance"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Location label</label>
            <input
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Place name"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Linked person</label>
            <select
              value={personId}
              onChange={(e) => setPersonId(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="">None</option>
              {persons.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Latitude *</label>
            <input
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="e.g. 40.7580"
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Longitude *</label>
            <input
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="e.g. -73.9855"
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleUseGPS}
              disabled={gpsStatus === "requesting"}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80"
            >
              <Navigation className="h-3.5 w-3.5" />
              {gpsStatus === "requesting" ? "Locating…" : "Use my GPS"}
            </button>
          </div>
          <div className="flex items-end justify-between gap-2">
            <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isFlagged}
                onChange={(e) => setIsFlagged(e.target.checked)}
                className="rounded border-border"
              />
              Flagged
            </label>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Pin sighting"}
            </button>
          </div>
        </form>
      )}

      {persons.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedPersonId("all")}
            className={cn(
              "h-8 rounded-md px-3 text-xs font-medium transition-colors",
              selectedPersonId === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            All sightings ({geoEvents.length})
          </button>
          {persons.map((p) => {
            const count = geoEvents.filter((e) => e.person_id === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPersonId(p.id)}
                className={cn(
                  "h-8 rounded-md px-3 text-xs font-medium transition-colors",
                  selectedPersonId === p.id
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {p.full_name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {loading && events.length === 0 ? (
        <div className="rounded-lg border border-border bg-card py-12 text-center text-xs text-muted-foreground">
          Loading location records…
        </div>
      ) : mapEvents.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-14 text-center">
          <Crosshair className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">No geolocated sightings yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Click Log sighting to record real coordinates (or use your browser GPS) and plot them on the map.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-[460px] overflow-hidden rounded-lg border border-border bg-card">
            <TrackingMap events={mapEvents} />
          </div>

          <div className="flex max-h-[460px] flex-col overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border px-4 py-2.5 text-xs font-semibold text-foreground">
              Timeline ({visibleGeoEvents.length})
            </div>
            <div className="divide-y divide-border overflow-y-auto">
              {visibleGeoEvents.map((ev) => {
                const person = ev.person_id
                  ? persons.find((p) => p.id === ev.person_id)
                  : undefined;
                return (
                  <div
                    key={ev.id}
                    className={cn(
                      "flex items-start justify-between gap-2 px-4 py-3",
                      ev.is_flagged && "bg-destructive/5"
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-medium text-foreground">{ev.label || ev.camera_name}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{ev.camera_location}</span>
                      </p>
                      <p className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                        <Clock className="h-3 w-3 shrink-0" />
                        {new Date(ev.created_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        <span>·</span>
                        <span>
                          {ev.lat?.toFixed(4)}, {ev.lng?.toFixed(4)}
                        </span>
                      </p>
                      {person && (
                        <p className="text-[11px] text-primary">Linked: {person.full_name}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(ev.id)}
                      aria-label="Delete sighting"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
