import { Shield, Radio, LogOut, Bell, Settings } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";

export const DashboardHeader = () => {
  const { user, signOut } = useAuth();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="relative border-b border-border/60 bg-card/80 backdrop-blur-xl px-6 py-3">
      {/* Top gradient accent line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />

      <div className="flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-gradient-to-br from-primary/20 to-primary/5 animate-glow-pulse">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-sm font-black uppercase tracking-widest text-foreground">SentinelVision</h1>
            <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">AI Surveillance Intelligence</p>
          </div>
        </div>

        {/* Center — Live status */}
        <div className="hidden md:flex items-center gap-6">
          <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-4 py-1.5">
            <Radio className="h-3 w-3 text-primary animate-pulse" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">System Live</span>
          </div>
          <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>

        {/* Right — User actions */}
        <div className="flex items-center gap-2">
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground transition-all hover:bg-muted hover:text-foreground">
            <Bell className="h-3.5 w-3.5" />
          </button>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground transition-all hover:bg-muted hover:text-foreground">
            <Settings className="h-3.5 w-3.5" />
          </button>

          {user && (
            <div className="ml-1 flex items-center gap-2 rounded-xl border border-border bg-muted/50 pl-3 pr-1 py-1">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary">
                <span className="font-mono text-[9px] font-bold uppercase">
                  {user.email.charAt(0)}
                </span>
              </div>
              <span className="hidden sm:block font-mono text-[10px] text-muted-foreground max-w-[140px] truncate">
                {user.email}
              </span>
              <button
                onClick={signOut}
                title="Sign out"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-destructive/20 hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
