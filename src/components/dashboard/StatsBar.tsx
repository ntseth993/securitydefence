import { Camera, Eye, AlertTriangle, Users, TrendingUp } from "lucide-react";
import { cameras, detections, persons } from "@/data/mockData";

export const StatsBar = () => {
  const onlineCameras = cameras.filter(c => c.status === 'online').length;
  const totalDetections = detections.length;
  const flaggedAlerts = detections.filter(d => d.isFlagged).length;
  const totalPersons = persons.length;

  const stats = [
    {
      label: 'Cameras Online',
      value: `${onlineCameras}`,
      sub: `of ${cameras.length} total`,
      icon: Camera,
      iconColor: 'text-primary',
      iconBg: 'bg-primary/15',
      cardClass: 'stat-card-green',
      trend: '+2 today',
    },
    {
      label: 'Detections Today',
      value: totalDetections.toString(),
      sub: 'across all feeds',
      icon: Eye,
      iconColor: 'text-info',
      iconBg: 'bg-info/15',
      cardClass: 'stat-card-blue',
      trend: 'Real-time',
    },
    {
      label: 'Active Alerts',
      value: flaggedAlerts.toString(),
      sub: 'flagged incidents',
      icon: AlertTriangle,
      iconColor: 'text-destructive',
      iconBg: 'bg-destructive/15',
      cardClass: 'stat-card-red',
      trend: 'Requires attention',
    },
    {
      label: 'Watchlist Persons',
      value: totalPersons.toString(),
      sub: 'registered profiles',
      icon: Users,
      iconColor: 'text-[hsl(270_60%_70%)]',
      iconBg: 'bg-[hsl(270_60%_60%/0.15)]',
      cardClass: 'stat-card-purple',
      trend: 'Database synced',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`${stat.cardClass} relative overflow-hidden rounded-2xl border p-4 transition-all hover:scale-[1.01]`}
        >
          {/* Subtle corner decoration */}
          <div className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-10" style={{
            background: `radial-gradient(circle, currentColor 0%, transparent 70%)`
          }} />

          <div className="flex items-start justify-between">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconBg}`}>
              <stat.icon className={`h-4.5 w-4.5 ${stat.iconColor}`} style={{ height: '18px', width: '18px' }} />
            </div>
            <div className="flex items-center gap-1 rounded-full bg-background/40 px-2 py-0.5">
              <TrendingUp className="h-2.5 w-2.5 text-muted-foreground" />
              <span className="font-mono text-[8px] text-muted-foreground">{stat.trend}</span>
            </div>
          </div>

          <div className="mt-3">
            <p className={`text-3xl font-black tabular-nums leading-none ${stat.iconColor}`}>
              {stat.value}
            </p>
            <p className="mt-1 text-xs font-semibold text-foreground/80">{stat.label}</p>
            <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider mt-0.5">{stat.sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
