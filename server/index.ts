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

// Build an exact-match set of trusted origins. Credentials are enabled, so
// we must never reflect arbitrary origins — only explicitly listed ones.
const allowedOriginsSet = new Set<string>(
  [
    process.env.FRONTEND_URL,
    process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : undefined,
  ].filter(Boolean) as string[]
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Requests with no Origin header (same-server, curl) are always allowed.
      // Browser requests must come from an explicitly listed origin.
      if (!origin || allowedOriginsSet.has(origin)) {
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
