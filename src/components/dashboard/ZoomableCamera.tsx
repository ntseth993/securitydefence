import { useState, useRef, useCallback, useEffect } from "react";
import { Camera, DetectedObject, cameraDetections } from "@/data/mockData";
import { DetectionOverlay } from "./DetectionOverlay";
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import Hls from "hls.js";

interface ZoomableCameraProps {
  camera: Camera;
  onDetectionSelect: (det: DetectedObject) => void;
  isExpanded?: boolean;
  onSkipBack?: () => void;
  onSkipForward?: () => void;
}

export const ZoomableCamera = ({ camera, onDetectionSelect, isExpanded = false, onSkipBack, onSkipForward }: ZoomableCameraProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isZoomMode, setIsZoomMode] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const dets = cameraDetections[camera.id] || [];
  const maxZoom = 8;

  const clampPan = useCallback((x: number, y: number, z: number) => {
    const maxPan = ((z - 1) / z) * 50;
    return {
      x: Math.max(-maxPan, Math.min(maxPan, x)),
      y: Math.max(-maxPan, Math.min(maxPan, y)),
    };
  }, []);

  const handleContainerClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isZoomMode || isDragging) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    const newZoom = Math.min(zoom * 1.8, maxZoom);
    const newPan = clampPan(50 - clickX, 50 - clickY, newZoom);
    setZoom(newZoom);
    setPan(newPan);
  }, [isZoomMode, zoom, isDragging, clampPan]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.8 : 1.25;
    const newZoom = Math.max(1, Math.min(maxZoom, zoom * delta));
    setPan(clampPan(pan.x, pan.y, newZoom));
    setZoom(newZoom);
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

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const resetZoom = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className={cn(
          "relative h-full w-full overflow-hidden",
          isZoomMode && zoom <= 1 ? "cursor-zoom-in" : zoom > 1 ? "cursor-grab" : "cursor-default",
          isDragging && "cursor-grabbing"
        )}
        onClick={handleContainerClick}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.3s ease-out",
            imageRendering: zoom > 2 ? "auto" : undefined,
          }}
        >
          <HighQualityFeed camera={camera} requestHD={zoom > 1.5} isPaused={isPaused} />
          <DetectionOverlay detections={dets} onSelect={onDetectionSelect} />
        </div>
      </div>

      {/* Playback controls */}
      <div className="absolute bottom-2 left-1/2 z-30 -translate-x-1/2 flex items-center gap-1 rounded-md border border-border bg-background/90 p-1 backdrop-blur-sm">
        <button onClick={() => onSkipBack?.()} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Previous camera"><SkipBack className="h-3.5 w-3.5" /></button>
        <button onClick={() => setIsPaused(!isPaused)} className={cn("rounded p-1 transition-colors", isPaused ? "bg-destructive/20 text-destructive" : "text-muted-foreground hover:bg-muted hover:text-foreground")} title={isPaused ? "Resume" : "Pause"}>
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
        <button onClick={() => onSkipForward?.()} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Next camera"><SkipForward className="h-3.5 w-3.5" /></button>
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-2 right-2 z-30 flex items-center gap-1 rounded-md border border-border bg-background/90 p-1 backdrop-blur-sm">
        <button onClick={() => { const nz = Math.min(zoom * 1.5, maxZoom); setPan(clampPan(pan.x, pan.y, nz)); setZoom(nz); }} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><ZoomIn className="h-3.5 w-3.5" /></button>
        <button onClick={() => { const nz = Math.max(zoom / 1.5, 1); setPan(clampPan(pan.x, pan.y, nz)); setZoom(nz); }} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><ZoomOut className="h-3.5 w-3.5" /></button>
        <button onClick={resetZoom} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><RotateCcw className="h-3.5 w-3.5" /></button>
        <button onClick={() => setIsZoomMode(!isZoomMode)} className={cn("rounded p-1 transition-colors", isZoomMode ? "bg-primary/20 text-primary" : "text-muted-foreground hover:bg-muted")}><Crosshair className="h-3.5 w-3.5" /></button>
      </div>

      {zoom > 1 && (
        <div className="absolute left-2 bottom-2 z-30 rounded-md border border-primary/30 bg-background/90 px-2 py-1 font-mono text-[10px] text-primary backdrop-blur-sm">
          {zoom.toFixed(1)}x ZOOM • {zoom >= 4 ? "4K ENHANCE" : zoom >= 2 ? "HD ENHANCE" : "DIGITAL"}
        </div>
      )}

      {isExpanded && (
        <div className="absolute left-1/2 bottom-2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-md border border-border bg-background/90 px-3 py-1.5 backdrop-blur-sm">
            <ZoomOut className="h-3 w-3 text-muted-foreground" />
            <Slider value={[zoom]} onValueChange={([v]) => { setPan(clampPan(pan.x, pan.y, v)); setZoom(v); }} min={1} max={maxZoom} step={0.1} className="w-32" />
            <ZoomIn className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono text-[9px] text-foreground w-8">{zoom.toFixed(1)}x</span>
          </div>
        </div>
      )}
    </div>
  );
};

