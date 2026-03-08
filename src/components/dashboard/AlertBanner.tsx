import { Detection } from "@/data/mockData";
import { AlertTriangle, X } from "lucide-react";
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
          className="animate-pulse-alert flex items-center justify-between gap-4 rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 glow-red"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-alert" />
            <div>
              <p className="text-sm font-semibold text-alert">
                ⚠ FLAGGED INDIVIDUAL DETECTED
              </p>
              <p className="font-mono text-xs text-alert/80">
                {alert.personName} — {alert.cameraLocation} — Confidence: {alert.confidence}% — {new Date(alert.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
          <button
            onClick={() => setDismissed(prev => new Set(prev).add(alert.id))}
            className="rounded p-1 text-alert/60 transition-colors hover:bg-alert/20 hover:text-alert"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
