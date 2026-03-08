import { useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { StatsBar } from "@/components/dashboard/StatsBar";
import { CameraGrid } from "@/components/dashboard/CameraGrid";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { DetectionLog } from "@/components/dashboard/DetectionLog";
import { SearchPanel } from "@/components/dashboard/SearchPanel";
import { cameras, detections } from "@/data/mockData";
import { Camera, Eye, Search, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = 'cameras' | 'detections' | 'search' | 'logs';

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'cameras', label: 'Cameras', icon: Camera },
  { id: 'detections', label: 'Detections', icon: Eye },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('cameras');
  const flaggedDetections = detections.filter(d => d.isFlagged);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DashboardHeader />

      <main className="flex-1 space-y-4 p-4 lg:p-6">
        <AlertBanner alerts={detections} />
        <StatsBar />

        {/* Tabs */}
        <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all",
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
            </button>
          ))}
        </div>

        {activeTab === 'cameras' && (
          <div>
            <p className="mb-3 font-mono text-[10px] text-muted-foreground">
              🎯 Click on any <span className="text-primary">green box</span> (person), <span className="text-info">blue box</span> (vehicle), or <span className="text-warning">yellow box</span> (plate) on a camera to auto-analyze
            </p>
            <CameraGrid cameras={cameras} />
          </div>
        )}
        {activeTab === 'detections' && <DetectionLog detections={detections} />}
        {activeTab === 'search' && <SearchPanel />}
        {activeTab === 'logs' && <DetectionLog detections={detections} />}
      </main>
    </div>
  );
};

export default Index;
