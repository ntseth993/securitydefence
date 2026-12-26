import { Shield, LogOut, ChevronDown, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect, useRef } from "react";

interface DashboardHeaderProps {
  flaggedCount?: number;
  onViewAlerts?: () => void;
}

export const DashboardHeader = ({ flaggedCount = 0, onViewAlerts }: DashboardHeaderProps) => {
  const { user, signOut } = useAuth();
  const [time, setTime] = useState(() => new Date());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const dateStr = time.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  const timeStr = time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const initials = (user?.email?.slice(0, 2) ?? "OP").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 lg:px-6">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-muted">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-bold tracking-tight text-foreground whitespace-nowrap">
            SentinelVision
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground whitespace-nowrap">
          <span className="font-mono text-xs font-medium text-foreground tabular-nums">{timeStr}</span>
          <span aria-hidden="true">·</span>
          <span>{dateStr}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {flaggedCount > 0 && onViewAlerts && (
            <button
              type="button"
              onClick={onViewAlerts}
              className="flex h-8 items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/15 whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="tabular-nums">{flaggedCount} flagged</span>
            </button>
          )}

          {user && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-8 items-center gap-2 rounded-md border border-border bg-muted/60 pl-1.5 pr-2.5 text-xs text-foreground transition-colors hover:bg-muted whitespace-nowrap shrink-0"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded bg-primary/15 font-mono text-[11px] font-semibold text-primary">
                  {initials}
                </span>
                <span className="hidden sm:inline max-w-[140px] truncate text-muted-foreground">
                  {user.email}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 w-52 overflow-hidden rounded-lg border border-border bg-popover shadow-xl z-50"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="text-[11px] font-medium text-muted-foreground">Signed in as</p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-foreground">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      signOut();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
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
