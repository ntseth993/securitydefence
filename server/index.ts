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

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const PgStore = connectPgSimple(session);
app.use(
  session({
    store: new PgStore({ pool, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "sentinel-vision-secret-key-change-in-prod",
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
