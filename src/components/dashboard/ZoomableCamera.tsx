import { useState, useRef, useCallback, useEffect } from "react";
import { Camera, DetectedObject, cameraDetections } from "@/data/mockData";
import { DetectionOverlay } from "./DetectionOverlay";
import { DetectionFilters } from "./CameraGrid";
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import Hls from "hls.js";

interface ZoomableCameraProps {
  camera:             Camera;
  onDetectionSelect:  (det: DetectedObject) => void;
  isExpanded?:        boolean;
  filters?:           DetectionFilters;
}

export const ZoomableCamera = ({
  camera,
  onDetectionSelect,
  isExpanded = false,
  filters,
}: ZoomableCameraProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom,       setZoom]       = useState(1);
  const [pan,        setPan]        = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart,  setDragStart]  = useState({ x: 0, y: 0 });
  const [panStart,   setPanStart]   = useState({ x: 0, y: 0 });
  const [isZoomMode, setIsZoomMode] = useState(true);
  const [isPaused,   setIsPaused]   = useState(false);

  const dets   = cameraDetections[camera.id] ?? [];
  const maxZoom = 8;

  const clampPan = useCallback((x: number, y: number, z: number) => {
    const m = ((z - 1) / z) * 50;
    return { x: Math.max(-m, Math.min(m, x)), y: Math.max(-m, Math.min(m, y)) };
  }, []);

  const handleContainerClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomMode || isDragging) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = ((e.clientX - rect.left) / rect.width) * 100;
    const cy = ((e.clientY - rect.top)  / rect.height) * 100;
    const nz = Math.min(zoom * 1.8, maxZoom);
    setZoom(nz);
    setPan(clampPan(50 - cx, 50 - cy, nz));
  }, [isZoomMode, zoom, isDragging, clampPan]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.8 : 1.25;
    const nz    = Math.max(1, Math.min(maxZoom, zoom * delta));
    setPan(clampPan(pan.x, pan.y, nz));
    setZoom(nz);
  }, [zoom, pan, clampPan]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setPanStart({ ...pan });
  }, [zoom, pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((e.clientX - dragStart.x) / rect.width) * 100;
    const dy = ((e.clientY - dragStart.y) / rect.height) * 100;
    setPan(clampPan(panStart.x + dx, panStart.y + dy, zoom));
  }, [isDragging, dragStart, panStart, zoom, clampPan]);

  const resetZoom = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  const zoomIn  = () => { const nz = Math.min(zoom * 1.5, maxZoom); setPan(clampPan(pan.x, pan.y, nz)); setZoom(nz); };
  const zoomOut = () => { const nz = Math.max(zoom / 1.5, 1); setPan(clampPan(pan.x, pan.y, nz)); setZoom(nz); };

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className={cn(
          "relative h-full w-full overflow-hidden",
          isZoomMode && zoom <= 1 ? "cursor-zoom-in" : zoom > 1 ? "cursor-grab" : "cursor-default",
          isDragging && "!cursor-grabbing"
        )}
        onClick={handleContainerClick}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform:       `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
            transformOrigin: "center center",
            transition:      isDragging ? "none" : "transform 0.25s ease-out",
          }}
        >
          <HighQualityFeed camera={camera} requestHD={zoom > 1.5} isPaused={isPaused} />
          <DetectionOverlay detections={dets} onSelect={onDetectionSelect} filters={filters} />
        </div>
      </div>

      {/* ── Floating controls (right side) ─────────── */}
      <div className="absolute right-2.5 top-1/2 z-30 -translate-y-1/2 flex flex-col gap-1">
        {/* Zoom in */}
        <CtrlBtn onClick={zoomIn}  title="Zoom in"><ZoomIn  className="h-3.5 w-3.5" /></CtrlBtn>
        {/* Zoom out */}
        <CtrlBtn onClick={zoomOut} title="Zoom out"><ZoomOut className="h-3.5 w-3.5" /></CtrlBtn>
        {/* Reset */}
        {zoom > 1 && <CtrlBtn onClick={resetZoom} title="Reset zoom"><RotateCcw className="h-3.5 w-3.5" /></CtrlBtn>}
        <div className="h-px w-full bg-border/40 my-0.5" />
        {/* Pause */}
        <CtrlBtn
          onClick={() => setIsPaused(!isPaused)}
          title={isPaused ? "Resume" : "Pause"}
          active={isPaused}
          danger={isPaused}
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </CtrlBtn>
        {/* Zoom mode */}
        <CtrlBtn
          onClick={() => setIsZoomMode(!isZoomMode)}
          title={isZoomMode ? "Zoom mode on (click to zoom)" : "Zoom mode off"}
          active={isZoomMode}
        >
          <Crosshair className="h-3.5 w-3.5" />
        </CtrlBtn>
      </div>

      {/* ── Zoom badge ─────────────────────────────── */}
      {zoom > 1 && (
        <div className="absolute left-2.5 top-2.5 z-30 flex items-center gap-1.5 rounded-lg border border-primary/30 bg-black/70 px-2.5 py-1 font-mono text-[9px] text-primary backdrop-blur-sm">
          <ZoomIn className="h-3 w-3" />
          <span className="font-bold tabular-nums">{zoom.toFixed(1)}×</span>
          <span className="opacity-60">{zoom >= 4 ? "4K" : zoom >= 2 ? "HD" : "DIG"}</span>
        </div>
      )}

      {/* ── Expanded slider ─────────────────────────── */}
      {isExpanded && (
        <div className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-black/80 px-4 py-2 backdrop-blur-sm">
            <ZoomOut className="h-3 w-3 text-muted-foreground" />
            <Slider
              value={[zoom]}
              onValueChange={([v]) => { setPan(clampPan(pan.x, pan.y, v)); setZoom(v); }}
              min={1} max={maxZoom} step={0.1}
              className="w-36"
            />
            <ZoomIn className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono text-[9px] text-foreground w-8 tabular-nums">{zoom.toFixed(1)}×</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Control button ─────────────────────────────────────────── */
const CtrlBtn = ({
  children, onClick, title, active, danger,
}: {
  children: React.ReactNode;
  onClick:  () => void;
  title?:   string;
  active?:  boolean;
  danger?:  boolean;
}) => (
  <button
    onClick={onClick}
    title={title}
    className={cn(
      "flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-sm transition-all",
      danger  ? "border-destructive/40 bg-destructive/20 text-destructive" :
      active  ? "border-primary/40 bg-primary/20 text-primary" :
                "border-border/60 bg-black/60 text-white/60 hover:border-primary/30 hover:bg-primary/15 hover:text-primary"
    )}
  >
    {children}
  </button>
);

/* ══ Feed types (unchanged logic, better error states) ════════ */
const HighQualityFeed = ({
  camera, requestHD, isPaused = false,
}: {
  camera: Camera; requestHD: boolean; isPaused?: boolean;
}) => {
  if (camera.status === "offline" || !camera.streamUrl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black font-mono text-xs text-muted-foreground">
        <div className="h-2 w-2 rounded-full bg-destructive" />
        <span className="uppercase tracking-widest text-[10px]">No Signal</span>
      </div>
    );
  }
  if (isPaused) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black/90 font-mono text-xs text-muted-foreground">
        <Pause className="h-8 w-8 opacity-40" />
        <span className="uppercase tracking-widest text-[10px]">Feed Paused</span>
      </div>
    );
  }
  if (camera.streamType === "image") return <RefreshingImageFeed src={camera.streamUrl} alt={camera.name} />;
  if (camera.streamType === "youtube" || camera.streamType === "iframe") {
    let url = camera.streamUrl;
    if (camera.streamType === "youtube" && !url.includes("vq=")) {
      const quality = requestHD ? "hd2160&hd=1&quality=2160" : "medium";
      url += (url.includes("?") ? "&" : "?") + "vq=" + quality;
    }
    return (
      <iframe
        src={url}
        title={camera.name}
        className="h-full w-full pointer-events-none"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        style={{ border: 0 }}
        loading="lazy"
      />
    );
  }
  if (camera.streamType === "hls") return <HlsPlayerHQ src={camera.streamUrl} requestHD={requestHD} />;
  return <div className="flex h-full w-full items-center justify-center font-mono text-xs text-muted-foreground">UNSUPPORTED FEED</div>;
};

const RefreshingImageFeed = ({ src, alt }: { src: string; alt: string }) => {
  const [imgSrc, setImgSrc] = useState(`${src}?t=${Date.now()}`);
  const [error,  setError]  = useState(false);

  useEffect(() => {
    setError(false);
    setImgSrc(`${src}?t=${Date.now()}`);
    const interval = setInterval(() => setImgSrc(`${src}?t=${Date.now()}`), 8000);
    return () => clearInterval(interval);
  }, [src]);

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black font-mono text-[10px] text-muted-foreground">
        <span className="uppercase tracking-widest">Feed Unavailable</span>
      </div>
    );
  }
  return <img src={imgSrc} alt={alt} className="h-full w-full object-cover" onError={() => setError(true)} />;
};

const HlsPlayerHQ = ({ src, requestHD }: { src: string; requestHD: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef   = useRef<Hls | null>(null);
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
      const hls = new Hls({ maxBufferLength: requestHD ? 30 : 10, maxMaxBufferLength: requestHD ? 60 : 20, capLevelToPlayerSize: !requestHD, startLevel: -1 });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) setFailed(true); });
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, d) => {
        if (requestHD && d.levels.length > 0) hls.currentLevel = d.levels.length - 1;
        video.play().catch(() => setFailed(true));
      });
      return () => { hls.destroy(); hlsRef.current = null; };
    }
    setFailed(true);
  }, [src]);

  useEffect(() => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (requestHD) { hls.currentLevel = hls.levels.length - 1; hls.config.capLevelToPlayerSize = false; }
    else           { hls.currentLevel = -1; hls.config.capLevelToPlayerSize = true; }
  }, [requestHD]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black p-3 text-center">
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10">
          <span className="font-mono text-xs text-destructive">!</span>
        </div>
        <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-destructive">Stream Restricted</p>
        <p className="font-mono text-[8px] text-muted-foreground">Geo-blocked or CDN offline</p>
      </div>
    );
  }
  return <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />;
};
