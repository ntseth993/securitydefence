import { Camera } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";
import { Video, MapPin, Activity } from "lucide-react";

interface CameraGridProps {
  cameras: Camera[];
}

export const CameraGrid = ({ cameras }: CameraGridProps) => {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cameras.map((cam) => (
        <div
          key={cam.id}
          className="group relative overflow-hidden rounded-lg border border-border bg-card transition-all hover:border-primary/40 hover:glow-green"
        >
          {/* Simulated camera feed */}
          <div className="relative aspect-video bg-muted">
            <div className="scanline absolute inset-0" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Video className="h-8 w-8 opacity-40" />
              <span className="font-mono text-xs opacity-60">
                {cam.status === 'online' ? 'LIVE FEED' : cam.status === 'offline' ? 'NO SIGNAL' : 'ANALYZING...'}
              </span>
            </div>
            {cam.status === 'processing' && (
              <div className="absolute inset-0 overflow-hidden">
                <div className="animate-scan absolute inset-x-0 h-0.5 bg-warning/60" />
              </div>
            )}
            {/* Overlay info */}
            <div className="absolute left-2 top-2">
              <StatusBadge status={cam.status} />
            </div>
            <div className="absolute right-2 top-2 rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-foreground backdrop-blur-sm">
              {cam.name}
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
              <span className="rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground backdrop-blur-sm">
                {cam.ip}
              </span>
              <span className="rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-primary backdrop-blur-sm">
                <Activity className="mr-1 inline h-3 w-3" />
                {cam.detections} detections
              </span>
            </div>
          </div>
          {/* Camera info */}
          <div className="flex items-center gap-2 border-t border-border px-3 py-2">
            <MapPin className="h-3 w-3 text-muted-foreground" />
            <span className="truncate text-xs text-secondary-foreground">{cam.location}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
