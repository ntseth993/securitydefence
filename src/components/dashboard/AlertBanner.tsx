import { Detection } from "@/data/mockData";
import { AlertTriangle, X, Siren } from "lucide-react";
import { useState } from "react";

interface AlertBannerProps {
  alerts: Detection[];
}

export const AlertBanner = ({ alerts }: AlertBannerProps) => {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const activeAlerts = alerts.filter(a => a.isFlagged && !dismissed.has(a.id));

  if (activeAlerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {activeAlerts.map((alert) => (
        <div
          key={alert.id}
          className="animate-pulse-alert relative overflow-hidden flex items-center justify-between gap-4 rounded-2xl border border-destructive/30 bg-gradient-to-r from-destructive/12 to-destructive/5 px-5 py-3.5 glow-red"
        >
          {/* Left accent */}
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-destructive via-destructive/80 to-destructive/40 rounded-l-2xl" />

          <div className="flex items-center gap-4 pl-2">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-destructive/20">
              <Siren className="h-4.5 w-4.5 text-destructive" style={{ height: '18px', width: '18px' }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-destructive uppercase tracking-wide">
                  Flagged Individual Detected
                </p>
                <span className="rounded-full bg-destructive/20 px-2 py-0.5 font-mono text-[9px] text-destructive uppercase">
                  Priority Alert
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-destructive/70">
                <span className="font-bold text-destructive/90">{alert.personName}</span>
                {" · "}{alert.cameraLocation}
                {" · "}Confidence: <span className="text-destructive/90">{alert.confidence}%</span>
                {" · "}{new Date(alert.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>

          <button
            onClick={() => setDismissed(prev => new Set(prev).add(alert.id))}
            className="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-lg border border-destructive/20 text-destructive/50 transition-all hover:bg-destructive/20 hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
