import { Camera, DetectedObject, cameraDetections, persons } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";
import {
  MapPin, Maximize2, Eye, EyeOff, User, Car, CreditCard,
  AlertTriangle, X, Layers, ChevronRight, Radio,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ZoomableCamera } from "./ZoomableCamera";
import { ObjectAnalysisPanel } from "./ObjectAnalysisPanel";
import { cn } from "@/lib/utils";

/* ── Detection filter state ──────────────────────────────── */
export interface DetectionFilters {
  showPersons:  boolean;
  showVehicles: boolean;
  showPlates:   boolean;
  flaggedOnly:  boolean;
  overlayOn:    boolean;
}

const DEFAULT_FILTERS: DetectionFilters = {
  showPersons:  true,
  showVehicles: true,
  showPlates:   true,
  flaggedOnly:  false,
  overlayOn:    true,
};

/* ── Helpers ─────────────────────────────────────────────── */
function applyFilters(dets: DetectedObject[], f: DetectionFilters): DetectedObject[] {
  if (!f.overlayOn) return [];
  return dets.filter(d => {
    if (f.flaggedOnly) {
      const p = persons.find(p => p.id === d.personId);
      return p?.isFlagged;
    }
    if (d.type === "person")  return f.showPersons;
    if (d.type === "vehicle") return f.showVehicles;
    if (d.type === "plate")   return f.showPlates;
    return true;
  });
}

/* ══════════════════════════════════════════════════════════ */
interface CameraGridProps { cameras: Camera[] }

