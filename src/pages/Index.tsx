import { useState } from "react";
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
import { cameras as defaultCameras, detections, Camera } from "@/data/mockData";
import { Camera as CameraIcon, Eye, Search, FileText, Shield, Crosshair, PlusCircle, Info, Phone, Cpu, Fingerprint, ScanLine, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = 'cameras' | 'detections' | 'watchlist' | 'search' | 'tracking' | 'logs' | 'add-camera' | 'phone-track' | 'device-intel' | 'imei-track' | 'proximity' | 'live-map';

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'cameras', label: 'Cameras', icon: CameraIcon },
  { id: 'add-camera', label: 'Add Camera', icon: PlusCircle },
  { id: 'detections', label: 'Detections', icon: Eye },
  { id: 'watchlist', label: 'Watchlist', icon: Shield },
  { id: 'tracking', label: 'Tracking', icon: Crosshair },
  { id: 'live-map', label: 'Live Map', icon: Globe },
  { id: 'phone-track', label: 'Phone Track', icon: Phone },
  { id: 'imei-track', label: 'IMEI Track', icon: Fingerprint },
  { id: 'proximity', label: 'Proximity Scan', icon: ScanLine },
  { id: 'device-intel', label: 'Device Intel', icon: Cpu },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('cameras');
  const [customCameras, setCustomCameras] = useState<Camera[]>(() => {
    try {
      const saved = localStorage.getItem("custom-cameras");
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const flaggedDetections = detections.filter(d => d.isFlagged);
  const allCameras = [...defaultCameras, ...customCameras];

  const handleAddCamera = (camera: Camera) => {
    const updated = [...customCameras, camera];
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
  };

  const handleRemoveCamera = (id: string) => {
    const updated = customCameras.filter(c => c.id !== id);
    setCustomCameras(updated);
    localStorage.setItem("custom-cameras", JSON.stringify(updated));
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DashboardHeader />

      <main className="flex-1 space-y-4 p-4 lg:p-6">
        <AlertBanner alerts={detections} />
        <StatsBar />

        {/* Tabs */}
        <div className="relative">
          <div className="flex gap-1 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-sm p-1.5 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap",
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-lg glow-green"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.id === 'detections' && flaggedDetections.length > 0 && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-destructive-foreground">
                    {flaggedDetections.length}
                  </span>
                )}
                {tab.id === 'add-camera' && customCameras.length > 0 && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/30 text-[8px] font-bold text-primary">
                    {customCameras.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        {activeTab === 'cameras' && (
          <div>
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-border/40 bg-muted/40 px-4 py-2.5">
              <Info className="h-3.5 w-3.5 text-primary flex-shrink-0" />
              <p className="font-mono text-[10px] text-muted-foreground">
                Click anywhere on a camera to zoom in · Click <span className="text-primary font-bold">green</span>/<span className="text-info font-bold">blue</span>/<span className="text-warning font-bold">yellow</span> detection boxes for AI analysis · Expand cameras for full PTZ controls
              </p>
            </div>
            <CameraGrid cameras={allCameras} />
          </div>
        )}
        {activeTab === 'add-camera' && (
          <AddCameraPanel
            onAddCamera={handleAddCamera}
            customCameras={customCameras}
            onRemoveCamera={handleRemoveCamera}
          />
        )}
        {activeTab === 'detections' && <DetectionLog detections={detections} />}
        {activeTab === 'watchlist' && <WatchlistPanel />}
        {activeTab === 'tracking' && <TrackingPanel />}
        {activeTab === 'live-map' && <LiveMapPanel />}
        {activeTab === 'phone-track' && <PhoneTrackPanel />}
        {activeTab === 'imei-track' && <ImeiTrackPanel />}
        {activeTab === 'proximity' && <ProximityScannerPanel />}
        {activeTab === 'device-intel' && <DeviceIntelPanel />}
        {activeTab === 'search' && <SearchPanel />}
        {activeTab === 'logs' && <DetectionLog detections={detections} />}
      </main>
    </div>
  );
};

export default Index;
