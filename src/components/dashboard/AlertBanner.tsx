import { X, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { EventRecord, WatchlistPerson } from "@/lib/api";

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  kind: "Watchlist" | "Event";
}

interface AlertBannerProps {
  flaggedPersons: WatchlistPerson[];
  flaggedEvents: EventRecord[];
}

export const AlertBanner = ({ flaggedPersons, flaggedEvents }: AlertBannerProps) => {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState(true);

  const items: AlertItem[] = [
    ...flaggedPersons.map((p) => ({
      id: `person-${p.id}`,
      title: p.full_name,
      detail: [p.national_id, p.nationality, p.criminal_record].filter(Boolean).join(" · ") || "Marked flagged on watchlist",
      kind: "Watchlist" as const,
    })),
    ...flaggedEvents.map((e) => ({
      id: `event-${e.id}`,
      title: e.label || e.camera_name,
      detail: `${e.camera_location} · ${new Date(e.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`,
      kind: "Event" as const,
    })),
  ].filter((item) => !dismissed.has(item.id));

  if (items.length === 0) return null;

  const dismissAll = () => setDismissed(new Set(items.map((a) => a.id)));

  return (
    <div className="overflow-hidden rounded-lg border border-destructive/30 bg-destructive/10">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2.5 text-left"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
          <span className="text-xs font-semibold text-destructive">
            Flagged items
          </span>
          <span className="font-mono text-xs text-destructive/80 tabular-nums">
            ({items.length})
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-destructive/70" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-destructive/70" />
          )}
        </button>

        <button
          type="button"
          onClick={dismissAll}
          className="text-xs font-medium text-destructive/80 transition-colors hover:text-destructive whitespace-nowrap"
        >
          Dismiss all
        </button>
      </div>

      {expanded && (
        <div className="divide-y divide-destructive/15 border-t border-destructive/20">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="truncate font-semibold text-foreground">{item.title}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="shrink-0 font-medium text-destructive">{item.kind}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <button
                type="button"
                aria-label={`Dismiss ${item.title}`}
                onClick={() => setDismissed((prev) => new Set(prev).add(item.id))}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
