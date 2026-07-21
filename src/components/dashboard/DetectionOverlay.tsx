import { DetectedObject, persons } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { User, Car, CreditCard, Scan, Crosshair, Flag } from "lucide-react";
import { DetectionFilters } from "./CameraGrid";

interface DetectionOverlayProps {
  detections: DetectedObject[];
  onSelect:   (detection: DetectedObject) => void;
  filters?:   DetectionFilters;
}

export const DetectionOverlay = ({ detections, onSelect, filters }: DetectionOverlayProps) => {
  /* Apply filters if provided */
  const visible = filters
    ? detections.filter(d => {
        if (!filters.overlayOn) return false;
        if (filters.flaggedOnly) {
          const p = persons.find(p => p.id === d.personId);
          return p?.isFlagged;
        }
        if (d.type === "person")  return filters.showPersons;
        if (d.type === "vehicle") return filters.showVehicles;
        if (d.type === "plate")   return filters.showPlates;
        return true;
      })
    : detections;

  return (
    <>
      {visible.map(det => {
        const person   = det.personId ? persons.find(p => p.id === det.personId) : null;
        const flagged  = person?.isFlagged ?? false;
        const Icon     = det.type === "person" ? User : det.type === "vehicle" ? Car : CreditCard;

        const borderColor = flagged
          ? "border-destructive"
          : det.type === "person"
            ? "border-primary/80"
            : det.type === "vehicle"
              ? "border-info/80"
              : "border-warning/80";

        const labelBg = flagged
          ? "bg-destructive text-white"
          : det.type === "person"
            ? "bg-primary text-primary-foreground"
            : det.type === "vehicle"
              ? "bg-info text-info-foreground"
              : "bg-warning text-warning-foreground";

        const cornerBorder = flagged
          ? "border-destructive"
          : det.type === "person"
            ? "border-primary"
            : det.type === "vehicle"
              ? "border-info"
              : "border-warning";

        return (
          <button
            key={det.id}
            onClick={e => { e.stopPropagation(); onSelect(det); }}
            className={cn(
              "absolute border-2 rounded-sm cursor-pointer transition-all group/det hover:z-30",
              borderColor,
              flagged && "animate-pulse-alert"
            )}
            style={{
              left:   `${det.bbox.x}%`,
              top:    `${det.bbox.y}%`,
              width:  `${det.bbox.w}%`,
              height: `${det.bbox.h}%`,
            }}
          >
            {/* Corner brackets */}
            <span className={cn("absolute -left-0.5 -top-0.5 h-2.5 w-2.5 border-l-2 border-t-2 rounded-tl-sm", cornerBorder)} />
            <span className={cn("absolute -right-0.5 -top-0.5 h-2.5 w-2.5 border-r-2 border-t-2 rounded-tr-sm", cornerBorder)} />
            <span className={cn("absolute -left-0.5 -bottom-0.5 h-2.5 w-2.5 border-l-2 border-b-2 rounded-bl-sm", cornerBorder)} />
            <span className={cn("absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 border-r-2 border-b-2 rounded-br-sm", cornerBorder)} />

            {/* ── Hover popup ─────────────────────────── */}
            <div className="absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 z-40 opacity-0 group-hover/det:opacity-100 pointer-events-none group-hover/det:pointer-events-auto transition-all duration-150 scale-95 group-hover/det:scale-100">
              <div className="rounded-xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden min-w-[160px]">

                {/* Header */}
                <div className={cn("flex items-center gap-2 px-3 py-2", labelBg)}>
                  <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider truncate">
                    {person?.fullName || det.plateNumber || det.label || det.vehicleType || "Unknown"}
                  </span>
                  {flagged && <Flag className="h-3 w-3 ml-auto flex-shrink-0" />}
                </div>

                {/* Meta */}
                <div className="px-3 py-2 space-y-1 border-b border-border/40">
                  <div className="flex justify-between gap-3">
                    <span className="font-mono text-[8px] text-muted-foreground uppercase">Type</span>
                    <span className="font-mono text-[8px] text-foreground capitalize">{det.type}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="font-mono text-[8px] text-muted-foreground uppercase">Conf.</span>
                    <span className="font-mono text-[8px] text-foreground">{det.confidence.toFixed(1)}%</span>
                  </div>
                  {person?.nationality && (
                    <div className="flex justify-between gap-3">
                      <span className="font-mono text-[8px] text-muted-foreground uppercase">Nation</span>
                      <span className="font-mono text-[8px] text-foreground">{person.nationality}</span>
                    </div>
                  )}
                  {flagged && person?.criminalRecord && (
                    <div className="mt-1 rounded-md bg-destructive/10 border border-destructive/20 px-2 py-1">
                      <p className="font-mono text-[8px] text-destructive font-bold uppercase tracking-wider">⚠ FLAGGED</p>
                      <p className="font-mono text-[7px] text-destructive/70 mt-0.5 line-clamp-2">{person.criminalRecord}</p>
                    </div>
                  )}
                </div>

                {/* Quick actions */}
                <div className="flex divide-x divide-border/40">
                  <button
                    className="flex flex-1 items-center justify-center gap-1 px-2 py-2 font-mono text-[8px] text-primary hover:bg-primary/10 transition-colors"
                    onClick={e => { e.stopPropagation(); onSelect(det); }}
                  >
                    <Scan className="h-3 w-3" />
                    Analyze
                  </button>
                  <button
                    className="flex flex-1 items-center justify-center gap-1 px-2 py-2 font-mono text-[8px] text-info hover:bg-info/10 transition-colors"
                    onClick={e => e.stopPropagation()}
                  >
                    <Crosshair className="h-3 w-3" />
                    Track
                  </button>
                </div>
              </div>
              {/* Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 overflow-hidden">
                <div className="w-2 h-2 bg-card/95 border-r border-b border-border/80 rotate-45 -translate-y-1" />
              </div>
            </div>

            {/* Confidence badge (always visible at box bottom) */}
            <div className={cn(
              "absolute -bottom-5 left-0 rounded-sm px-1.5 py-0.5 font-mono text-[7px] font-bold whitespace-nowrap",
              labelBg
            )}>
              <Icon className="inline h-2 w-2 mr-0.5" />
              {det.confidence.toFixed(0)}%
            </div>
          </button>
        );
      })}
    </>
  );
};
