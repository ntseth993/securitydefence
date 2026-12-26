import { Router, Request, Response } from "express";

const router = Router();

const ALLOWED_IMAGE_HOSTS = new Set([
  "s3-eu-west-1.amazonaws.com",
  "jamcams.tfl.gov.uk",
  "images.data.gov.sg",
  "tdcctv.data.one.gov.hk",
  "weathercam.digitraffic.fi",
  "webcams.nyctmc.org",
]);

interface SgCameraCache {
  fetchedAt: number;
  urls: Map<string, string>;
}

const sgCache: SgCameraCache = {
  fetchedAt: 0,
  urls: new Map(),
};

async function getSingaporeCameraUrl(cameraId: string): Promise<string | null> {
  const now = Date.now();
  if (now - sgCache.fetchedAt > 45_000 || !sgCache.urls.has(cameraId)) {
    try {
      const res = await fetch("https://api.data.gov.sg/v1/transport/traffic-images", {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items?: Array<{ cameras?: Array<{ camera_id: string; image: string }> }>;
        };
        const nextMap = new Map<string, string>();
        for (const cam of data.items?.[0]?.cameras ?? []) {
          if (cam.camera_id && cam.image) {
            nextMap.set(String(cam.camera_id), cam.image);
          }
        }
        sgCache.urls = nextMap;
        sgCache.fetchedAt = now;
      }
    } catch (err) {
      console.warn("[Cameras] Failed to refresh Singapore LTA feed:", err instanceof Error ? err.message : err);
    }
  }
  return sgCache.urls.get(cameraId) ?? null;
}

async function sendProxiedImage(targetUrl: string, res: Response) {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return res.status(400).json({ error: "Invalid image URL" });
  }

  if (parsed.protocol !== "https:" || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
    return res.status(403).json({ error: "Host not allowed" });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(10_000),
      headers: {
        "User-Agent": "SentinelVision/1.0",
        Accept: "image/jpeg,image/png,image/webp,image/*,*/*",
      },
    });

    if (!upstream.ok) {
      return res.status(502).json({ error: `Upstream returned ${upstream.status}` });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    const upstreamType = upstream.headers.get("content-type") || "";
    const contentType = upstreamType.startsWith("image/") ? upstreamType : "image/jpeg";

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=15");
    return res.send(buf);
  } catch (err) {
    console.warn("[Cameras] Proxy fetch error:", err instanceof Error ? err.message : err);
    return res.status(502).json({ error: "Camera image unreachable" });
  }
}

const ALLOWED_VIDEO_HOSTS = new Set([
  "s3-eu-west-1.amazonaws.com",
  "jamcams.tfl.gov.uk",
]);

function isAllowedVideoUrl(parsed: URL): boolean {
  if (parsed.protocol !== "https:" || !ALLOWED_VIDEO_HOSTS.has(parsed.hostname)) {
    return false;
  }
  if (parsed.hostname === "s3-eu-west-1.amazonaws.com") {
    return parsed.pathname.startsWith("/jamcams.tfl.gov.uk/") && parsed.pathname.endsWith(".mp4");
  }
  return parsed.pathname.endsWith(".mp4");
}

router.get("/video", async (req: Request, res: Response) => {
  const url = String(req.query.url || "");
  if (!url) {
    return res.status(400).json({ error: "Missing url query parameter" });
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return res.status(400).json({ error: "Invalid video URL" });
  }

  if (!isAllowedVideoUrl(parsed)) {
    return res.status(403).json({ error: "Video host or path not allowed" });
  }

  const upstreamHeaders: Record<string, string> = {
    "User-Agent": "SentinelVision/1.0",
    Accept: "video/mp4,*/*",
  };
  if (typeof req.headers.range === "string") {
    upstreamHeaders.Range = req.headers.range;
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(12_000),
      headers: upstreamHeaders,
    });

    if (!upstream.ok && upstream.status !== 206) {
      return res.status(502).json({ error: `Upstream returned ${upstream.status}` });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    const upstreamType = upstream.headers.get("content-type") || "";
    const contentType = upstreamType.startsWith("video/") ? upstreamType : "video/mp4";

    res.status(upstream.status);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");
    res.setHeader("Content-Length", String(buf.length));
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) {
      res.setHeader("Content-Range", contentRange);
    }
    res.setHeader("Cache-Control", "public, max-age=15");
    return res.send(buf);
  } catch (err) {
    console.warn("[Cameras] Video proxy error:", err instanceof Error ? err.message : err);
    return res.status(502).json({ error: "Camera video unreachable" });
  }
});

router.get("/image", async (req: Request, res: Response) => {
  const url = String(req.query.url || "");
  if (!url) {
    return res.status(400).json({ error: "Missing url query parameter" });
  }
  return sendProxiedImage(url, res);
});

router.get("/sg/:cameraId", async (req: Request, res: Response) => {
  const cameraId = String(req.params.cameraId || "").replace(/[^0-9]/g, "");
  if (!cameraId) {
    return res.status(400).json({ error: "Invalid Singapore camera ID" });
  }
  const latestUrl = await getSingaporeCameraUrl(cameraId);
  if (!latestUrl) {
    return res.status(404).json({ error: "Camera currently unavailable" });
  }
  return sendProxiedImage(latestUrl, res);
});

export default router;
