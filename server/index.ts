import express from "express";
import session from "express-session";
import cors from "cors";
import connectPgSimple from "connect-pg-simple";
import { pool, db } from "./db.js";
import authRouter from "./routes/auth.js";
import personsRouter from "./routes/persons.js";
import analyzeRouter from "./routes/analyze.js";
import phoneTrackRouter from "./routes/phonetrack.js";
import imeiTrackRouter from "./routes/imeitrack.js";

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set. Add it to your Replit Secrets.");
}

// Trusted origins: the configured FRONTEND_URL and the Replit dev domain.
// The Replit preview sends requests with a port in the origin (e.g. :5000),
// so we match by hostname prefix rather than exact string to handle that.
const devDomain = process.env.REPLIT_DEV_DOMAIN ?? "";
const allowedOriginsSet = new Set<string>(
  [process.env.FRONTEND_URL].filter(Boolean) as string[]
);

function isOriginAllowed(origin: string): boolean {
  if (allowedOriginsSet.has(origin)) return true;
  // Allow the specific Replit dev domain on any port (Vite preview sends :5000)
  if (devDomain && (origin === `https://${devDomain}` || origin.startsWith(`https://${devDomain}:`))) {
    return true;
  }
  return false;
}

app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header = server-to-server or same-origin request — always allowed.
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

const PgStore = connectPgSimple(session);
app.use(
  session({
    store: new PgStore({ pool, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

app.use("/api/auth", authRouter);
app.use("/api/persons", personsRouter);
app.use("/api/analyze", analyzeRouter);
app.use("/api/phone-track", phoneTrackRouter);
app.use("/api/imei-track", imeiTrackRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
