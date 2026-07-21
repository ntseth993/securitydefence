import { Detection } from "@/data/mockData";
import { X, Siren, ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { useState } from "react";

interface AlertBannerProps {
  alerts: Detection[];
}

export const AlertBanner = ({ alerts }: AlertBannerProps) => {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [expanded,  setExpanded]  = useState(true);

  const activeAlerts = alerts.filter(a => a.isFlagged && !dismissed.has(a.id));
  if (activeAlerts.length === 0) return null;

  const dismissAll = () => setDismissed(new Set(activeAlerts.map(a => a.id)));

  return (
    <div className="rounded-2xl border border-destructive/25 bg-destructive/6 overflow-hidden">
      {/* ── Summary header ── */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <button
          onClick={() => setExpanded(e => !e)}
          className="flex items-center gap-3 group"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-destructive/20">
            <Siren className="h-3.5 w-3.5 text-destructive" />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-bold text-destructive uppercase tracking-wide">
              Priority Alerts
            </span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1.5 font-mono text-[10px] font-bold text-white">
              {activeAlerts.length}
            </span>
          </div>
          <div className="flex items-center gap-1 text-destructive/50 group-hover:text-destructive transition-colors">
            {expanded
              ? <ChevronUp   className="h-3.5 w-3.5" />
              : <ChevronDown className="h-3.5 w-3.5" />}
            <span className="font-mono text-[9px] uppercase tracking-wider">
              {expanded ? "Collapse" : "Expand"}
            </span>
          </div>
        </button>

        <button
          onClick={dismissAll}
          className="font-mono text-[9px] uppercase tracking-wider text-destructive/50 transition-colors hover:text-destructive"
        >
          Dismiss all
        </button>
      </div>

      {/* ── Alert rows ── */}
      {expanded && (
        <div className="border-t border-destructive/15 divide-y divide-destructive/10">
          {activeAlerts.map((alert, i) => (
            <div
              key={alert.id}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-destructive/8 transition-colors"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {/* Severity dot */}
              <span className="h-1.5 w-1.5 rounded-full bg-destructive animate-pulse flex-shrink-0" />

              {/* Icon */}
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-destructive/15">
                <ShieldAlert className="h-4 w-4 text-destructive" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-destructive/90 truncate">
                    {alert.personName ?? "Unknown"}
                  </span>
                  <span className="rounded-full bg-destructive/15 px-1.5 py-px font-mono text-[8px] text-destructive uppercase tracking-wider flex-shrink-0">
                    Flagged Individual
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-destructive/55 truncate">
                  {alert.cameraLocation}
                  <span className="mx-1.5 opacity-40">·</span>
                  Confidence: <span className="text-destructive/75 font-bold">{alert.confidence}%</span>
                  <span className="mx-1.5 opacity-40">·</span>
                  {new Date(alert.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>

              {/* Dismiss */}
              <button
                onClick={() => setDismissed(prev => new Set(prev).add(alert.id))}
                className="flex-shrink-0 flex h-6 w-6 items-center justify-center rounded-lg text-destructive/30 transition-all hover:bg-destructive/20 hover:text-destructive"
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
