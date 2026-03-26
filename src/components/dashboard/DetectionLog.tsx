import { Detection } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, HelpCircle, Camera, Clock } from "lucide-react";

interface DetectionLogProps {
  detections: Detection[];
}

export const DetectionLog = ({ detections }: DetectionLogProps) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-5 py-3">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">Detection Log</h3>
        </div>
        <span className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
          {detections.length} events
        </span>
      </div>
      <div className="max-h-[500px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-card/90 backdrop-blur-sm">
            <tr className="border-b border-border/40 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-left">Time</th>
              <th className="px-5 py-3 text-left">Person</th>
              <th className="px-5 py-3 text-left">Camera</th>
              <th className="px-5 py-3 text-left">Location</th>
              <th className="px-5 py-3 text-right">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {detections.map((d) => (
              <tr
                key={d.id}
                className={cn(
                  "transition-colors hover:bg-muted/30",
                  d.isFlagged && "bg-destructive/5 hover:bg-destructive/10"
                )}
              >
                <td className="px-5 py-3">
                  {d.isFlagged ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-destructive/15">
                        <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                      </div>
                      <span className="font-mono text-[9px] text-destructive uppercase font-bold">Alert</span>
                    </div>
                  ) : d.matched ? (
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/15">
                        <CheckCircle className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <span className="font-mono text-[9px] text-primary uppercase">Match</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <span className="font-mono text-[9px] text-muted-foreground uppercase">Unknown</span>
                    </div>
                  )}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {new Date(d.timestamp).toLocaleTimeString()}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={cn("text-sm font-semibold", d.isFlagged ? "text-destructive" : "text-foreground")}>
                    {d.personName || 'Unknown'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                    <span className="font-mono text-xs text-muted-foreground">{d.cameraName}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-xs text-muted-foreground">{d.cameraLocation}</td>
                <td className="px-5 py-3 text-right">
                  {d.matched ? (
                    <span className={cn(
                      "inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                      d.confidence >= 90
                        ? "bg-primary/15 text-primary"
                        : "bg-warning/15 text-warning"
                    )}>
                      {d.confidence}%
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
