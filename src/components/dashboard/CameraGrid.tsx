import { useState, useRef, useEffect, useCallback } from "react";
import type { Camera } from "@/data/mockData";
import { logEvent, type WatchlistPerson } from "@/lib/api";
import { Maximize2, X, ExternalLink, ClipboardPlus, Video } from "lucide-react";
import { ZoomableCamera, FeedSurface } from "./ZoomableCamera";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface DetectionFilters {
  showPersons: boolean;
  showVehicles: boolean;
  showPlates: boolean;
  flaggedOnly: boolean;
  overlayOn: boolean;
}

interface CameraGridProps {
  cameras: Camera[];
  persons: WatchlistPerson[];
  onEventLogged: () => void;
}

type FeedFilter = "all" | "video" | "snapshot" | "iframe" | "custom";

const isVideoFeed = (cam: Camera) =>
  cam.streamType === "mp4" || cam.streamType === "youtube" || cam.streamType === "hls";

export const CameraGrid = ({ cameras, persons, onEventLogged }: CameraGridProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<FeedFilter>("all");
  const [countryFilter, setCountryFilter] = useState("all");

  const countries = [...new Set(cameras.map((c) => c.country))];
  const videoCount = cameras.filter(isVideoFeed).length;
  const snapshotCount = cameras.filter((c) => c.streamType === "image").length;

  const filtered = cameras.filter((cam) => {
    const matchesCountry = countryFilter === "all" || cam.country === countryFilter;
    const matchesType =
      typeFilter === "all"
        ? true
        : typeFilter === "video"
          ? isVideoFeed(cam)
          : typeFilter === "snapshot"
            ? cam.streamType === "image"
            : typeFilter === "custom"
              ? Boolean(cam.isCustom)
              : cam.streamType === typeFilter;
    return matchesCountry && matchesType;
  });

  const expandedCamera = cameras.find((c) => c.id === expandedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${cameras.length})` },
              { id: "video", label: `Live Video (${videoCount})` },
              { id: "snapshot", label: `Snapshots (${snapshotCount})` },
              ...(cameras.some((c) => c.streamType === "iframe") ? [{ id: "iframe" as const, label: "Webcams" }] : []),
              ...(cameras.some((c) => c.isCustom) ? [{ id: "custom" as const, label: "Custom" }] : []),
            ] as { id: FeedFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={cn(
                "h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap",
                typeFilter === f.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter cameras by country"
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="h-8 rounded-md border border-border bg-muted px-2.5 text-xs text-foreground"
        >
          <option value="all">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c} ({cameras.filter((cam) => cam.country === c).length})
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
          <Video className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
          <p className="text-sm font-medium text-foreground">No feeds match these filters</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Reset the filters or add a custom stream from Tools → Add Camera.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((cam) => (
            <CameraCard key={cam.id} camera={cam} onExpand={() => setExpandedId(cam.id)} />
          ))}
        </div>
      )}

      {expandedCamera && (
        <ExpandedCameraModal
          camera={expandedCamera}
          persons={persons}
          onClose={() => setExpandedId(null)}
          onEventLogged={onEventLogged}
        />
      )}
    </div>
  );
};

const CameraCard = ({ camera, onExpand }: { camera: Camera; onExpand: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<"loading" | "live" | "error">("loading");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "150px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleStatus = useCallback((next: "loading" | "live" | "error") => {
    setStatus(next);
  }, []);

  return (
    <article
      ref={ref}
      className="flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-border/90"
    >
      <div className="relative aspect-video bg-black">
        {visible ? (
          <FeedSurface camera={camera} pointerEvents={false} onStatusChange={handleStatus} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted/30 text-xs text-muted-foreground">
            Loading preview…
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs">
            <h3 className="truncate font-semibold text-foreground">{camera.location}</h3>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            <span className="font-mono">{camera.name}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{camera.source || camera.streamType.toUpperCase()}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{camera.streamType === "image" ? "Snapshot" : "Video"}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{camera.country}</span>
            {status === "error" && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-destructive">Unreachable</span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {(camera.sourceUrl || camera.streamUrl) && (
            <a
              href={camera.sourceUrl || camera.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open external source"
              aria-label={`Open ${camera.name} source`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={onExpand}
            title="Expand camera and log observation"
            aria-label={`Expand ${camera.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
};

const ExpandedCameraModal = ({
  camera,
  persons,
  onClose,
  onEventLogged,
}: {
  camera: Camera;
  persons: WatchlistPerson[];
  onClose: () => void;
  onEventLogged: () => void;
}) => {
  const [note, setNote] = useState("");
  const [personId, setPersonId] = useState("");
  const [isFlagged, setIsFlagged] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      toast.error("Enter an observation note");
      return;
    }
    setSaving(true);
    const saved = await logEvent({
      person_id: personId || null,
      camera_id: camera.id,
      camera_name: camera.name,
      camera_location: camera.location,
      detection_type: "observation",
      label: note.trim(),
      is_flagged: isFlagged,
      matched: Boolean(personId),
    });
    setSaving(false);
    if (saved) {
      toast.success("Observation saved to Event Log");
      setNote("");
      setPersonId("");
      setIsFlagged(false);
      onEventLogged();
    } else {
      toast.error("Failed to save observation");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">{camera.location}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono">{camera.name}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              {camera.source || camera.streamType.toUpperCase()}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {camera.streamType === "image" ? "Snapshot" : "Video"}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {camera.country}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expanded view"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-video bg-black">
          <ZoomableCamera camera={camera} isExpanded />
        </div>

        <form onSubmit={handleLog} className="grid grid-cols-1 gap-3 border-t border-border bg-muted/30 p-4 md:grid-cols-[1fr_200px_auto_auto]">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Log a manual observation from this feed…"
            className="h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
          <select
            aria-label="Link watchlist record"
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
          >
            <option value="">No linked person</option>
            {persons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
          <label className="flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={isFlagged}
              onChange={(e) => setIsFlagged(e.target.checked)}
              className="rounded border-border"
            />
            Flag alert
          </label>
          <button
            type="submit"
            disabled={saving}
            className="flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            <ClipboardPlus className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Log observation"}
          </button>
        </form>
      </div>
    </div>
  );
};
