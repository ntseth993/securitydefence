import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { StatsBar } from "@/components/dashboard/StatsBar";
import { CameraGrid } from "@/components/dashboard/CameraGrid";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { DetectionLog } from "@/components/dashboard/DetectionLog";
import { SearchPanel } from "@/components/dashboard/SearchPanel";
import { WatchlistPanel } from "@/components/dashboard/WatchlistPanel";
import { TrackingPanel } from "@/components/dashboard/TrackingPanel";
import { AddCameraPanel } from "@/components/dashboard/AddCameraPanel";
import { PhoneTrackPanel } from "@/components/dashboard/PhoneTrackPanel";
import { DeviceIntelPanel } from "@/components/dashboard/DeviceIntelPanel";
import { ImeiTrackPanel } from "@/components/dashboard/ImeiTrackPanel";
import { ProximityScannerPanel } from "@/components/dashboard/ProximityScannerPanel";
import { LiveMapPanel } from "@/components/dashboard/LiveMapPanel";
import { cameras as defaultCameras, type Camera } from "@/data/mockData";
import { apiRequest, logEvent, type EventRecord, type WatchlistPerson } from "@/lib/api";
import {
  Camera as CameraIcon,
  Search,
  FileText,
  Shield,
  Crosshair,
  PlusCircle,
  Phone,
  Cpu,
  Fingerprint,
  ScanLine,
  Globe,
  ChevronDown,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab =
  | "cameras"
  | "watchlist"
  | "tracking"
  | "live-map"
  | "logs"
  | "search"
  | "add-camera"
  | "phone-track"
  | "device-intel"
  | "imei-track"
  | "proximity";

const PRIMARY: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "cameras", label: "Cameras", icon: CameraIcon },
  { id: "watchlist", label: "Watchlist", icon: Shield },
  { id: "tracking", label: "Tracking", icon: Crosshair },
  { id: "live-map", label: "Live Map", icon: Globe },
  { id: "logs", label: "Event Log", icon: FileText },
  { id: "search", label: "Search", icon: Search },
];

const TOOLS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "add-camera", label: "Add Camera", icon: PlusCircle },
  { id: "phone-track", label: "Phone Track", icon: Phone },
  { id: "imei-track", label: "IMEI Track", icon: Fingerprint },
  { id: "proximity", label: "Proximity Scan", icon: ScanLine },
  { id: "device-intel", label: "Device Intel", icon: Cpu },
];