export const CameraGrid = ({ cameras }: CameraGridProps) => {
  const [expandedCam,       setExpandedCam]       = useState<string | null>(null);
  const [selectedObject,    setSelectedObject]    = useState<DetectedObject | null>(null);
  const [selectedCamLoc,    setSelectedCamLoc]    = useState("");
  const [regionFilter,      setRegionFilter]      = useState("all");

  const regions  = [...new Set(cameras.map(c => c.country))];
  const filtered = regionFilter === "all" ? cameras : cameras.filter(c => c.country === regionFilter);

  const handleDetectionSelect = (det: DetectedObject, cam: Camera) => {
    setSelectedObject(det);
    setSelectedCamLoc(cam.location);
  };

  const expandedCamera = cameras.find(c => c.id === expandedCam);

  return (
    <>
      {/* ── Region filter bar ────────────────────────────── */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1.5 mr-1">
          <Layers className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Region</span>
        </div>
        {[{ label: `All (${cameras.length})`, value: "all" },
          ...regions.map(r => ({ label: `${r} (${cameras.filter(c => c.country === r).length})`, value: r }))
        ].map(({ label, value }) => (
          <button
            key={value}
            onClick={() => setRegionFilter(value)}
            className={cn(
              "rounded-lg border px-2.5 py-1 font-mono text-[9px] transition-all",
              regionFilter === value
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border/60 bg-card text-muted-foreground hover:border-primary/20 hover:bg-muted"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Camera grid ─────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(cam => (
          <CameraCard
            key={cam.id}
            camera={cam}
            onDetectionSelect={d => handleDetectionSelect(d, cam)}
            onExpand={() => setExpandedCam(cam.id)}
          />
        ))}
      </div>

      {/* ── Expanded camera modal ─────────────────────── */}
      {expandedCamera && (
        <ExpandedModal
          camera={expandedCamera}
          onClose={() => setExpandedCam(null)}
          onDetectionSelect={d => handleDetectionSelect(d, expandedCamera)}
        />
      )}

      {/* ── AI analysis panel ────────────────────────── */}
      <ObjectAnalysisPanel
        object={selectedObject}
        cameraLocation={selectedCamLoc}
        onSelectMatch={(object, location) => {
          setSelectedObject(object);
          setSelectedCamLoc(location);
        }}
        onClose={() => setSelectedObject(null)}
      />
    </>
  );
};

/* ══ CameraCard ══════════════════════════════════════════════ */
const CameraCard = ({
  camera,
  onDetectionSelect,
  onExpand,
}: {
  camera: Camera;
  onDetectionSelect: (d: DetectedObject) => void;
  onExpand: () => void;
}) => {
  const [filters, setFilters] = useState<DetectionFilters>(DEFAULT_FILTERS);
  const allDets   = cameraDetections[camera.id] ?? [];
  const visible   = applyFilters(allDets, filters);
  const flagCount = allDets.filter(d => persons.find(p => p.id === d.personId)?.isFlagged).length;

  const toggle = (key: keyof DetectionFilters) =>
    setFilters(f => ({ ...f, [key]: !f[key] }));

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card transition-all duration-200 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">

      {/* ── Feed area ───────────────────────────────── */}
      <div className="relative aspect-video bg-black overflow-hidden">
        <LazyCamera camera={camera} onDetectionSelect={onDetectionSelect} filters={filters} />

        {/* HUD corners */}
        <div className="pointer-events-none absolute inset-0 z-10">
          <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-primary/40 rounded-tl-sm" />
          <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-primary/40 rounded-tr-sm" />
          <span className="absolute left-0 bottom-0 h-5 w-5 border-l-2 border-b-2 border-primary/40 rounded-bl-sm" />
          <span className="absolute right-0 bottom-0 h-5 w-5 border-r-2 border-b-2 border-primary/40 rounded-br-sm" />
        </div>

        {/* Top gradient bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/75 to-transparent z-10" />
        {/* Bottom gradient bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/75 to-transparent z-10" />

        {/* Top: status + name + expand */}
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-2.5 pt-2">
          <div className="flex items-center gap-1.5">
            <span className={cn(
              "h-1.5 w-1.5 rounded-full flex-shrink-0",
              camera.status === "online"     ? "bg-primary animate-pulse" :
              camera.status === "processing" ? "bg-warning animate-pulse" :
                                              "bg-destructive"
            )} />
            <span className="font-mono text-[8px] uppercase tracking-widest text-white/70">
              {camera.status === "online" ? "Live" : camera.status}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {flagCount > 0 && (
              <span className="flex items-center gap-0.5 rounded-full bg-destructive/80 px-1.5 py-0.5 font-mono text-[8px] text-white font-bold">
                <AlertTriangle className="h-2.5 w-2.5" />
                {flagCount}
              </span>
            )}
            {visible.length > 0 && (
              <span className="rounded-full bg-primary/20 border border-primary/30 px-1.5 py-0.5 font-mono text-[8px] text-primary">
                {visible.length} det.
              </span>
            )}
            <span className="rounded-md bg-black/50 px-2 py-0.5 font-mono text-[8px] text-white/80 backdrop-blur-sm">
              {camera.name}
            </span>
            <button
              onClick={onExpand}
              className="pointer-events-auto rounded-md bg-black/50 p-1 text-white/60 backdrop-blur-sm transition-colors hover:bg-primary/30 hover:text-primary"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Bottom: location + IP */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-2.5 pb-2">
          <div className="flex items-center gap-1 min-w-0">
            <MapPin className="h-2.5 w-2.5 text-white/50 flex-shrink-0" />
            <span className="truncate font-mono text-[8px] text-white/60">{camera.location}</span>
          </div>
          <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[8px] text-white/40 backdrop-blur-sm flex-shrink-0">
            {camera.country}
          </span>
        </div>
      </div>

      {/* ── Detection filter controls ────────────────── */}
      <div className="flex items-center gap-1 px-3 py-2 border-t border-border/40 bg-background/40">
        <span className="font-mono text-[7px] uppercase tracking-widest text-muted-foreground/50 mr-0.5 flex-shrink-0">
          Show:
        </span>

        <FilterBtn
          active={filters.showPersons && filters.overlayOn}
          onClick={() => toggle("showPersons")}
          icon={<User className="h-2.5 w-2.5" />}
          label="People"
          activeClass="bg-primary/12 text-primary border-primary/30"
        />
        <FilterBtn
          active={filters.showVehicles && filters.overlayOn}
          onClick={() => toggle("showVehicles")}
          icon={<Car className="h-2.5 w-2.5" />}
          label="Vehicles"
          activeClass="bg-info/12 text-info border-info/30"
        />
        <FilterBtn
          active={filters.showPlates && filters.overlayOn}
          onClick={() => toggle("showPlates")}
          icon={<CreditCard className="h-2.5 w-2.5" />}
          label="Plates"
          activeClass="bg-warning/12 text-warning border-warning/30"
        />
        <FilterBtn
          active={filters.flaggedOnly}
          onClick={() => toggle("flaggedOnly")}
          icon={<AlertTriangle className="h-2.5 w-2.5" />}
          label="Alerts"
          activeClass="bg-destructive/12 text-destructive border-destructive/30"
        />

        <div className="flex-1" />

        {/* Master overlay toggle */}
        <button
          onClick={() => toggle("overlayOn")}
          title={filters.overlayOn ? "Hide all overlays" : "Show overlays"}
          className={cn(
            "rounded-md border p-1 transition-all",
            filters.overlayOn
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border/40 bg-muted/40 text-muted-foreground/40"
          )}
        >
          {filters.overlayOn ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
};

/* ── Small filter button ──────────────────────────────────── */
const FilterBtn = ({
  active, onClick, icon, label, activeClass,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  activeClass: string;
}) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[8px] transition-all",
      active
        ? activeClass
        : "border-transparent bg-muted/50 text-muted-foreground/50 hover:border-border hover:text-muted-foreground"
    )}
  >
    {icon}
    <span className="hidden sm:block">{label}</span>
  </button>
);

/* ══ Expanded modal ══════════════════════════════════════════ */
const ExpandedModal = ({
  camera,
  onClose,
  onDetectionSelect,
}: {
  camera: Camera;
  onClose: () => void;
  onDetectionSelect: (d: DetectedObject) => void;
}) => {
  const [filters,      setFilters]      = useState<DetectionFilters>(DEFAULT_FILTERS);
  const [sidebarOpen,  setSidebarOpen]  = useState(true);
  const allDets  = cameraDetections[camera.id] ?? [];
  const visible  = applyFilters(allDets, filters);
  const toggle   = (key: keyof DetectionFilters) => setFilters(f => ({ ...f, [key]: !f[key] }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/92 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-7xl mx-4 overflow-hidden rounded-2xl border border-primary/25 shadow-2xl shadow-primary/10"
        onClick={e => e.stopPropagation()}
        style={{ maxHeight: "90vh" }}
      >

        {/* ── Main feed ─────────────────────────────── */}
        <div className="flex flex-1 flex-col bg-black min-w-0">
          {/* Feed header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-black/80">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-primary animate-pulse" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">Live Feed</span>
              </div>
              <span className="font-bold text-sm text-white">{camera.name}</span>
              <div className="flex items-center gap-1 text-muted-foreground text-xs">
                <MapPin className="h-3 w-3" />
                {camera.location}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={camera.status} />
              <span className="font-mono text-[9px] text-muted-foreground">IP: {camera.ip}</span>
              <button
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive transition-all"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Feed */}
          <div className="relative flex-1 min-h-0 aspect-video">
            <ZoomableCamera
              camera={camera}
              onDetectionSelect={onDetectionSelect}
              isExpanded
              filters={filters}
            />
          </div>

          {/* Filter controls (expanded) */}
          <div className="flex items-center gap-2 px-4 py-2.5 border-t border-white/10 bg-black/80 flex-wrap">
            <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground mr-1">
              Detection filters:
            </span>
            {[
              { key: "showPersons" as const,  icon: <User className="h-3 w-3" />,          label: "People",   cls: "border-primary/40 bg-primary/15 text-primary"   },
              { key: "showVehicles" as const, icon: <Car className="h-3 w-3" />,            label: "Vehicles", cls: "border-info/40 bg-info/15 text-info"             },
              { key: "showPlates" as const,   icon: <CreditCard className="h-3 w-3" />,     label: "Plates",   cls: "border-warning/40 bg-warning/15 text-warning"    },
              { key: "flaggedOnly" as const,  icon: <AlertTriangle className="h-3 w-3" />,  label: "Alerts Only", cls: "border-destructive/40 bg-destructive/15 text-destructive" },
            ].map(({ key, icon, label, cls }) => (
              <button
                key={key}
                onClick={() => toggle(key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[10px] transition-all",
                  filters[key] && filters.overlayOn ? cls : "border-border/40 bg-muted/30 text-muted-foreground hover:border-border"
                )}
              >
                {icon} {label}
              </button>
            ))}
            <div className="flex-1" />
            <button
              onClick={() => toggle("overlayOn")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-[10px] transition-all",
                filters.overlayOn
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/40 bg-muted/30 text-muted-foreground"
              )}
            >
              {filters.overlayOn ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              {filters.overlayOn ? "Overlays On" : "Overlays Off"}
            </button>
            <button
              onClick={() => setSidebarOpen(o => !o)}
              className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-muted/30 px-3 py-1 font-mono text-[10px] text-muted-foreground hover:border-primary/30 hover:text-primary transition-all"
            >
              <ChevronRight className={cn("h-3 w-3 transition-transform", sidebarOpen && "rotate-180")} />
              Detections
            </button>
          </div>
        </div>

        {/* ── Sidebar: detection list ─────────────── */}
        {sidebarOpen && (
          <div className="w-64 flex-shrink-0 flex flex-col border-l border-border/40 bg-card overflow-y-auto">
            <div className="px-4 py-3 border-b border-border/40">
              <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                Detected Objects
              </p>
              <p className="text-sm font-bold text-foreground mt-0.5">
                {visible.length} visible · {allDets.length} total
              </p>
            </div>

            {allDets.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
                <Eye className="h-8 w-8 text-muted-foreground/30" />
                <p className="font-mono text-[10px] text-muted-foreground">No detections on this feed</p>
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {allDets.map(det => {
                  const person   = persons.find(p => p.id === det.personId);
                  const flagged  = person?.isFlagged ?? false;
                  const isShown  = visible.includes(det);
                  const Icon     = det.type === "person" ? User : det.type === "vehicle" ? Car : CreditCard;
                  const color    = flagged ? "text-destructive" : det.type === "person" ? "text-primary" : det.type === "vehicle" ? "text-info" : "text-warning";

                  return (
                    <button
                      key={det.id}
                      onClick={() => onDetectionSelect(det)}
                      className={cn(
                        "w-full flex items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/50",
                        !isShown && "opacity-40"
                      )}
                    >
                      <div className={cn("flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg mt-0.5", flagged ? "bg-destructive/15" : "bg-muted")}>
                        <Icon className={cn("h-3.5 w-3.5", color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className={cn("text-xs font-semibold truncate", color)}>
                            {person?.fullName || det.plateNumber || det.label || det.vehicleType || "Unknown"}
                          </span>
                          {flagged && (
                            <span className="rounded-full bg-destructive/20 px-1 py-px font-mono text-[7px] text-destructive">
                              FLAGGED
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[9px] text-muted-foreground capitalize mt-0.5">
                          {det.type} · {det.confidence.toFixed(1)}% conf.
                        </p>
                        <p className="font-mono text-[8px] text-muted-foreground/50 mt-0.5">
                          Click to analyze →
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ══ Staggered load queue (unchanged) ═══════════════════════ */
const loadQueue: Array<() => void> = [];
let activeLoads = 0;
const MAX_CONCURRENT_LOADS = 3;
const STAGGER_MS = 350;

const requestLoadSlot = (cb: () => void): (() => void) => {
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    activeLoads++;
    cb();
    setTimeout(() => {
      activeLoads--;
      const next = loadQueue.shift();
      if (next) next();
    }, STAGGER_MS);
  };
  if (activeLoads < MAX_CONCURRENT_LOADS) run();
  else loadQueue.push(run);
  return () => { cancelled = true; };
};

const LazyCamera = ({
  camera,
  onDetectionSelect,
  filters,
}: {
  camera: Camera;
  onDetectionSelect: (d: DetectedObject) => void;
  filters: DetectionFilters;
}) => {
  const ref     = useRef<HTMLDivElement>(null);
  const [inView,  setInView]  = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } },
      { rootMargin: "0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || visible) return;
    const cancel = requestLoadSlot(() => setVisible(true));
    return cancel;
  }, [inView, visible]);

  return (
    <div ref={ref} className="h-full w-full">
      {visible ? (
        <ZoomableCamera camera={camera} onDetectionSelect={onDetectionSelect} filters={filters} />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-black font-mono text-[10px] text-muted-foreground/50">
          {inView ? "Connecting feed…" : "Loading…"}
        </div>
      )}
    </div>
  );
};