/** High-quality camera feed — supports YouTube embeds, HLS, iframes, and JPEG image feeds */
const HighQualityFeed = ({ camera, requestHD, isPaused = false }: { camera: Camera; requestHD: boolean; isPaused?: boolean }) => {
  if (camera.status === "offline" || !camera.streamUrl) {
    return <div className="flex h-full w-full items-center justify-center font-mono text-xs text-muted-foreground">NO SIGNAL</div>;
  }
  if (isPaused) {
    return <div className="flex h-full w-full items-center justify-center bg-muted font-mono text-xs text-muted-foreground"><Pause className="mr-2 h-5 w-5" /> FEED PAUSED</div>;
  }
  if (camera.streamType === "image") {
    return <RefreshingImageFeed src={camera.streamUrl} alt={camera.name} />;
  }
  if (camera.streamType === "youtube" || camera.streamType === "iframe") {
    let url = camera.streamUrl;
    if (camera.streamType === "youtube" && !url.includes("vq=")) {
      // Only force ultra-HD when zoomed in; default to medium quality for fast grid loading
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
  if (camera.streamType === "hls") {
    return <HlsPlayerHQ src={camera.streamUrl} requestHD={requestHD} />;
  }
  return <div className="flex h-full w-full items-center justify-center font-mono text-xs text-muted-foreground">UNSUPPORTED FEED</div>;
};

/** Auto-refreshing JPEG feed for traffic cameras and CCTV image endpoints */
const RefreshingImageFeed = ({ src, alt }: { src: string; alt: string }) => {
  const [imgSrc, setImgSrc] = useState(`${src}?t=${Date.now()}`);
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
    setImgSrc(`${src}?t=${Date.now()}`);
    const interval = setInterval(() => {
      setImgSrc(`${src}?t=${Date.now()}`);
    }, 8000);
    return () => clearInterval(interval);
  }, [src]);

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted font-mono text-xs text-muted-foreground">
        <span>FEED UNAVAILABLE</span>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt}
      className="h-full w-full object-cover"
      onError={() => setError(true)}
    />
  );
};

/** HLS player that requests highest available quality when zoomed */
const HlsPlayerHQ = ({ src, requestHD }: { src: string; requestHD: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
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
      const hls = new Hls({
        maxBufferLength: requestHD ? 30 : 10,
        maxMaxBufferLength: requestHD ? 60 : 20,
        capLevelToPlayerSize: !requestHD, // when HD requested, don't cap to player size
        startLevel: -1, // auto-select best
      });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) setFailed(true); });
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        // Force highest quality level when HD is requested
        if (requestHD && data.levels.length > 0) {
          hls.currentLevel = data.levels.length - 1;
        }
        video.play().catch(() => setFailed(true));
      });
      return () => { hls.destroy(); hlsRef.current = null; };
    }
    setFailed(true);
  }, [src]);

  // Dynamically switch quality when zoom changes
  useEffect(() => {
    const hls = hlsRef.current;
    if (!hls) return;
    if (requestHD) {
      // Force highest level
      hls.currentLevel = hls.levels.length - 1;
      hls.config.capLevelToPlayerSize = false;
    } else {
      // Auto-select
      hls.currentLevel = -1;
      hls.config.capLevelToPlayerSize = true;
    }
  }, [requestHD]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black/80 p-3 text-center">
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10">
          <span className="font-mono text-xs text-destructive">!</span>
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-destructive">STREAM RESTRICTED</p>
        <p className="font-mono text-[9px] text-muted-foreground">Geo-blocked or CDN offline</p>
      </div>
    );
  }

  return <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay style={{ imageRendering: "auto" }} />;
};
