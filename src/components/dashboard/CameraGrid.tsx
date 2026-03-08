import { Camera, DetectedObject, cameraDetections } from "@/data/mockData";
import { StatusBadge } from "./StatusBadge";
import { MapPin, Activity, Maximize2, ExternalLink, Filter } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DetectionOverlay } from "./DetectionOverlay";
import { ObjectAnalysisPanel } from "./ObjectAnalysisPanel";
import Hls from "hls.js";
import { cn } from "@/lib/utils";

interface CameraGridProps {
  cameras: Camera[];
}

export const CameraGrid = ({ cameras }: CameraGridProps) => {
  const [expandedCam, setExpandedCam] = useState<string | null>(null);
  const [selectedObject, setSelectedObject] = useState<DetectedObject | null>(null);
  const [selectedCamLocation, setSelectedCamLocation] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("all");

  const regions = [...new Set(cameras.map(c => c.country))];
  const filtered = regionFilter === "all" ? cameras : cameras.filter(c => c.country === regionFilter);

  const handleDetectionSelect = (det: DetectedObject, cam: Camera) => {
    setSelectedObject(det);
    setSelectedCamLocation(cam.location);
  };

  return (
    <>
      {/* Region filter */}
      <div className="flex items-center gap-2 mb-3">
        <Filter className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Region:</span>
        <button onClick={() => setRegionFilter("all")} className={cn("rounded-md border px-2.5 py-1 font-mono text-[10px] transition-all", regionFilter === "all" ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:bg-muted")}>
          All ({cameras.length})
        </button>
        {regions.map(r => {
          const count = cameras.filter(c => c.country === r).length;
          return (
            <button key={r} onClick={() => setRegionFilter(r)} className={cn("rounded-md border px-2.5 py-1 font-mono text-[10px] transition-all", regionFilter === r ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:bg-muted")}>
              {r} ({count})
            </button>
          );
        })}
      </div>

      {/* Expanded camera modal */}
      {expandedCam && (() => {
        const cam = cameras.find(c => c.id === expandedCam);
        if (!cam) return null;
        const dets = cameraDetections[cam.id] || [];
        return (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/90 backdrop-blur-sm" onClick={() => setExpandedCam(null)}>
            <div className="relative w-full max-w-5xl px-4" onClick={e => e.stopPropagation()}>
              <div className="overflow-hidden rounded-lg border border-primary/40 glow-green">
                <div className="relative aspect-video w-full bg-muted">
                  <CameraFeed camera={cam} />
                  <DetectionOverlay detections={dets} onSelect={(d) => handleDetectionSelect(d, cam)} />
                </div>
                <div className="flex items-center justify-between border-t border-border bg-card px-4 py-2">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={cam.status} />
                    <span className="font-mono text-sm font-bold text-foreground">{cam.name}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> {cam.location}</span>
                    <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">{cam.country}</span>
                  </div>
                  <button onClick={() => setExpandedCam(null)} className="rounded-md border border-border bg-muted px-3 py-1 font-mono text-xs text-foreground hover:bg-secondary">CLOSE</button>
                </div>
              </div>
              <p className="mt-2 text-center font-mono text-[10px] text-muted-foreground">Click on any detected object (green=person, blue=vehicle, yellow=plate) for AI analysis</p>
            </div>
          </div>
        );
      })()}

      {/* Camera grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((cam) => {
          const dets = cameraDetections[cam.id] || [];
          return (
            <div key={cam.id} className="group relative overflow-hidden rounded-lg border border-border bg-card transition-all hover:border-primary/40 hover:glow-green">
              <div className="relative aspect-video bg-muted">
                <CameraFeed camera={cam} />
                <DetectionOverlay detections={dets} onSelect={(d) => handleDetectionSelect(d, cam)} />
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-2 top-2 pointer-events-auto"><StatusBadge status={cam.status} /></div>
                  <div className="absolute right-2 top-2 flex items-center gap-1">
                    <span className="rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-foreground backdrop-blur-sm">{cam.name}</span>
                    <button onClick={() => setExpandedCam(cam.id)} className="pointer-events-auto rounded-sm bg-background/80 p-1 text-muted-foreground backdrop-blur-sm transition-colors hover:text-primary"><Maximize2 className="h-3 w-3" /></button>
                  </div>
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                    <span className="rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground backdrop-blur-sm">{cam.country}</span>
                    <span className="rounded-sm bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-primary backdrop-blur-sm"><Activity className="mr-1 inline h-3 w-3" />{cam.detections} det.</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-border px-3 py-2">
                <MapPin className="h-3 w-3 text-muted-foreground" />
                <span className="truncate text-xs text-secondary-foreground">{cam.location}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Analysis Panel */}
      <ObjectAnalysisPanel
        object={selectedObject}
        cameraLocation={selectedCamLocation}
        onClose={() => setSelectedObject(null)}
      />
    </>
  );
};

const LazyCamera = ({ camera }: { camera: Camera }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { rootMargin: '200px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {visible ? <CameraFeed camera={camera} /> : (
        <div className="flex h-full w-full items-center justify-center bg-muted font-mono text-[10px] text-muted-foreground">Loading feed...</div>
      )}
    </div>
  );
};

const CameraFeed = ({ camera }: { camera: Camera }) => {
  if (camera.status === "offline" || !camera.streamUrl) {
    return <div className="flex h-full w-full items-center justify-center font-mono text-xs text-muted-foreground">NO SIGNAL</div>;
  }
  if (camera.streamType === "hls") {
    return <HlsPlayer src={camera.streamUrl} />;
  }
  return (
    <iframe src={camera.streamUrl} title={`${camera.name} - ${camera.location}`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ border: 0 }} />
  );
};

const HlsPlayer = ({ src }: { src: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setFailed(false);

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      video.play().catch(() => setFailed(true));
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({ maxBufferLength: 10, maxMaxBufferLength: 20 });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, () => setFailed(true));
      hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => setFailed(true)); });
      return () => hls.destroy();
    }

    setFailed(true);
  }, [src]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted p-3 text-center">
        <p className="font-mono text-xs text-muted-foreground">Feed temporarily unavailable</p>
        <a href="https://www.earthcam.com/usa/newyork/timessquare/?cam=tsrobo1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 font-mono text-[10px] text-foreground hover:bg-secondary">
          Open live source <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    );
  }

  return <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay controls />;
};
