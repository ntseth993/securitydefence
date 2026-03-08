import { useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { StatsBar } from "@/components/dashboard/StatsBar";
import { CameraGrid } from "@/components/dashboard/CameraGrid";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { DetectionLog } from "@/components/dashboard/DetectionLog";
import { SearchPanel } from "@/components/dashboard/SearchPanel";
import { FaceAnalysisPanel } from "@/components/dashboard/FaceAnalysisPanel";
import { cameras, detections, Detection } from "@/data/mockData";
import { Camera, Eye, Search, FileText, Brain } from "lucide-react";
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
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);

  const flaggedDetections = detections.filter(d => d.isFlagged);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DashboardHeader />

      <main className="flex-1 space-y-4 p-4 lg:p-6">
        <AlertBanner alerts={detections} />
        <StatsBar />

        {/* Quick AI Analysis Buttons */}
        <div className="rounded-lg border border-info/20 bg-info/5 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="h-4 w-4 text-info" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-info">AI Face Analysis — Click a detection to analyze</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {detections.filter(d => d.matched).map(d => (
              <button
                key={d.id}
                onClick={() => setSelectedDetection(d)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-[10px] transition-all hover:border-info/40",
                  d.isFlagged
                    ? "border-alert/30 bg-alert/10 text-alert hover:bg-alert/20"
                    : "border-border bg-card text-secondary-foreground hover:bg-muted"
                )}
              >
                <Brain className="h-3 w-3" />
                {d.personName} — {d.confidence}%
              </button>
            ))}
          </div>
        </div>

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

        {activeTab === 'cameras' && <CameraGrid cameras={cameras} />}
        {activeTab === 'detections' && <DetectionLog detections={detections} />}
        {activeTab === 'search' && <SearchPanel />}
        {activeTab === 'logs' && <DetectionLog detections={detections} />}
      </main>

      {/* AI Analysis Panel */}
      <FaceAnalysisPanel
        detection={selectedDetection}
        onClose={() => setSelectedDetection(null)}
      />
    </div>
  );
};

export default Index;
