import { useState } from "react";
import { DashboardHeader }       from "@/components/dashboard/DashboardHeader";
import { StatsBar }              from "@/components/dashboard/StatsBar";
import { CameraGrid }            from "@/components/dashboard/CameraGrid";
import { AlertBanner }           from "@/components/dashboard/AlertBanner";
import { DetectionLog }          from "@/components/dashboard/DetectionLog";
import { SearchPanel }           from "@/components/dashboard/SearchPanel";
import { WatchlistPanel }        from "@/components/dashboard/WatchlistPanel";
import { TrackingPanel }         from "@/components/dashboard/TrackingPanel";
import { AddCameraPanel }        from "@/components/dashboard/AddCameraPanel";
import { PhoneTrackPanel }       from "@/components/dashboard/PhoneTrackPanel";
import { DeviceIntelPanel }      from "@/components/dashboard/DeviceIntelPanel";
import { ImeiTrackPanel }        from "@/components/dashboard/ImeiTrackPanel";
import { ProximityScannerPanel } from "@/components/dashboard/ProximityScannerPanel";
import { LiveMapPanel }          from "@/components/dashboard/LiveMapPanel";
import { cameras as defaultCameras, detections, Camera } from "@/data/mockData";
import {
  Camera as CameraIcon, Eye, Search, FileText, Shield, Crosshair,
  PlusCircle, Info, Phone, Cpu, Fingerprint, ScanLine, Globe,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "cameras" | "detections" | "watchlist" | "search" | "tracking" | "logs"
         | "add-camera" | "phone-track" | "device-intel" | "imei-track" | "proximity" | "live-map";

/* Primary tabs — always visible */
const PRIMARY: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "cameras",    label: "Cameras",    icon: CameraIcon },
  { id: "detections", label: "Detections", icon: Eye        },
  { id: "watchlist",  label: "Watchlist",  icon: Shield     },
  { id: "tracking",   label: "Tracking",   icon: Crosshair  },
  { id: "live-map",   label: "Live Map",   icon: Globe      },
  { id: "logs",       label: "Event Log",  icon: FileText   },
];

/* Tools dropdown */
const TOOLS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "add-camera",   label: "Add Camera",     icon: PlusCircle  },
  { id: "phone-track",  label: "Phone Track",    icon: Phone       },
  { id: "imei-track",   label: "IMEI Track",     icon: Fingerprint },
  { id: "proximity",    label: "Proximity Scan", icon: ScanLine    },
  { id: "device-intel", label: "Device Intel",   icon: Cpu         },
  { id: "search",       label: "Search",         icon: Search      },
];

const ALL_TABS = [...PRIMARY, ...TOOLS];

/* ═══════════════════════════════════════════════════════════ */
const Index = () => {
  const [activeTab,     setActiveTab]     = useState<Tab>("cameras");
  const [toolsOpen,     setToolsOpen]     = useState(false);
  const [customCameras, setCustomCameras] = useState<Camera[]>(() => {
    try {
      const saved = localStorage.getItem("custom-cameras");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const flaggedDetections = detections.filter(d => d.isFlagged);
  const allCameras        = [...defaultCameras, ...customCameras];

  const handleAddCamera    = (camera: Camera) => {
    const updated = [...customCameras, camera];
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
  };
  const handleRemoveCamera = (id: string) => {
    const updated = customCameras.filter(c => c.id !== id);
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
  };

  const activeLabel = ALL_TABS.find(t => t.id === activeTab)?.label ?? "";
  const toolActive  = TOOLS.some(t => t.id === activeTab);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DashboardHeader />

      <main className="flex-1 space-y-4 p-4 lg:p-5">

        {/* Alert banner */}
        <AlertBanner alerts={detections} />

        {/* Stats */}
        <StatsBar />

        {/* ── Tab nav ──────────────────────────────────────── */}
        <div className="relative z-50 flex items-center gap-1 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm p-1.5">

          {/* Primary tabs */}
          {PRIMARY.map((tab) => {
            const active = activeTab === tab.id;
            const badge  = tab.id === "detections" && flaggedDetections.length > 0
              ? flaggedDetections.length : null;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setToolsOpen(false); }}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap",
                  active
                    ? "bg-primary text-primary-foreground shadow-lg glow-green"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
              >
                <tab.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:block">{tab.label}</span>
                {badge && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Tools dropdown */}
          <div className="relative">
            <button
              onClick={() => setToolsOpen(o => !o)}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap",
                toolActive
                  ? "bg-primary text-primary-foreground shadow-lg glow-green"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground border border-border/60"
              )}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:block">{toolActive ? activeLabel : "Tools"}</span>
              <ChevronDown className={cn("h-3 w-3 transition-transform", toolsOpen && "rotate-180")} />
              {customCameras.length > 0 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/30 text-[8px] font-bold text-primary">
                  {customCameras.length}
                </span>
              )}
            </button>

            {toolsOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden z-40">
                <p className="px-3 py-2 font-mono text-[8px] text-muted-foreground uppercase tracking-widest border-b border-border">
                  Intelligence Tools
                </p>
                {TOOLS.map((tool) => (
                  <button
                    key={tool.id}
                    onClick={() => { setActiveTab(tool.id); setToolsOpen(false); }}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-3 py-2.5 text-xs transition-colors",
                      activeTab === tool.id
                        ? "bg-primary/15 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <tool.icon className="h-3.5 w-3.5" />
                    {tool.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Camera hint bar ──────────────────────────────── */}
        {activeTab === "cameras" && (
          <div className="flex items-center gap-2.5 rounded-xl border border-border/30 bg-muted/30 px-4 py-2">
            <Info className="h-3.5 w-3.5 text-primary/60 flex-shrink-0" />
            <p className="font-mono text-[10px] text-muted-foreground">
              Click any camera to zoom in · Click{" "}
              <span className="text-primary font-bold">green</span>/
              <span className="text-info font-bold">blue</span>/
              <span className="text-warning font-bold">yellow</span>{" "}
              detection boxes for AI analysis · Expand for full PTZ controls
            </p>
          </div>
        )}

        {/* ── Tab content ──────────────────────────────────── */}
        <div className="fade-in">
          {activeTab === "cameras"      && <CameraGrid cameras={allCameras} />}
          {activeTab === "add-camera"   && (
            <AddCameraPanel
              onAddCamera={handleAddCamera}
              customCameras={customCameras}
              onRemoveCamera={handleRemoveCamera}
            />
          )}
          {activeTab === "detections"   && <DetectionLog detections={detections} />}
          {activeTab === "watchlist"    && <WatchlistPanel />}
          {activeTab === "tracking"     && <TrackingPanel />}
          {activeTab === "live-map"     && <LiveMapPanel />}
          {activeTab === "phone-track"  && <PhoneTrackPanel />}
          {activeTab === "imei-track"   && <ImeiTrackPanel />}
          {activeTab === "proximity"    && <ProximityScannerPanel />}
          {activeTab === "device-intel" && <DeviceIntelPanel />}
          {activeTab === "search"       && <SearchPanel />}
          {activeTab === "logs"         && <DetectionLog detections={detections} />}
        </div>

      </main>
    </div>
  );
};

export default Index;
