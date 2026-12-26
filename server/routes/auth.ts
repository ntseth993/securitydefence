import { Router, Request, Response } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { users } from "../../shared/schema.js";
import { eq } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    userId: string;
    userEmail: string;
  }
}

interface MemoryUser {
  id: string;
  email: string;
  passwordHash: string;
}

const memoryUsers = new Map<string, MemoryUser>();

const router = Router();

router.post("/signup", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    if (!db) {
      if (memoryUsers.has(normalizedEmail)) {
        return res.status(400).json({ error: "Email already registered" });
      }
      const user: MemoryUser = {
        id: crypto.randomUUID(),
        email: normalizedEmail,
        passwordHash,
      };
      memoryUsers.set(normalizedEmail, user);
      req.session.userId = user.id;
      req.session.userEmail = user.email;
      return res.json({ user: { id: user.id, email: user.email } });
    }

    const existing = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const [user] = await db.insert(users).values({ email: normalizedEmail, passwordHash }).returning();

    req.session.userId = user.id;
    req.session.userEmail = user.email;

    return res.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Failed to create account" });
  }
});

router.post("/signin", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  // Built-in admin account — no database required
  if (normalizedEmail === "admin" && password === "admin") {
    req.session.userId = "admin";
    req.session.userEmail = "admin";
    return res.json({ user: { id: "admin", email: "admin" } });
  }

  try {
    if (!db) {
      const user = memoryUsers.get(normalizedEmail);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      req.session.userId = user.id;
      req.session.userEmail = user.email;
      return res.json({ user: { id: user.id, email: user.email } });
    }

    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    req.session.userId = user.id;
    req.session.userEmail = user.email;

    return res.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Signin error:", err);
    return res.status(500).json({ error: "Failed to sign in" });
  }
});

router.post("/signout", (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) console.error("Session destroy error:", err);
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

router.get("/me", (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  return res.json({ user: { id: req.session.userId, email: req.session.userEmail } });
});

export default router;
