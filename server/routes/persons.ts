import { Router, Request, Response } from "express";
import { db } from "../db.js";
import { persons } from "../../shared/schema.js";
import { eq, and } from "drizzle-orm";

const router = Router();

const requireAuth = (req: Request, res: Response, next: Function) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
};

router.use(requireAuth);

/** Convert Drizzle camelCase row to the snake_case shape the frontend expects */
const toApi = (p: typeof persons.$inferSelect) => ({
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
  try {
    const result = await db
      .select()
      .from(persons)
      .where(eq(persons.userId, req.session.userId!))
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

  try {
    const [person] = await db
      .insert(persons)
      .values({
        userId: req.session.userId!,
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
      .where(and(eq(persons.id, req.params.id), eq(persons.userId, req.session.userId!)))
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
  try {
    await db
      .delete(persons)
      .where(and(eq(persons.id, req.params.id), eq(persons.userId, req.session.userId!)));
    return res.json({ success: true });
  } catch (err) {
    console.error("Delete person error:", err);
    return res.status(500).json({ error: "Failed to delete person" });
  }
});

export default router;
