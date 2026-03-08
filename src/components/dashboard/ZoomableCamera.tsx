import { useState, useRef, useCallback, useEffect } from "react";
import { Camera, DetectedObject, cameraDetections } from "@/data/mockData";
import { DetectionOverlay } from "./DetectionOverlay";
import { ZoomIn, ZoomOut, RotateCcw, Move, Crosshair } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import Hls from "hls.js";

interface ZoomableCameraProps {
  camera: Camera;
  onDetectionSelect: (det: DetectedObject) => void;
  isExpanded?: boolean;
}

export const ZoomableCamera = ({ camera, onDetectionSelect, isExpanded = false }: ZoomableCameraProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isZoomMode, setIsZoomMode] = useState(true);

  const dets = cameraDetections[camera.id] || [];
  const maxZoom = 8;
  const minZoom = 1;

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
    const newZoom = Math.max(minZoom, Math.min(maxZoom, zoom * delta));
    const newPan = clampPan(pan.x, pan.y, newZoom);
    setZoom(newZoom);
    setPan(newPan);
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

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const zoomIn = () => {
    const newZoom = Math.min(zoom * 1.5, maxZoom);
    setPan(clampPan(pan.x, pan.y, newZoom));
    setZoom(newZoom);
  };

  const zoomOut = () => {
    const newZoom = Math.max(zoom / 1.5, minZoom);
    const newPan = clampPan(pan.x, pan.y, newZoom);
    setZoom(newZoom);
    setPan(newPan);
  };

  return (
    <div className="relative h-full w-full">
      {/* Zoom viewport */}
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
          className="h-full w-full transition-transform duration-300 ease-out"
          style={{
            transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
            transformOrigin: "center center",
          }}
        >
          <CameraFeedInner camera={camera} />
          <DetectionOverlay detections={dets} onSelect={onDetectionSelect} />
        </div>
      </div>

      {/* Zoom controls overlay */}
      <div className="absolute bottom-2 right-2 z-30 flex flex-col gap-1">
        <div className="flex items-center gap-1 rounded-md border border-border bg-background/90 p-1 backdrop-blur-sm">
          <button onClick={zoomIn} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Zoom in">
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button onClick={zoomOut} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Zoom out">
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button onClick={resetZoom} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Reset">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setIsZoomMode(!isZoomMode)}
            className={cn("rounded p-1 transition-colors", isZoomMode ? "bg-primary/20 text-primary" : "text-muted-foreground hover:bg-muted")}
            title={isZoomMode ? "Click-to-zoom ON" : "Click-to-zoom OFF"}
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Zoom level indicator */}
      {zoom > 1 && (
        <div className="absolute left-2 bottom-2 z-30 rounded-md border border-primary/30 bg-background/90 px-2 py-1 font-mono text-[10px] text-primary backdrop-blur-sm">
          {zoom.toFixed(1)}x ZOOM
        </div>
      )}

      {/* Zoom slider for expanded mode */}
      {isExpanded && (
        <div className="absolute left-1/2 bottom-2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-md border border-border bg-background/90 px-3 py-1.5 backdrop-blur-sm">
            <ZoomOut className="h-3 w-3 text-muted-foreground" />
            <Slider
              value={[zoom]}
              onValueChange={([v]) => {
                const newPan = clampPan(pan.x, pan.y, v);
                setZoom(v);
                setPan(newPan);
              }}
              min={1}
              max={maxZoom}
              step={0.1}
              className="w-32"
            />
            <ZoomIn className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono text-[9px] text-foreground w-8">{zoom.toFixed(1)}x</span>
          </div>
        </div>
      )}
    </div>
  );
};

const CameraFeedInner = ({ camera }: { camera: Camera }) => {
  if (camera.status === "offline" || !camera.streamUrl) {
    return <div className="flex h-full w-full items-center justify-center font-mono text-xs text-muted-foreground">NO SIGNAL</div>;
  }
  if (camera.streamType === "hls") {
    return <HlsPlayerInner src={camera.streamUrl} />;
  }
  return (
    <iframe src={camera.streamUrl} title={`${camera.name}`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ border: 0 }} />
  );
};

const HlsPlayerInner = ({ src }: { src: string }) => {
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
      </div>
    );
  }

  return <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />;
};
