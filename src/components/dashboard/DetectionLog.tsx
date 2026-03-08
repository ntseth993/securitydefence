import { Detection } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, HelpCircle, Camera } from "lucide-react";

interface DetectionLogProps {
  detections: Detection[];
}

export const DetectionLog = ({ detections }: DetectionLogProps) => {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-border bg-muted px-4 py-2">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Detection Log
        </h3>
      </div>
      <div className="max-h-[400px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-muted">
            <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Time</th>
              <th className="px-4 py-2 text-left">Person</th>
              <th className="px-4 py-2 text-left">Camera</th>
              <th className="px-4 py-2 text-left">Location</th>
              <th className="px-4 py-2 text-right">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {detections.map((d) => (
              <tr
                key={d.id}
                className={cn(
                  "border-t border-border transition-colors hover:bg-muted/50",
                  d.isFlagged && "bg-alert/5 hover:bg-alert/10"
                )}
              >
                <td className="px-4 py-2.5">
                  {d.isFlagged ? (
                    <AlertTriangle className="h-4 w-4 text-alert" />
                  ) : d.matched ? (
                    <CheckCircle className="h-4 w-4 text-success" />
                  ) : (
                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                  )}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-secondary-foreground">
                  {new Date(d.timestamp).toLocaleTimeString()}
                </td>
                <td className="px-4 py-2.5">
                  <span className={cn("text-xs font-medium", d.isFlagged ? "text-alert" : "text-foreground")}>
                    {d.personName || 'Unknown'}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                    <Camera className="h-3 w-3" />
                    {d.cameraName}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs text-secondary-foreground">{d.cameraLocation}</td>
                <td className="px-4 py-2.5 text-right">
                  {d.matched ? (
                    <span className={cn("font-mono text-xs font-semibold", d.confidence >= 90 ? "text-success" : "text-warning")}>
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
