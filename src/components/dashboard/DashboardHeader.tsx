import { Shield, Radio } from "lucide-react";

export const DashboardHeader = () => {
  return (
    <header className="flex items-center justify-between border-b border-border bg-card px-6 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 glow-green">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-foreground">
            SentinelVision
          </h1>
          <p className="font-mono text-[10px] text-muted-foreground">
            Face Recognition Surveillance System
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5">
          <Radio className="h-3 w-3 animate-pulse text-success" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
            System Active
          </span>
        </div>
        <div className="font-mono text-[10px] text-muted-foreground">
          {new Date().toLocaleString()}
        </div>
      </div>
    </header>
  );
};
