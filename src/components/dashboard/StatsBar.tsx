import { Camera, Eye, AlertTriangle, Users } from "lucide-react";
import { cameras, detections, persons } from "@/data/mockData";

export const StatsBar = () => {
  const onlineCameras = cameras.filter(c => c.status === 'online').length;
  const totalDetections = detections.length;
  const flaggedAlerts = detections.filter(d => d.isFlagged).length;
  const totalPersons = persons.length;

  const stats = [
    { label: 'Cameras Online', value: `${onlineCameras}/${cameras.length}`, icon: Camera, color: 'text-success' },
    { label: 'Detections Today', value: totalDetections.toString(), icon: Eye, color: 'text-info' },
    { label: 'Active Alerts', value: flaggedAlerts.toString(), icon: AlertTriangle, color: 'text-alert' },
    { label: 'Persons in DB', value: totalPersons.toString(), icon: Users, color: 'text-foreground' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2">
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </span>
          </div>
          <p className={`mt-1 font-mono text-2xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
};
