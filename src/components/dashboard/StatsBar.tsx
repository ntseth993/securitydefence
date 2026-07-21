import { Camera, Eye, AlertTriangle, Users, ArrowUpRight, ArrowRight } from "lucide-react";
import { cameras, detections, persons } from "@/data/mockData";

/* tiny sparkline — 7 bars */
const Spark = ({ values, color }: { values: number[]; color: string }) => {
  const max = Math.max(...values);
  return (
    <div className="flex items-end gap-0.5 h-6">
      {values.map((v, i) => (
        <div
          key={i}
          className="w-1 rounded-sm opacity-70 transition-all"
          style={{ height: `${(v / max) * 100}%`, background: color }}
        />
      ))}
    </div>
  );
};

export const StatsBar = () => {
  const onlineCameras  = cameras.filter(c => c.status === "online").length;
  const totalDetect    = detections.length;
  const flaggedAlerts  = detections.filter(d => d.isFlagged).length;
  const totalPersons   = persons.length;

  const stats = [
    {
      label:   "Cameras Online",
      value:   `${onlineCameras}`,
      sub:     `of ${cameras.length} total`,
      icon:    Camera,
      accent:  "hsl(142 72% 48%)",
      trend:   "+2 today",
      trendUp: true,
      spark:   [14, 18, 16, 21, 19, 21, 21],
      border:  "border-primary/20",
      bg:      "from-primary/8 to-primary/2",
      iconBg:  "bg-primary/15",
      iconCol: "text-primary",
      valCol:  "text-primary",
    },
    {
      label:   "Detections Today",
      value:   totalDetect.toString(),
      sub:     "across all feeds",
      icon:    Eye,
      accent:  "hsl(200 85% 55%)",
      trend:   "Real-time",
      trendUp: null,
      spark:   [4, 7, 5, 9, 6, 8, 9],
      border:  "border-info/20",
      bg:      "from-info/8 to-info/2",
      iconBg:  "bg-info/15",
      iconCol: "text-info",
      valCol:  "text-info",
    },
    {
      label:   "Active Alerts",
      value:   flaggedAlerts.toString(),
      sub:     "flagged incidents",
      icon:    AlertTriangle,
      accent:  "hsl(0 72% 51%)",
      trend:   "Needs attention",
      trendUp: false,
      spark:   [1, 2, 1, 3, 2, 3, 3],
      border:  "border-destructive/20",
      bg:      "from-destructive/8 to-destructive/2",
      iconBg:  "bg-destructive/15",
      iconCol: "text-destructive",
      valCol:  "text-destructive",
    },
    {
      label:   "Watchlist Persons",
      value:   totalPersons.toString(),
      sub:     "registered profiles",
      icon:    Users,
      accent:  "hsl(270 60% 65%)",
      trend:   "DB synced",
      trendUp: null,
      spark:   [5, 6, 6, 7, 8, 9, 9],
      border:  "border-[hsl(270_60%_60%/0.2)]",
      bg:      "from-[hsl(270_60%_60%/0.08)] to-[hsl(270_60%_60%/0.02)]",
      iconBg:  "bg-[hsl(270_60%_60%/0.15)]",
      iconCol: "text-[hsl(270_60%_70%)]",
      valCol:  "text-[hsl(270_60%_70%)]",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className={`relative overflow-hidden rounded-2xl border ${s.border} bg-gradient-to-br ${s.bg} p-4 transition-all duration-200 hover:scale-[1.015] hover:shadow-lg group`}
        >
          {/* Glow blob */}
          <div
            className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-20 group-hover:opacity-30 transition-opacity"
            style={{ background: s.accent }}
          />

          {/* Top row */}
          <div className="flex items-start justify-between mb-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${s.iconBg}`}>
              <s.icon className={`h-[18px] w-[18px] ${s.iconCol}`} />
            </div>

            {/* Trend badge */}
            <div className="flex items-center gap-1 rounded-full bg-background/40 px-2 py-0.5">
              {s.trendUp === true  && <ArrowUpRight  className="h-2.5 w-2.5 text-primary" />}
              {s.trendUp === false && <ArrowUpRight  className="h-2.5 w-2.5 text-destructive rotate-90" />}
              {s.trendUp === null  && <ArrowRight    className="h-2.5 w-2.5 text-muted-foreground" />}
              <span className="font-mono text-[8px] text-muted-foreground">{s.trend}</span>
            </div>
          </div>

          {/* Value */}
          <p className={`text-3xl font-black tabular-nums leading-none ${s.valCol}`}>{s.value}</p>
          <p className="mt-1 text-xs font-semibold text-foreground/80">{s.label}</p>
          <p className="font-mono text-[8px] text-muted-foreground uppercase tracking-wider mt-0.5 mb-3">{s.sub}</p>

          {/* Sparkline */}
          <Spark values={s.spark} color={s.accent} />
        </div>
      ))}
    </div>
  );
};
