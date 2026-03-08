import { useState } from "react";
import { Camera } from "@/data/mockData";
import { Plus, Wifi, Monitor, Trash2, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AddCameraPanelProps {
  onAddCamera: (camera: Camera) => void;
  customCameras: Camera[];
  onRemoveCamera: (id: string) => void;
}

type StreamType = Camera["streamType"];

const STREAM_TYPES: { value: StreamType; label: string }[] = [
  { value: "youtube", label: "YouTube / Embed" },
  { value: "iframe", label: "Web / IFRAME" },
  { value: "hls", label: "HLS Stream (.m3u8)" },
  { value: "image", label: "MJPEG / Image" },
];

export const AddCameraPanel = ({ onAddCamera, customCameras, onRemoveCamera }: AddCameraPanelProps) => {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [ip, setIp] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [streamType, setStreamType] = useState<StreamType>("youtube");
  const [country, setCountry] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !streamUrl.trim()) {
      toast.error("Camera name and stream URL are required");
      return;
    }

    // Auto-convert YouTube watch URLs to embed URLs
    let finalUrl = streamUrl.trim();
    if (streamType === "youtube") {
      const ytMatch = finalUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
      if (ytMatch) {
        finalUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1&controls=0&vq=hd2160&hd=1`;
      }
    }

    // For IP cameras with credentials, construct MJPEG/RTSP URL
    if (streamType === "image" && ip.trim() && !finalUrl.includes("://")) {
      const auth = username && password ? `${username}:${password}@` : "";
      finalUrl = `http://${auth}${ip.trim()}${finalUrl.startsWith("/") ? finalUrl : "/" + finalUrl}`;
    }

    const newCamera: Camera = {
      id: `custom-${Date.now()}`,
      name: name.trim().toUpperCase(),
      location: location.trim() || "Custom Location",
      country: country.trim() || "Custom",
      region: "Custom",
      status: "online",
      ip: ip.trim() || "0.0.0.0",
      lastFrame: new Date().toISOString(),
      detections: 0,
      streamUrl: finalUrl,
      streamType,
    };

    onAddCamera(newCamera);
    toast.success(`Camera "${newCamera.name}" added successfully`);

    // Reset
    setName("");
    setLocation("");
    setIp("");
    setStreamUrl("");
    setCountry("");
    setUsername("");
    setPassword("");
  };

  return (
    <div className="space-y-4">
      {/* Add Camera Form */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-4 w-4 text-primary" />
          <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">Add Camera</h3>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* Name */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Camera Name *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. CAM-OFFICE-01"
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Location */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Location</label>
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="e.g. Main Entrance, Building A"
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* IP Address */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">IP Address</label>
            <input
              value={ip}
              onChange={e => setIp(e.target.value)}
              placeholder="e.g. 192.168.1.100"
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Country */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Country</label>
            <input
              value={country}
              onChange={e => setCountry(e.target.value)}
              placeholder="e.g. Rwanda"
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Stream Type */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Stream Type</label>
            <select
              value={streamType}
              onChange={e => setStreamType(e.target.value as StreamType)}
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {STREAM_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Stream URL */}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Stream URL *</label>
            <input
              value={streamUrl}
              onChange={e => setStreamUrl(e.target.value)}
              placeholder={streamType === "youtube" ? "YouTube URL or embed URL" : streamType === "hls" ? "https://stream.example.com/live.m3u8" : "http://camera-ip/video"}
              className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Credentials for IP cameras */}
          {(streamType === "image" || streamType === "hls") && (
            <>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Username (optional)</label>
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Password (optional)</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </>
          )}

          {/* Submit */}
          <div className="md:col-span-2">
            <button
              type="submit"
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground transition-all hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Camera to Grid
            </button>
          </div>
        </form>
      </div>

      {/* Custom cameras list */}
      {customCameras.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Video className="h-4 w-4 text-primary" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">
              Your Custom Cameras ({customCameras.length})
            </h3>
          </div>
          <div className="space-y-2">
            {customCameras.map(cam => (
              <div key={cam.id} className="flex items-center justify-between rounded-md border border-border bg-muted/50 px-3 py-2">
                <div className="flex items-center gap-3">
                  <Monitor className="h-3.5 w-3.5 text-primary" />
                  <div>
                    <span className="font-mono text-xs font-bold text-foreground">{cam.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-muted-foreground">{cam.location}</span>
                  </div>
                  <span className="rounded-sm bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] text-primary">{cam.streamType.toUpperCase()}</span>
                  {cam.ip !== "0.0.0.0" && (
                    <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                      <Wifi className="h-3 w-3" /> {cam.ip}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onRemoveCamera(cam.id)}
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
