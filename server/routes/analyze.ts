import { Router, Request, Response } from "express";

const router = Router();

/* ── Models to try in order ──────────────────────────────────────────────── */
const OPENROUTER_MODELS = [
  "google/gemini-2.0-flash-exp:free",
  "meta-llama/llama-3.1-8b-instruct:free",
  "mistralai/mistral-7b-instruct:free",
];

/* ── System prompts ──────────────────────────────────────────────────────── */
const SYSTEM_PROMPTS: Record<string, string> = {
  person: `You are SentinelVision AI, an elite intelligence analysis system used by law enforcement agencies. Analyze the detection data and produce a structured intelligence briefing using this exact format:

## IDENTITY SUMMARY
Provide full identity details, aliases, background.

## THREAT ASSESSMENT
State threat level (LOW / MEDIUM / HIGH / CRITICAL) with detailed justification based on the criminal record, behavior patterns, and flags.

## BEHAVIORAL ANALYSIS
Describe observed behavior patterns, body language indicators, anomaly flags.

## MOVEMENT PATTERN
Last known location, predicted trajectory, cross-camera analysis.

## ASSOCIATION NETWORK
Known associates, organizational affiliations, watch-list connections.

## TACTICAL RECOMMENDATION
Specific actionable steps — surveillance level, intercept protocols, alert escalation, officer safety notes.

## CONFIDENCE ANALYSIS
Facial recognition confidence factors, environmental variables affecting match accuracy.

Be precise, professional, and use intelligence agency terminology. Format each section with bold key terms.`,

  vehicle: `You are SentinelVision AI, an elite surveillance analysis system. Analyze the vehicle detection data and produce a structured report:

## VEHICLE PROFILE
Type, make/model estimate, color, condition, distinguishing features.

## REGISTRATION ANALYSIS
Plate format, issuing jurisdiction, registration validity check (simulated).

## RISK ASSESSMENT
Threat level with justification based on vehicle type, location context, time, behavioral indicators.

## MOVEMENT ANALYSIS
Estimated speed, direction, route pattern, anomaly flags.

## DATABASE CROSS-REFERENCE
BOLO status, stolen vehicle registry check, associated persons lookup.

## TACTICAL RECOMMENDATION
Pursue / monitor / clear — with specific officer guidance.

Format with bold key terms. Be tactical and concise.`,

  plate: `You are SentinelVision AI, an elite surveillance analysis system. Analyze this license plate detection:

## PLATE ANALYSIS
Number, format, issuing authority, plate type and age.

## OWNER RECORD
Registered owner information, vehicle history, insurance status (simulated).

## ALERT DATABASE
Wanted vehicles check, stolen registry, customs & border watchlist.

## TRAVEL HISTORY
Recent sightings across the camera network, route analysis.

## ASSOCIATED PERSONS
Registered owner profile, known operators, risk factors.

## FOLLOW-UP ACTIONS
Alert level and specific next steps.

Format with bold key terms.`,
};

/* ── Local rule-based summary when no LLM API key is configured ──────────── */
function generateFallbackReport(detectionInfo: Record<string, unknown>): string {
  const type = (detectionInfo?.type as string) || "person";
  const isPerson = type === "person";
  const isVehicle = type === "vehicle";
  const person = detectionInfo?.person as Record<string, unknown> | null;
  const plate = detectionInfo?.plate as string | null;
  const vehicle = detectionInfo?.vehicle as Record<string, unknown> | null;
  const confidence = Number(detectionInfo?.confidence ?? 0);
  const location = (detectionInfo?.cameraLocation as string) || "Unspecified location";
  const now = new Date().toLocaleString();

  const isFlagged = Boolean(person?.isFlagged);
  const crimRecord = (person?.criminalRecord as string | null) || null;
  const threatLevel = isFlagged ? "HIGH" : crimRecord ? "ELEVATED" : "STANDARD";

  if (isPerson && person) {
    return `## SUMMARY
**Source:** Local rule-based summary (no external AI API key configured)
**Full Name:** ${person.fullName || "Unknown"}
**National ID:** ${person.nationalId || "Not recorded"}
**Age / Gender:** ${person.age ?? "N/A"} / ${person.gender || "N/A"}
**Nationality:** ${person.nationality || "Not recorded"}
**Watchlist Status:** ${isFlagged ? "Flagged" : "Not flagged"}

## RISK INDICATORS
**Level:** ${threatLevel}
${crimRecord ? `**Recorded Notes:** ${crimRecord}` : "No criminal record notes stored on this watchlist entry."}
${confidence > 0 ? `**Reported Confidence:** ${confidence.toFixed(1)}%` : "**Confidence:** Manual entry (not computed by biometric matcher)"}

## CONTEXT
**Location:** ${location}
**Generated:** ${now}
No automated cross-camera tracking or external warrant lookup is connected in this environment. Verify details against authoritative records.`;
  }

  if (isVehicle && vehicle) {
    return `## VEHICLE SUMMARY
**Source:** Local rule-based summary (no external AI API key configured)
**Type:** ${vehicle.type || "Unspecified"}
**Color:** ${vehicle.color || "Unspecified"}
**Plate:** ${plate || "Not recorded"}
**Location:** ${location}
**Generated:** ${now}

## LIMITATIONS
Registration validity, BOLO status, stolen vehicle registries, and insurance records require external government/carrier integrations that are not connected.`;
  }

  return `## RECORD SUMMARY
**Source:** Local rule-based summary (no external AI API key configured)
**Reference:** ${plate || detectionInfo?.plateNumber || detectionInfo?.label || "Manual entry"}
**Location:** ${location}
**Generated:** ${now}

## LIMITATIONS
External license plate, owner, and registry lookups are not connected in this environment.`;
}

