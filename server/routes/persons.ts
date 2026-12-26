import { Router, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { db } from "../db.js";
import { persons } from "../../shared/schema.js";
import { eq, and } from "drizzle-orm";

const router = Router();

interface PersonApi {
  id: string;
  user_id: string;
  full_name: string;
  national_id: string | null;
  age: number | null;
  gender: string | null;
  nationality: string | null;
  address: string | null;
  criminal_record: string | null;
  is_flagged: boolean;
  photo_url: string | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

const memoryPersons = new Map<string, PersonApi>();

const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
};

router.use(requireAuth);

/** Convert Drizzle camelCase row to the snake_case shape the frontend expects */
const toApi = (p: typeof persons.$inferSelect): PersonApi => ({
  id: p.id,
  user_id: p.userId,
  full_name: p.fullName,
  national_id: p.nationalId,
  age: p.age,
  gender: p.gender,
  nationality: p.nationality,
  address: p.address,
  criminal_record: p.criminalRecord,
  is_flagged: p.isFlagged,
  photo_url: p.photoUrl,
  notes: p.notes,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
});

router.get("/", async (req: Request, res: Response) => {
  const userId = req.session.userId!;
  if (!db) {
    const items = Array.from(memoryPersons.values())
      .filter((p) => p.user_id === userId)
      .sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
    return res.json(items);
  }

  try {
    const result = await db
      .select()
      .from(persons)
      .where(eq(persons.userId, userId))
      .orderBy(persons.createdAt);
    return res.json(result.map(toApi));
  } catch (err) {
    console.error("Get persons error:", err);
    return res.status(500).json({ error: "Failed to load watchlist" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  const { full_name, national_id, age, gender, nationality, address, criminal_record, is_flagged, photo_url, notes } = req.body;

  if (!full_name?.trim()) {
    return res.status(400).json({ error: "Name is required" });
  }

  const userId = req.session.userId!;

  if (!db) {
    const now = new Date();
    const record: PersonApi = {
      id: crypto.randomUUID(),
      user_id: userId,
      full_name,
      national_id: national_id || null,
      age: age || null,
      gender: gender || null,
      nationality: nationality || null,
      address: address || null,
      criminal_record: criminal_record || null,
      is_flagged: is_flagged ?? false,
      photo_url: photo_url || null,
      notes: notes || null,
      created_at: now,
      updated_at: now,
    };
    memoryPersons.set(record.id, record);
    return res.json(record);
  }

  try {
    const [person] = await db
      .insert(persons)
      .values({
        userId,
        fullName: full_name,
        nationalId: national_id || null,
        age: age || null,
        gender: gender || null,
        nationality: nationality || null,
        address: address || null,
        criminalRecord: criminal_record || null,
        isFlagged: is_flagged ?? false,
        photoUrl: photo_url || null,
        notes: notes || null,
      })
      .returning();
    return res.json(toApi(person));
  } catch (err) {
    console.error("Create person error:", err);
    return res.status(500).json({ error: "Failed to add person" });
  }
});

router.put("/:id", async (req: Request, res: Response) => {
  const { full_name, national_id, age, gender, nationality, address, criminal_record, is_flagged, photo_url, notes } = req.body;
  const id = String(req.params.id);
  const userId = req.session.userId!;

  if (!db) {
    const existing = memoryPersons.get(id);
    if (!existing || existing.user_id !== userId) {
      return res.status(404).json({ error: "Person not found" });
    }
    const updated: PersonApi = {
      ...existing,
      full_name,
      national_id: national_id || null,
      age: age || null,
      gender: gender || null,
      nationality: nationality || null,
      address: address || null,
      criminal_record: criminal_record || null,
      is_flagged: is_flagged ?? false,
      photo_url: photo_url || null,
      notes: notes || null,
      updated_at: new Date(),
    };
    memoryPersons.set(id, updated);
    return res.json(updated);
  }

  try {
    const [person] = await db
      .update(persons)
      .set({
        fullName: full_name,
        nationalId: national_id || null,
        age: age || null,
        gender: gender || null,
        nationality: nationality || null,
        address: address || null,
        criminalRecord: criminal_record || null,
        isFlagged: is_flagged ?? false,
        photoUrl: photo_url || null,
        notes: notes || null,
        updatedAt: new Date(),
      })
      .where(and(eq(persons.id, id), eq(persons.userId, userId)))
      .returning();

    if (!person) {
      return res.status(404).json({ error: "Person not found" });
    }
    return res.json(toApi(person));
  } catch (err) {
    console.error("Update person error:", err);
    return res.status(500).json({ error: "Failed to update person" });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const userId = req.session.userId!;

  if (!db) {
    const existing = memoryPersons.get(id);
    if (existing && existing.user_id === userId) {
      memoryPersons.delete(id);
    }
    return res.json({ success: true });
  }

  try {
    await db
      .delete(persons)
      .where(and(eq(persons.id, id), eq(persons.userId, userId)));
    return res.json({ success: true });
  } catch (err) {
    console.error("Delete person error:", err);
    return res.status(500).json({ error: "Failed to delete person" });
  }
});

export default router;
