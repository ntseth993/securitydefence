import { useState } from "react";
import { apiRequest, logEvent, type EventRecord, type WatchlistPerson } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Trash2,
  Plus,
  RefreshCw,
  Search,
  FileText,
  Phone,
  Fingerprint,
  Bluetooth,
  Video,
  MapPin,
  Shield,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";

interface DetectionLogProps {
  events: EventRecord[];
  persons: WatchlistPerson[];
  loading: boolean;
  onRefresh: () => void;
}

const TYPE_META: Record<string, { label: string; icon: React.ElementType }> = {
  observation: { label: "Observation", icon: ClipboardList },
  sighting: { label: "Sighting", icon: MapPin },
  phone_lookup: { label: "Phone Lookup", icon: Phone },
  imei_lookup: { label: "IMEI Lookup", icon: Fingerprint },
  bluetooth_scan: { label: "Bluetooth Scan", icon: Bluetooth },
  camera: { label: "Camera", icon: Video },
  watchlist: { label: "Watchlist", icon: Shield },
};

export const DetectionLog = ({ events, persons, loading, onRefresh }: DetectionLogProps) => {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const [sourceName, setSourceName] = useState("");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [personId, setPersonId] = useState("");
  const [isFlagged, setIsFlagged] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = events.filter((ev) => {
    if (flaggedOnly && !ev.is_flagged) return false;
    if (typeFilter !== "all" && ev.detection_type !== typeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      ev.camera_name.toLowerCase().includes(q) ||
      ev.camera_location.toLowerCase().includes(q) ||
      (ev.label || "").toLowerCase().includes(q)
    );
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      toast.error("Enter event details");
      return;
    }
    setSaving(true);
    const saved = await logEvent({
      person_id: personId || null,
      camera_id: "manual",
      camera_name: sourceName.trim() || "Manual Log",
      camera_location: location.trim() || "Unspecified",
      detection_type: "observation",
      label: note.trim(),
      is_flagged: isFlagged,
      matched: Boolean(personId),
    });
    setSaving(false);
    if (saved) {
      toast.success("Event recorded");
      setSourceName("");
      setLocation("");
      setNote("");
      setPersonId("");
      setIsFlagged(false);
      setShowAdd(false);
      onRefresh();
    } else {
      toast.error("Failed to save event");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/detections/${id}`, { method: "DELETE" });
      toast.success("Event deleted");
      onRefresh();
    } catch {
      toast.error("Failed to delete event");
    }
  };

  const handleClearAll = async () => {
    try {
      await apiRequest("/detections", { method: "DELETE" });
      toast.success("Event log cleared");
      onRefresh();
    } catch {
      toast.error("Failed to clear log");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Event Log</h2>
          <p className="text-xs text-muted-foreground">
            Real activity recorded from camera observations, sightings, watchlist updates, and utility lookups.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Log event
          </button>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh event log"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>
          {events.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive whitespace-nowrap"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Source</label>
            <input
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="e.g. NYC-DOT-960 or Field note"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, street, or area"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Details</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe what was observed or checked"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Linked watchlist record (optional)
            </label>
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
          <div className="flex items-end justify-between gap-3">
            <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isFlagged}
                onChange={(e) => setIsFlagged(e.target.checked)}
                className="rounded border-border"
              />
              Mark as flagged alert
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search source, location, or details…"
            className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <select
          aria-label="Filter events by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
        >
          <option value="all">All types</option>
          {Object.entries(TYPE_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setFlaggedOnly((f) => !f)}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap",
            flaggedOnly
              ? "border-destructive/40 bg-destructive/15 text-destructive"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Flagged only
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {loading && events.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">Loading events…</div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileText className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">
              {events.length === 0 ? "No events recorded yet" : "No events match your filters"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {events.length === 0
                ? "Run a lookup, update the watchlist, add a camera, or click Log event to record an entry."
                : "Try adjusting your search or filter settings."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="px-4 py-2.5 font-medium">Details</th>
                  <th className="px-4 py-2.5 font-medium">Location</th>
                  <th className="px-4 py-2.5 font-medium">Time</th>
                  <th className="px-4 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((ev) => {
                  const meta = TYPE_META[ev.detection_type] ?? {
                    label: ev.detection_type,
                    icon: ClipboardList,
                  };
                  const Icon = meta.icon;
                  const person = ev.person_id
                    ? persons.find((p) => p.id === ev.person_id)
                    : undefined;

                  return (
                    <tr
                      key={ev.id}
                      className={cn(
                        "transition-colors hover:bg-muted/30",
                        ev.is_flagged && "bg-destructive/5"
                      )}
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Icon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              ev.is_flagged ? "text-destructive" : "text-muted-foreground"
                            )}
                          />
                          <span className={cn("font-medium", ev.is_flagged ? "text-destructive" : "text-foreground")}>
                            {meta.label}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-foreground whitespace-nowrap">
                        {ev.camera_name}
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <p className="truncate text-foreground">{ev.label || "—"}</p>
                        {person && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Linked: {person.full_name}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {ev.camera_location}
                      </td>
                      <td className="px-4 py-3 font-mono text-muted-foreground whitespace-nowrap tabular-nums">
                        {new Date(ev.created_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(ev.id)}
                          aria-label="Delete event"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
