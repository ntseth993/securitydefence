import express from "express";
import session from "express-session";
import cors from "cors";
import crypto from "crypto";
import path from "path";
import connectPgSimple from "connect-pg-simple";
import { pool, initDb } from "./db.js";
import authRouter from "./routes/auth.js";
import personsRouter from "./routes/persons.js";
import detectionsRouter from "./routes/detections.js";
import analyzeRouter from "./routes/analyze.js";
import phoneTrackRouter from "./routes/phonetrack.js";
import imeiTrackRouter from "./routes/imeitrack.js";
import camerasRouter from "./routes/cameras.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
if (!process.env.SESSION_SECRET) {
  console.warn("[AI Studio] SESSION_SECRET not set — using an ephemeral in-memory secret.");
}

const devDomain = process.env.REPLIT_DEV_DOMAIN ?? "";
const allowedOriginsSet = new Set<string>(
  [process.env.FRONTEND_URL].filter(Boolean) as string[]
);

function isOriginAllowed(origin: string): boolean {
  if (allowedOriginsSet.has(origin)) return true;
  if (devDomain && (origin === `https://${devDomain}` || origin.startsWith(`https://${devDomain}:`))) {
    return true;
  }
  try {
    const url = new URL(origin);
    if (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname.endsWith(".run.app")
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.set("trust proxy", 1);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
  })
);
app.use(express.json());

async function startServer() {
  const dbReady = await initDb();

  const sessionOptions: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  };

  if (dbReady && pool) {
    const PgStore = connectPgSimple(session);
    sessionOptions.store = new PgStore({ pool, createTableIfMissing: true });
  }

  app.use(session(sessionOptions));

  app.use("/api/auth", authRouter);
  app.use("/api/persons", personsRouter);
  app.use("/api/detections", detectionsRouter);
  app.use("/api/analyze", analyzeRouter);
  app.use("/api/phone-track", phoneTrackRouter);
  app.use("/api/imei-track", imeiTrackRouter);
  app.use("/api/cameras", camerasRouter);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", storage: dbReady ? "postgres" : "memory" });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
