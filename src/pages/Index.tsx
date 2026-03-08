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
import { cameras as defaultCameras, detections, Camera } from "@/data/mockData";
import { Camera as CameraIcon, Eye, Search, FileText, Shield, Crosshair, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = 'cameras' | 'detections' | 'watchlist' | 'search' | 'tracking' | 'logs' | 'add-camera';

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'cameras', label: 'Cameras', icon: CameraIcon },
  { id: 'add-camera', label: 'Add Camera', icon: PlusCircle },
  { id: 'detections', label: 'Detections', icon: Eye },
  { id: 'watchlist', label: 'Watchlist', icon: Shield },
  { id: 'tracking', label: 'Tracking', icon: Crosshair },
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
        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all whitespace-nowrap",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
              {tab.id === 'detections' && flaggedDetections.length > 0 && (
                <span className="ml-1 rounded-full bg-alert px-1.5 py-0.5 text-[9px] text-alert-foreground">
                  {flaggedDetections.length}
                </span>
              )}
              {tab.id === 'add-camera' && customCameras.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] text-primary">
                  {customCameras.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'cameras' && (
          <div>
            <p className="mb-3 font-mono text-[10px] text-muted-foreground">
              🔍 Click anywhere on a camera to zoom in • Click <span className="text-primary">green</span>/<span className="text-info">blue</span>/<span className="text-warning">yellow</span> boxes for AI analysis • Expand cameras for full PTZ controls
            </p>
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
        {activeTab === 'search' && <SearchPanel />}
        {activeTab === 'logs' && <DetectionLog detections={detections} />}
      </main>
    </div>
  );
};

export default Index;
