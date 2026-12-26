import { Camera, Activity, AlertTriangle, Users } from "lucide-react";

interface StatsBarProps {
  totalCameras: number;
  customCameras: number;
  totalEvents: number;
  flaggedAlerts: number;
  watchlistCount: number;
  flaggedWatchlist: number;
}

export const StatsBar = ({
  totalCameras,
  customCameras,
  totalEvents,
  flaggedAlerts,
  watchlistCount,
  flaggedWatchlist,
}: StatsBarProps) => {
  const stats = [
    {
      label: "Configured Feeds",
      value: totalCameras,
      sub: customCameras > 0 ? `${totalCameras - customCameras} public · ${customCameras} custom` : "Public webcams & news",
      icon: Camera,
      color: "text-primary",
    },
    {
      label: "Logged Events",
      value: totalEvents,
      sub: totalEvents === 0 ? "No events recorded yet" : "Saved from lookups & logs",
      icon: Activity,
      color: "text-info",
    },
    {
      label: "Flagged Items",
      value: flaggedAlerts,
      sub: flaggedAlerts === 0 ? "No active flags" : `${flaggedWatchlist} watchlist · ${flaggedAlerts - flaggedWatchlist} events`,
      icon: AlertTriangle,
      color: flaggedAlerts > 0 ? "text-destructive" : "text-muted-foreground",
    },
    {
      label: "Watchlist Records",
      value: watchlistCount,
      sub: watchlistCount === 0 ? "Add records in Watchlist" : `${flaggedWatchlist} marked flagged`,
      icon: Users,
      color: "text-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-lg border border-border bg-card px-4 py-3.5 transition-colors hover:border-border/80"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
            <s.icon className={`h-4 w-4 shrink-0 ${s.color}`} />
          </div>
          <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${s.color}`}>
            {s.value}
          </p>
          <p className="mt-1 text-xs text-muted-foreground truncate">{s.sub}</p>
        </div>
      ))}
    </div>
  );
};
