import { DetectedObject, persons } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { User, Car, CreditCard } from "lucide-react";

interface DetectionOverlayProps {
  detections: DetectedObject[];
  onSelect: (detection: DetectedObject) => void;
}

export const DetectionOverlay = ({ detections, onSelect }: DetectionOverlayProps) => {
  return (
    <>
      {detections.map((det) => {
        const person = det.personId ? persons.find(p => p.id === det.personId) : null;
        const isFlagged = person?.isFlagged ?? false;
        const Icon = det.type === 'person' ? User : det.type === 'vehicle' ? Car : CreditCard;

        return (
          <button
            key={det.id}
            onClick={(e) => { e.stopPropagation(); onSelect(det); }}
            className={cn(
              "absolute border-2 rounded-sm cursor-pointer transition-all group/det hover:z-20",
              isFlagged
                ? "border-alert animate-pulse-alert"
                : det.type === 'person'
                  ? "border-primary/70 hover:border-primary"
                  : det.type === 'vehicle'
                    ? "border-info/70 hover:border-info"
                    : "border-warning/70 hover:border-warning"
            )}
            style={{
              left: `${det.bbox.x}%`,
              top: `${det.bbox.y}%`,
              width: `${det.bbox.w}%`,
              height: `${det.bbox.h}%`,
            }}
          >
            {/* Corner markers */}
            <span className={cn("absolute -left-0.5 -top-0.5 h-2 w-2 border-l-2 border-t-2 rounded-tl-sm", isFlagged ? "border-alert" : det.type === 'person' ? "border-primary" : det.type === 'vehicle' ? "border-info" : "border-warning")} />
            <span className={cn("absolute -right-0.5 -top-0.5 h-2 w-2 border-r-2 border-t-2 rounded-tr-sm", isFlagged ? "border-alert" : det.type === 'person' ? "border-primary" : det.type === 'vehicle' ? "border-info" : "border-warning")} />
            <span className={cn("absolute -bottom-0.5 -left-0.5 h-2 w-2 border-b-2 border-l-2 rounded-bl-sm", isFlagged ? "border-alert" : det.type === 'person' ? "border-primary" : det.type === 'vehicle' ? "border-info" : "border-warning")} />
            <span className={cn("absolute -bottom-0.5 -right-0.5 h-2 w-2 border-b-2 border-r-2 rounded-br-sm", isFlagged ? "border-alert" : det.type === 'person' ? "border-primary" : det.type === 'vehicle' ? "border-info" : "border-warning")} />

            {/* Label tooltip */}
            <div className={cn(
              "absolute -top-6 left-0 flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap opacity-0 group-hover/det:opacity-100 transition-opacity",
              isFlagged
                ? "bg-alert text-alert-foreground"
                : det.type === 'person'
                  ? "bg-primary text-primary-foreground"
                  : det.type === 'vehicle'
                    ? "bg-info text-info-foreground"
                    : "bg-warning text-warning-foreground"
            )}>
              <Icon className="h-2.5 w-2.5" />
              {person?.fullName || det.plateNumber || det.label}
              <span className="ml-1 opacity-70">{det.confidence.toFixed(1)}%</span>
            </div>

            {/* Flagged warning */}
            {isFlagged && (
              <div className="absolute -top-6 right-0 rounded-sm bg-alert px-1 py-0.5 font-mono text-[8px] font-bold text-alert-foreground">
                ⚠ FLAGGED
              </div>
            )}
          </button>
        );
      })}
    </>
  );
};