const ALL_TABS = [...PRIMARY, ...TOOLS];

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>("cameras");
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  const [persons, setPersons] = useState<WatchlistPerson[]>([]);
  const [personsLoading, setPersonsLoading] = useState(true);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  const [customCameras, setCustomCameras] = useState<Camera[]>(() => {
    try {
      const saved = localStorage.getItem("custom-cameras");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const refreshPersons = useCallback(async () => {
    setPersonsLoading(true);
    try {
      const data = await apiRequest<WatchlistPerson[]>("/persons");
      setPersons(data);
    } catch {
      // Keep existing state on transient errors
    } finally {
      setPersonsLoading(false);
    }
  }, []);

  const refreshEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const data = await apiRequest<EventRecord[]>("/detections");
      setEvents(data);
    } catch {
      // Keep existing state on transient errors
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPersons();
    refreshEvents();
  }, [refreshPersons, refreshEvents]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const allCameras = [...defaultCameras, ...customCameras];
  const flaggedPersons = persons.filter((p) => p.is_flagged);
  const flaggedEvents = events.filter((e) => e.is_flagged);
  const totalFlagged = flaggedPersons.length + flaggedEvents.length;

  const handleAddCamera = async (camera: Camera) => {
    const nextCamera: Camera = { ...camera, isCustom: true, source: "Custom Feed" };
    const updated = [...customCameras, nextCamera];
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
    await logEvent({
      camera_id: nextCamera.id,
      camera_name: nextCamera.name,
      camera_location: nextCamera.location,
      detection_type: "camera",
      label: `Added custom camera feed (${nextCamera.streamType.toUpperCase()})`,
    });
    refreshEvents();
  };

  const handleRemoveCamera = async (id: string) => {
    const removed = customCameras.find((c) => c.id === id);
    const updated = customCameras.filter((c) => c.id !== id);
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
    if (removed) {
      await logEvent({
        camera_id: removed.id,
        camera_name: removed.name,
        camera_location: removed.location,
        detection_type: "camera",
        label: "Removed custom camera feed",
      });
      refreshEvents();
    }
  };

  const activeLabel = ALL_TABS.find((t) => t.id === activeTab)?.label ?? "";
  const toolActive = TOOLS.some((t) => t.id === activeTab);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <DashboardHeader
        flaggedCount={totalFlagged}
        onViewAlerts={() => {
          setActiveTab(flaggedPersons.length > 0 ? "watchlist" : "logs");
          setToolsOpen(false);
        }}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 px-4 py-5 lg:px-6">
        <AlertBanner flaggedPersons={flaggedPersons} flaggedEvents={flaggedEvents} />

        <StatsBar
          totalCameras={allCameras.length}
          customCameras={customCameras.length}
          totalEvents={events.length}
          flaggedAlerts={totalFlagged}
          watchlistCount={persons.length}
          flaggedWatchlist={flaggedPersons.length}
        />

        {/* Primary navigation bar */}
        <nav
          aria-label="Dashboard sections"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1"
        >
          <div className="flex flex-1 items-center gap-1 overflow-x-auto">
            {PRIMARY.map((tab) => {
              const active = activeTab === tab.id;
              const badge =
                tab.id === "watchlist" && flaggedPersons.length > 0
                  ? flaggedPersons.length
                  : tab.id === "logs" && events.length > 0
                    ? events.length
                    : null;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setToolsOpen(false);
                  }}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  {badge !== null && (
                    <span
                      className={cn(
                        "font-mono text-[11px] tabular-nums",
                        active ? "text-primary-foreground/80" : "text-muted-foreground"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative shrink-0" ref={toolsRef}>
            <button
              type="button"
              onClick={() => setToolsOpen((o) => !o)}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
              className={cn(
                "flex h-9 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                toolActive
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-muted/40 text-foreground hover:bg-muted"
              )}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" />
              <span>{toolActive ? activeLabel : "Tools"}</span>
              <ChevronDown
                className={cn("h-3.5 w-3.5 transition-transform", toolsOpen && "rotate-180")}
              />
            </button>

            {toolsOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1.5 w-48 overflow-hidden rounded-lg border border-border bg-popover shadow-xl z-40"
              >
                <div className="border-b border-border px-3 py-2 text-[11px] font-medium text-muted-foreground">
                  Utility Tools
                </div>
                {TOOLS.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setActiveTab(tool.id);
                      setToolsOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-3 py-2 text-xs transition-colors",
                      activeTab === tool.id
                        ? "bg-primary/15 font-medium text-primary"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <tool.icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span>{tool.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="fade-in">
          {activeTab === "cameras" && (
            <CameraGrid
              cameras={allCameras}
              persons={persons}
              onEventLogged={refreshEvents}
            />
          )}
          {activeTab === "watchlist" && (
            <WatchlistPanel onChanged={refreshPersons} onEventLogged={refreshEvents} />
          )}
          {activeTab === "tracking" && (
            <TrackingPanel
              persons={persons}
              events={events}
              loading={eventsLoading || personsLoading}
              onEventLogged={refreshEvents}
            />
          )}
          {activeTab === "live-map" && <LiveMapPanel />}
          {activeTab === "logs" && (
            <DetectionLog
              events={events}
              persons={persons}
              loading={eventsLoading}
              onRefresh={refreshEvents}
            />
          )}
          {activeTab === "search" && (
            <SearchPanel
              persons={persons}
              cameras={allCameras}
              events={events}
              onJumpToTab={(tab) => setActiveTab(tab as Tab)}
            />
          )}
          {activeTab === "add-camera" && (
            <AddCameraPanel
              onAddCamera={handleAddCamera}
              customCameras={customCameras}
              onRemoveCamera={handleRemoveCamera}
            />
          )}
          {activeTab === "phone-track" && <PhoneTrackPanel onEventLogged={refreshEvents} />}
          {activeTab === "imei-track" && <ImeiTrackPanel onEventLogged={refreshEvents} />}
          {activeTab === "proximity" && <ProximityScannerPanel onEventLogged={refreshEvents} />}
          {activeTab === "device-intel" && <DeviceIntelPanel />}
        </div>
      </main>
    </div>
  );
};

export default Index;
