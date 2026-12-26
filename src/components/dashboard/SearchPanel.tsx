import { useState } from "react";
import { Search, User, Video, FileText, AlertTriangle, ArrowRight } from "lucide-react";
import type { Camera } from "@/data/mockData";
import type { EventRecord, WatchlistPerson } from "@/lib/api";
import { cn } from "@/lib/utils";

interface SearchPanelProps {
  persons: WatchlistPerson[];
  cameras: Camera[];
  events: EventRecord[];
  onJumpToTab?: (tab: string) => void;
}

export const SearchPanel = ({ persons, cameras, events, onJumpToTab }: SearchPanelProps) => {
  const [query, setQuery] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const q = query.trim().toLowerCase();

  const matchedPersons = persons.filter((p) => {
    if (flaggedOnly && !p.is_flagged) return false;
    if (!q) return true;
    return (
      p.full_name.toLowerCase().includes(q) ||
      (p.national_id || "").toLowerCase().includes(q) ||
      (p.nationality || "").toLowerCase().includes(q) ||
      (p.notes || "").toLowerCase().includes(q)
    );
  });

  const matchedCameras = flaggedOnly
    ? []
    : cameras.filter((c) => {
        if (!q) return false;
        return (
          c.name.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q) ||
          (c.source || "").toLowerCase().includes(q)
        );
      });

  const matchedEvents = events.filter((e) => {
    if (flaggedOnly && !e.is_flagged) return false;
    if (!q) return flaggedOnly;
    return (
      e.camera_name.toLowerCase().includes(q) ||
      e.camera_location.toLowerCase().includes(q) ||
      (e.label || "").toLowerCase().includes(q) ||
      e.detection_type.toLowerCase().includes(q)
    );
  });

  const totalMatches = matchedPersons.length + matchedCameras.length + matchedEvents.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search watchlist records, cameras, and logged events…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <button
          type="button"
          onClick={() => setFlaggedOnly((f) => !f)}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-xs font-medium transition-colors whitespace-nowrap",
            flaggedOnly
              ? "border-destructive/40 bg-destructive/15 text-destructive"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Flagged only
        </button>
      </div>

      {totalMatches === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
          <Search className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">
            {q || flaggedOnly ? "No matching records found" : "Start typing to search everything"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Searches live watchlist records, configured camera feeds, and logged events.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {matchedPersons.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  Watchlist ({matchedPersons.length})
                </h3>
                {onJumpToTab && (
                  <button
                    type="button"
                    onClick={() => onJumpToTab("watchlist")}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open Watchlist <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {matchedPersons.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {p.full_name}
                        {p.is_flagged && (
                          <span className="ml-2 text-xs font-semibold text-destructive">· Flagged</span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {[p.national_id, p.nationality, p.address].filter(Boolean).join(" · ") || "No additional details"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {matchedCameras.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Video className="h-3.5 w-3.5" />
                  Cameras ({matchedCameras.length})
                </h3>
                {onJumpToTab && (
                  <button
                    type="button"
                    onClick={() => onJumpToTab("cameras")}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open Cameras <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {matchedCameras.map((c) => (
                  <div key={c.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-foreground">{c.location}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{c.name}</span> · {c.country} · {c.source || c.streamType.toUpperCase()}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {matchedEvents.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  Logged Events ({matchedEvents.length})
                </h3>
                {onJumpToTab && (
                  <button
                    type="button"
                    onClick={() => onJumpToTab("logs")}
                    className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open Event Log <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {matchedEvents.map((e) => (
                  <div key={e.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-foreground">
                      {e.label || e.camera_name}
                      {e.is_flagged && (
                        <span className="ml-2 text-xs font-semibold text-destructive">· Flagged</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {e.camera_name} · {e.camera_location} ·{" "}
                      {new Date(e.created_at).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
