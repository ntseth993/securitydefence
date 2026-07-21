import { Shield, Radio, LogOut, Bell, Settings, Wifi, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect, useRef } from "react";

export const DashboardHeader = () => {
  const { user, signOut } = useAuth();
  const [time, setTime]     = useState(new Date());
  const [menuOpen, setMenu] = useState(false);
  const menuRef             = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const dateStr = time.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  const timeStr = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const initials = user?.email?.slice(0, 2).toUpperCase() ?? "OP";

  return (
    <header className="relative z-50 border-b border-border/50 bg-card/90 backdrop-blur-2xl">
      {/* Top accent line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

      <div className="flex h-14 items-center justify-between px-5 gap-4">

        {/* ── Logo ──────────────────────────────────── */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 animate-glow-pulse">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <div className="leading-none">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground">SentinelVision</p>
            <p className="font-mono text-[8px] text-primary/50 uppercase tracking-widest mt-0.5">AI Surveillance Intel</p>
          </div>
        </div>

        {/* ── Center ─────────────────────────────────── */}
        <div className="hidden md:flex items-center gap-5">
          {/* Live pill */}
          <div className="flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3.5 py-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-primary">System Live</span>
          </div>

          {/* Network status */}
          <div className="flex items-center gap-1.5">
            <Wifi className="h-3 w-3 text-primary/60" />
            <span className="font-mono text-[9px] text-muted-foreground">Encrypted</span>
          </div>

          {/* Divider */}
          <div className="h-5 w-px bg-border" />

          {/* Clock + Date */}
          <div className="text-right">
            <p className="font-mono text-[13px] font-bold tabular-nums text-foreground leading-none">{timeStr}</p>
            <p className="font-mono text-[8px] text-muted-foreground mt-0.5">{dateStr}</p>
          </div>
        </div>

        {/* ── Right actions ───────────────────────────── */}
        <div className="flex items-center gap-1.5 shrink-0">

          {/* Bell */}
          <button className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/10 hover:text-primary">
            <Bell className="h-3.5 w-3.5" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">3</span>
          </button>

          {/* Settings */}
          <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/10 hover:text-primary">
            <Settings className="h-3.5 w-3.5" />
          </button>

          {/* Divider */}
          <div className="mx-1 h-5 w-px bg-border" />

          {/* User dropdown */}
          {user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenu(o => !o)}
                className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/40 pl-1 pr-2.5 py-1 transition-all hover:border-primary/30 hover:bg-muted/70"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/20 text-primary">
                  <span className="font-mono text-[9px] font-bold">{initials}</span>
                </div>
                <span className="hidden sm:block font-mono text-[10px] text-muted-foreground max-w-[100px] truncate">
                  {user.email}
                </span>
                <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden z-50">
                  <div className="px-3 py-2.5 border-b border-border">
                    <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-wider">Signed in as</p>
                    <p className="text-xs font-semibold text-foreground mt-0.5 truncate">{user.email}</p>
                  </div>
                  <button
                    onClick={() => { setMenu(false); signOut(); }}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
