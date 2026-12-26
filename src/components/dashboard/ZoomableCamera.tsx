import { useState, useRef, useCallback, useEffect } from "react";
import type { Camera } from "@/data/mockData";
import { ZoomIn, ZoomOut, RotateCcw, MousePointer, Pause, Play, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import Hls from "hls.js";

interface ZoomableCameraProps {
  camera: Camera;
  isExpanded?: boolean;
}

export const ZoomableCamera = ({
  camera,
  isExpanded = false,
}: ZoomableCameraProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [interactive, setInteractive] = useState(camera.streamType === "youtube" || camera.streamType === "iframe");
  const [isPaused, setIsPaused] = useState(false);

  const maxZoom = 6;
  const isIframe = camera.streamType === "youtube" || camera.streamType === "iframe";

  const clampPan = useCallback((x: number, y: number, z: number) => {
    const m = ((z - 1) / z) * 50;
    return { x: Math.max(-m, Math.min(m, x)), y: Math.max(-m, Math.min(m, y)) };
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (interactive && isIframe) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.85 : 1.2;
      const nz = Math.max(1, Math.min(maxZoom, zoom * delta));
      setPan(clampPan(pan.x, pan.y, nz));
      setZoom(nz);
    },
    [zoom, pan, clampPan, interactive, isIframe]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (zoom <= 1 || (interactive && isIframe)) return;
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setPanStart({ ...pan });
    },
    [zoom, pan, interactive, isIframe]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = ((e.clientX - dragStart.x) / rect.width) * 100;
      const dy = ((e.clientY - dragStart.y) / rect.height) * 100;
      setPan(clampPan(panStart.x + dx, panStart.y + dy, zoom));
    },
    [isDragging, dragStart, panStart, zoom, clampPan]
  );

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const zoomIn = () => {
    const nz = Math.min(zoom * 1.4, maxZoom);
    setPan(clampPan(pan.x, pan.y, nz));
    setZoom(nz);
  };

  const zoomOut = () => {
    const nz = Math.max(zoom / 1.4, 1);
    setPan(clampPan(pan.x, pan.y, nz));
    setZoom(nz);
  };

  return (
    <div className="relative h-full w-full bg-black">
      <div
        ref={containerRef}
        className={cn(
          "relative h-full w-full overflow-hidden",
          !interactive && zoom > 1 ? "cursor-grab" : "cursor-default",
          isDragging && "!cursor-grabbing"
        )}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.2s ease-out",
          }}
        >
          <FeedSurface
            camera={camera}
            isPaused={isPaused}
            pointerEvents={interactive || !isIframe}
          />
        </div>
      </div>

      <div className="absolute right-2.5 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-1">
        <CtrlBtn onClick={zoomIn} title="Zoom in">
          <ZoomIn className="h-3.5 w-3.5" />
        </CtrlBtn>
        <CtrlBtn onClick={zoomOut} title="Zoom out">
          <ZoomOut className="h-3.5 w-3.5" />
        </CtrlBtn>
        {zoom > 1 && (
          <CtrlBtn onClick={resetZoom} title="Reset zoom">
            <RotateCcw className="h-3.5 w-3.5" />
          </CtrlBtn>
        )}
        <div className="my-0.5 h-px w-full bg-border/60" />
        <CtrlBtn
          onClick={() => setIsPaused((p) => !p)}
          title={isPaused ? "Resume feed" : "Pause feed"}
          active={isPaused}
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </CtrlBtn>
        {isIframe && (
          <CtrlBtn
            onClick={() => setInteractive((v) => !v)}
            title={interactive ? "Disable player clicks to pan/zoom" : "Enable player controls"}
            active={interactive}
          >
            <MousePointer className="h-3.5 w-3.5" />
          </CtrlBtn>
        )}
        {(camera.sourceUrl || camera.streamUrl) && (
          <a
            href={camera.sourceUrl || camera.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open source feed in new tab"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-border/80 bg-black/75 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {zoom > 1 && (
        <div className="absolute left-3 top-3 z-30 rounded-md border border-border bg-black/80 px-2.5 py-1 font-mono text-xs text-foreground tabular-nums">
          {zoom.toFixed(1)}×
        </div>
      )}

      {isExpanded && (
        <div className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2.5 rounded-md border border-border bg-black/85 px-3.5 py-2">
            <ZoomOut className="h-3.5 w-3.5 text-muted-foreground" />
            <Slider
              value={[zoom]}
              onValueChange={([v]) => {
                setPan(clampPan(pan.x, pan.y, v));
                setZoom(v);
              }}
              min={1}
              max={maxZoom}
              step={0.1}
              className="w-36"
            />
            <ZoomIn className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="w-9 font-mono text-xs text-foreground tabular-nums">
              {zoom.toFixed(1)}×
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

const CtrlBtn = ({
  children,
  onClick,
  title,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
  active?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className={cn(
      "flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border/80 bg-black/75 text-foreground/80 hover:bg-muted hover:text-foreground"
    )}
  >
    {children}
  </button>
);

export const FeedSurface = ({
  camera,
  isPaused = false,
  pointerEvents = true,
  onStatusChange,
}: {
  camera: Camera;
  isPaused?: boolean;
  pointerEvents?: boolean;
  onStatusChange?: (status: "loading" | "live" | "error") => void;
}) => {
  if (camera.status === "offline" || !camera.streamUrl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-background text-xs text-muted-foreground">
        <span>No stream URL configured</span>
      </div>
    );
  }
  if (isPaused) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-background text-xs text-muted-foreground">
        <Pause className="h-6 w-6 opacity-60" />
        <span>Feed paused</span>
      </div>
    );
  }
  if (camera.streamType === "mp4") {
    return (
      <LiveMp4Player
        src={camera.streamUrl}
        poster={camera.posterUrl}
        alt={camera.name}
        onStatusChange={onStatusChange}
      />
    );
  }
  if (camera.streamType === "image") {
    return <RefreshingImageFeed src={camera.streamUrl} alt={camera.name} onStatusChange={onStatusChange} />;
  }
  if (camera.streamType === "youtube" || camera.streamType === "iframe") {
    return (
      <iframe
        src={camera.streamUrl}
        title={camera.name}
        className={cn("h-full w-full border-0", !pointerEvents && "pointer-events-none")}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
        onLoad={() => onStatusChange?.("live")}
      />
    );
  }
  if (camera.streamType === "hls") {
    return <HlsPlayer src={camera.streamUrl} onStatusChange={onStatusChange} />;
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-background text-xs text-muted-foreground">
      Unsupported stream type
    </div>
  );
};

const LiveMp4Player = ({
  src,
  poster,
  alt,
  onStatusChange,
}: {
  src: string;
  poster?: string;
  alt: string;
  onStatusChange?: (status: "loading" | "live" | "error") => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  const lastFetchedRef = useRef<number>(0);
  const [videoSrc, setVideoSrc] = useState<string>("");
  const [hasPlayed, setHasPlayed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const isProxied = src.startsWith("/api/cameras/video");

  const fetchFreshClip = useCallback(
    async (signal?: AbortSignal) => {
      if (!isProxied) {
        lastFetchedRef.current = Date.now();
        setVideoSrc(src);
        return true;
      }
      const sep = src.includes("?") ? "&" : "?";
      try {
        const res = await fetch(`${src}${sep}t=${Date.now()}`, { signal });
        if (!res.ok) return false;
        const blob = await res.blob();
        if (signal?.aborted) return false;
        const nextUrl = URL.createObjectURL(blob);
        const prevUrl = blobUrlRef.current;
        blobUrlRef.current = nextUrl;
        lastFetchedRef.current = Date.now();
        setVideoSrc(nextUrl);
        if (prevUrl) {
          setTimeout(() => URL.revokeObjectURL(prevUrl), 500);
        }
        return true;
      } catch {
        return false;
      }
    },
    [src, isProxied]
  );

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setHasPlayed(false);
    onStatusChange?.("loading");

    if (!isProxied) {
      lastFetchedRef.current = Date.now();
      setVideoSrc(src);
    } else {
      fetchFreshClip(controller.signal).then((ok) => {
        if (!ok && !controller.signal.aborted) {
          setFailed(true);
          onStatusChange?.("error");
        }
      });
    }

    return () => {
      controller.abort();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [src, isProxied, retryTick, fetchFreshClip, onStatusChange]);

  const handleEnded = useCallback(() => {
    const video = videoRef.current;
    const elapsed = Date.now() - lastFetchedRef.current;
    if (isProxied && elapsed >= 20_000) {
      fetchFreshClip().then((ok) => {
        if (!ok && video) {
          video.currentTime = 0;
          video.play().catch(() => {});
        }
      });
      return;
    }
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  }, [isProxied, fetchFreshClip]);

  if (failed && !hasPlayed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-background px-4 text-center text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Video unavailable</span>
        <span>Live MP4 camera feed did not respond.</span>
        <button
          type="button"
          onClick={() => setRetryTick((t) => t + 1)}
          className="mt-1 rounded-md border border-border bg-card px-3 py-1 text-xs font-medium text-foreground hover:bg-muted"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black">
      {!hasPlayed && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 text-xs text-muted-foreground">
          Loading video…
        </div>
      )}
      <video
        ref={videoRef}
        src={videoSrc || undefined}
        poster={poster}
        aria-label={alt}
        muted
        playsInline
        autoPlay
        preload="auto"
        className="h-full w-full object-cover"
        onLoadedData={() => {
          setHasPlayed(true);
          setFailed(false);
          onStatusChange?.("live");
          videoRef.current?.play().catch(() => {});
        }}
        onEnded={handleEnded}
        onError={() => {
          if (!hasPlayed && videoSrc) {
            setFailed(true);
            onStatusChange?.("error");
          }
        }}
      />
    </div>
  );
};

const RefreshingImageFeed = ({
  src,
  alt,
  onStatusChange,
}: {
  src: string;
  alt: string;
  onStatusChange?: (status: "loading" | "live" | "error") => void;
}) => {
  const buildUrl = useCallback((base: string) => {
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}t=${Date.now()}`;
  }, []);

  const [imgSrc, setImgSrc] = useState(() => buildUrl(src));
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
    setHasLoadedOnce(false);
    onStatusChange?.("loading");
    setImgSrc(buildUrl(src));
    const interval = setInterval(() => {
      setImgSrc(buildUrl(src));
    }, 20_000);
    return () => clearInterval(interval);
  }, [src, buildUrl, onStatusChange]);

  const handleRetry = () => {
    setError(false);
    onStatusChange?.("loading");
    setImgSrc(buildUrl(src));
  };

  if (error && !hasLoadedOnce) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-background px-4 text-center text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Feed unavailable</span>
        <span>Remote image host did not respond.</span>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-1 rounded-md border border-border bg-card px-3 py-1 text-xs font-medium text-foreground hover:bg-muted"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black">
      {!hasLoadedOnce && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/20 text-xs text-muted-foreground">
          Loading feed…
        </div>
      )}
      <img
        src={imgSrc}
        alt={alt}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-200",
          hasLoadedOnce ? "opacity-100" : "opacity-0"
        )}
        onLoad={() => {
          setHasLoadedOnce(true);
          setError(false);
          onStatusChange?.("live");
        }}
        onError={() => {
          if (!hasLoadedOnce) {
            setError(true);
            onStatusChange?.("error");
          }
        }}
      />
    </div>
  );
};

const HlsPlayer = ({
  src,
  onStatusChange,
}: {
  src: string;
  onStatusChange?: (status: "loading" | "live" | "error") => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setFailed(false);
    onStatusChange?.("loading");

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      video
        .play()
        .then(() => onStatusChange?.("live"))
        .catch(() => {
          setFailed(true);
          onStatusChange?.("error");
        });
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({ maxBufferLength: 15, startLevel: -1 });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_e, d) => {
        if (d.fatal) {
          setFailed(true);
          onStatusChange?.("error");
        }
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video
          .play()
          .then(() => onStatusChange?.("live"))
          .catch(() => {
            setFailed(true);
            onStatusChange?.("error");
          });
      });
      return () => hls.destroy();
    }

    setFailed(true);
    onStatusChange?.("error");
  }, [src, onStatusChange]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-background px-4 text-center text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Stream unavailable</span>
        <span>HLS stream is offline, geo-restricted, or blocked by CORS.</span>
      </div>
    );
  }

  return <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay controls />;
};
