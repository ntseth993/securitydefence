import { useState } from "react";
import type { Camera } from "@/data/mockData";
import { Plus, Trash2, Video, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AddCameraPanelProps {
  onAddCamera: (camera: Camera) => void;
  customCameras: Camera[];
  onRemoveCamera: (id: string) => void;
}

type StreamType = Camera["streamType"];

const STREAM_TYPES: { value: StreamType; label: string }[] = [
  { value: "mp4", label: "MP4 Video (.mp4)" },
  { value: "youtube", label: "YouTube Embed" },
  { value: "iframe", label: "Web / Iframe" },
  { value: "hls", label: "HLS Stream (.m3u8)" },
  { value: "image", label: "Image Snapshot" },
];

export const AddCameraPanel = ({
  onAddCamera,
  customCameras,
  onRemoveCamera,
}: AddCameraPanelProps) => {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [streamType, setStreamType] = useState<StreamType>("youtube");
  const [country, setCountry] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !streamUrl.trim()) {
      toast.error("Camera name and stream URL are required");
      return;
    }

    let finalUrl = streamUrl.trim();
    if (streamType === "youtube") {
      const ytMatch = finalUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
      if (ytMatch) {
        finalUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1`;
      }
    }

    try {
      const parsed = new URL(finalUrl);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        toast.error("Stream URL must start with http:// or https://");
        return;
      }
    } catch {
      toast.error("Enter a valid stream URL (including https://)");
      return;
    }

    const newCamera: Camera = {
      id: `custom-${Date.now()}`,
      name: name.trim().toUpperCase(),
      location: location.trim() || "Custom Location",
      country: country.trim() || "Custom",
      region: "Custom",
      status: "online",
      source: "Custom Feed",
      isCustom: true,
      streamUrl: finalUrl,
      streamType,
    };

    onAddCamera(newCamera);
    toast.success(`Added camera ${newCamera.name}`);

    setName("");
    setLocation("");
    setStreamUrl("");
    setCountry("");
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-foreground">Add Custom Camera</h2>
          <p className="text-xs text-muted-foreground">
            Saved locally in your browser and displayed in the Cameras tab. Avoid embedding passwords directly inside camera URLs.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Camera name *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. CAM-GATE-01"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Location label</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. North entrance"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Country / region</label>
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. USA"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Stream type</label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {STREAM_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setStreamType(t.value)}
                  className={cn(
                    "h-9 rounded-md border px-2 text-[11px] font-medium transition-colors truncate",
                    streamType === t.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.label.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Stream URL *</label>
            <input
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="https://example.com/live/camera.mp4 or .m3u8 or YouTube URL"
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex justify-end pt-1 md:col-span-2">
            <button
              type="submit"
              className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add camera feed
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-4 py-3 text-xs font-semibold text-foreground">
          Custom Cameras ({customCameras.length})
        </div>

        {customCameras.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <Video className="mx-auto mb-2 h-7 w-7 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">No custom cameras added yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {customCameras.map((cam) => (
              <div
                key={cam.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {cam.location} <span className="font-mono text-xs text-muted-foreground">· {cam.name}</span>
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                    {cam.streamType.toUpperCase()} · {cam.streamUrl}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {cam.streamUrl && (
                    <a
                      href={cam.streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${cam.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveCamera(cam.id)}
                    aria-label={`Remove ${cam.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