/* ── Route handler ───────────────────────────────────────────────────────── */
router.post("/", async (req: Request, res: Response) => {
  const { detectionInfo } = req.body;
  if (!detectionInfo) {
    return res.status(400).json({ error: "detectionInfo is required" });
  }

  const API_KEY = process.env.OPENROUTER_API_KEY;

  if (!API_KEY) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Analysis-Source", "local-summary");

    const report = generateFallbackReport(detectionInfo as Record<string, unknown>);
    const payload = JSON.stringify({
      choices: [{ delta: { content: report } }],
      source: "local-summary",
    });
    res.write(`data: ${payload}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
    return;
  }

  /* ── Determine endpoint + model ─────────────────────────────────────────── */
  const isOpenAIKey = API_KEY.startsWith("sk-") && !API_KEY.startsWith("sk-or-");
  const apiEndpoint = isOpenAIKey
    ? "https://api.openai.com/v1/chat/completions"
    : "https://openrouter.ai/api/v1/chat/completions";
  const model = isOpenAIKey ? "gpt-4o-mini" : OPENROUTER_MODELS[0];

  const type = (detectionInfo?.type as string) || "person";
  const systemPrompt = SYSTEM_PROMPTS[type] || SYSTEM_PROMPTS.person;

  try {
    const response = await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        ...(isOpenAIKey ? {} : {
          "HTTP-Referer": process.env.REPLIT_DEV_DOMAIN || "https://sentinelvision.app",
          "X-Title": "SentinelVision",
        }),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `INTELLIGENCE BRIEFING REQUEST\n\nDetection Data:\n${JSON.stringify(detectionInfo, null, 2)}\n\nProvide a comprehensive tactical analysis following the required format exactly.`,
          },
        ],
        stream: true,
        max_tokens: 1200,
      }),
    });

    /* ── API error → fall back to generated report ─────────────────────── */
    if (!response.ok) {
      console.warn(`AI API ${response.status} — falling back to generated report`);
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const report = generateFallbackReport(detectionInfo as Record<string, unknown>);
      const words = report.split(" ");
      for (let i = 0; i < words.length; i++) {
        const chunk = words[i] + (i < words.length - 1 ? " " : "");
        const payload = JSON.stringify({ choices: [{ delta: { content: chunk } }] });
        res.write(`data: ${payload}\n\n`);
        await new Promise(r => setTimeout(r, 18));
      }
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    /* ── Stream AI response ──────────────────────────────────────────────── */
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const reader = response.body?.getReader();
    if (!reader) {
      return res.status(500).json({ error: "No response stream" });
    }

    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) { res.end(); break; }
        res.write(value);
      }
    };
    await pump();

  } catch (err) {
    console.error("Analyze error:", err);
    if (!res.headersSent) {
      /* Last-resort: stream fallback */
      try {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        const report = generateFallbackReport(detectionInfo as Record<string, unknown>);
        const words = report.split(" ");
        for (let i = 0; i < words.length; i++) {
          const chunk = words[i] + (i < words.length - 1 ? " " : "");
          res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`);
          await new Promise(r => setTimeout(r, 18));
        }
        res.write("data: [DONE]\n\n");
        res.end();
      } catch { res.end(); }
    }
  }
});

export default router;
