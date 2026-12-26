import { Router, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { db } from "../db.js";
import { detections } from "../../shared/schema.js";
import { eq, and, desc } from "drizzle-orm";

const router = Router();

export type EventCategory =
  | "sighting"
  | "phone_lookup"
  | "imei_lookup"
  | "bluetooth_scan"
  | "watchlist"
  | "camera"
  | "observation";

export interface DetectionApi {
  id: string;
  user_id: string;
  person_id: string | null;
  camera_id: string;
  camera_name: string;
  camera_location: string;
  detection_type: EventCategory | string;
  label: string | null;
  confidence: number;
  lat: number | null;
  lng: number | null;
  plate_number: string | null;
  vehicle_type: string | null;
  vehicle_color: string | null;
  is_flagged: boolean;
  matched: boolean;
  created_at: Date;
}

const memoryDetections = new Map<string, DetectionApi>();

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
};

router.use(requireAuth);

const toApi = (d: typeof detections.$inferSelect): DetectionApi => ({
  id: d.id,
  user_id: d.userId,
  person_id: d.personId,
  camera_id: d.cameraId,
  camera_name: d.cameraName,
  camera_location: d.cameraLocation,
  detection_type: d.detectionType,
  label: d.label,
  confidence: d.confidence,
  lat: d.bboxX ?? null,
  lng: d.bboxY ?? null,
  plate_number: d.plateNumber,
  vehicle_type: d.vehicleType,
  vehicle_color: d.vehicleColor,
  is_flagged: d.isFlagged,
  matched: d.matched,
  created_at: d.createdAt,
});

router.get("/", async (req: Request, res: Response) => {
  const userId = req.session.userId!;
  if (!db) {
    const items = Array.from(memoryDetections.values())
      .filter((d) => d.user_id === userId)
      .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
    return res.json(items);
  }

  try {
    const result = await db
      .select()
      .from(detections)
      .where(eq(detections.userId, userId))
      .orderBy(desc(detections.createdAt));
    return res.json(result.map(toApi));
  } catch (err) {
    console.error("Get detections error:", err);
    return res.status(500).json({ error: "Failed to load event records" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  const userId = req.session.userId!;
  const body = req.body as {
    person_id?: string | null;
    camera_id?: string;
    camera_name?: string;
    camera_location?: string;
    detection_type?: string;
    label?: string | null;
    confidence?: number;
    lat?: number | null;
    lng?: number | null;
    plate_number?: string | null;
    vehicle_type?: string | null;
    vehicle_color?: string | null;
    is_flagged?: boolean;
    matched?: boolean;
  };

  const cameraId = (body.camera_id ?? "system").toString().trim().slice(0, 100);
  const cameraName = (body.camera_name ?? "Manual Entry").toString().trim().slice(0, 160);
  const cameraLocation = (body.camera_location ?? "Unspecified location").toString().trim().slice(0, 240);
  const detectionType = (body.detection_type ?? "observation").toString().trim().slice(0, 60);
  const label = body.label ? String(body.label).trim().slice(0, 500) : null;
  const confidence = Number.isFinite(Number(body.confidence))
    ? Math.max(0, Math.min(100, Number(body.confidence)))
    : 0;
  const lat = body.lat !== null && body.lat !== undefined && Number.isFinite(Number(body.lat))
    ? Number(body.lat)
    : null;
  const lng = body.lng !== null && body.lng !== undefined && Number.isFinite(Number(body.lng))
    ? Number(body.lng)
    : null;

  if (!cameraName) {
    return res.status(400).json({ error: "Event source name is required" });
  }

  if (!db) {
    const record: DetectionApi = {
      id: crypto.randomUUID(),
      user_id: userId,
      person_id: body.person_id || null,
      camera_id: cameraId,
      camera_name: cameraName,
      camera_location: cameraLocation,
      detection_type: detectionType,
      label,
      confidence,
      lat,
      lng,
      plate_number: body.plate_number || null,
      vehicle_type: body.vehicle_type || null,
      vehicle_color: body.vehicle_color || null,
      is_flagged: Boolean(body.is_flagged),
      matched: Boolean(body.matched),
      created_at: new Date(),
    };
    memoryDetections.set(record.id, record);
    return res.status(201).json(record);
  }

  try {
    const [created] = await db
      .insert(detections)
      .values({
        userId,
        personId: body.person_id || null,
        cameraId,
        cameraName,
        cameraLocation,
        detectionType,
        label,
        confidence,
        bboxX: lat,
        bboxY: lng,
        plateNumber: body.plate_number || null,
        vehicleType: body.vehicle_type || null,
        vehicleColor: body.vehicle_color || null,
        isFlagged: Boolean(body.is_flagged),
        matched: Boolean(body.matched),
      })
      .returning();
    return res.status(201).json(toApi(created));
  } catch (err) {
    console.error("Create detection error:", err);
    return res.status(500).json({ error: "Failed to save event record" });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const userId = req.session.userId!;

  if (!db) {
    const existing = memoryDetections.get(id);
    if (existing && existing.user_id === userId) {
      memoryDetections.delete(id);
    }
    return res.json({ success: true });
  }

  try {
    await db
      .delete(detections)
      .where(and(eq(detections.id, id), eq(detections.userId, userId)));
    return res.json({ success: true });
  } catch (err) {
    console.error("Delete detection error:", err);
    return res.status(500).json({ error: "Failed to delete event record" });
  }
});

router.delete("/", async (req: Request, res: Response) => {
  const userId = req.session.userId!;

  if (!db) {
    for (const [id, rec] of memoryDetections.entries()) {
      if (rec.user_id === userId) memoryDetections.delete(id);
    }
    return res.json({ success: true });
  }

  try {
    await db.delete(detections).where(eq(detections.userId, userId));
    return res.json({ success: true });
  } catch (err) {
    console.error("Clear detections error:", err);
    return res.status(500).json({ error: "Failed to clear event records" });
  }
});

export default router;
