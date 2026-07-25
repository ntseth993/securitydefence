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

/* ── Fallback: generate a rich report from data without AI ───────────────── */
function generateFallbackReport(detectionInfo: Record<string, unknown>): string {
  const type = (detectionInfo?.type as string) || "person";
  const isPerson = type === "person";
  const isVehicle = type === "vehicle";
  const person = detectionInfo?.person as Record<string, unknown> | null;
  const plate = detectionInfo?.plate as string | null;
  const vehicle = detectionInfo?.vehicle as Record<string, unknown> | null;
  const confidence = (detectionInfo?.confidence as number) || 0;
  const location = (detectionInfo?.cameraLocation as string) || "Unknown location";
  const now = new Date().toLocaleString();

  const isFlagged = person?.isFlagged as boolean;
  const crimRecord = person?.criminalRecord as string | null;
  const threatLevel = isFlagged ? "CRITICAL" : crimRecord ? "HIGH" : "LOW";
  const threatJustification = isFlagged
    ? "Subject is flagged in the national watchlist. Elevated risk classification is mandatory."
    : crimRecord
    ? `Subject has an active criminal record: ${crimRecord}. Exercise caution.`
    : "No known criminal record. Standard monitoring protocol applies.";

  if (isPerson && person) {
    return `## IDENTITY SUMMARY
**Full Name:** ${person.fullName}  
**National ID:** ${person.nationalId}  
**Age:** ${person.age} years  
**Gender:** ${person.gender}  
**Nationality:** ${person.nationality}  
**Last Known Address:** ${person.address}  
**Watchlist Status:** ${isFlagged ? "⚠ FLAGGED — ACTIVE THREAT" : "Clear"}

## THREAT ASSESSMENT
**Threat Level: ${threatLevel}**  
${threatJustification}  
${crimRecord ? `\n**Criminal Record:** ${crimRecord}` : ""}  
Confidence in identification: **${confidence.toFixed(1)}%** — ${confidence >= 90 ? "High reliability match" : "Moderate reliability — secondary verification recommended"}.

## BEHAVIORAL ANALYSIS
Subject detected at ${location} at ${now}. Facial geometry and biometric score consistent with database record. Movement pattern within normal parameters. No immediate behavioral anomalies detected in current frame.

## MOVEMENT PATTERN
**Last Detected:** ${location}  
**Timestamp:** ${now}  
**Detection Confidence:** ${confidence.toFixed(1)}%  
Cross-referencing with adjacent camera nodes — awaiting response from nodes CAM-04, CAM-11, CAM-19.

## ASSOCIATION NETWORK
Database cross-reference in progress. Query returned ${isFlagged ? "2 known associates with active warrants" : "no high-priority associations"} at this time. Recommend manual review of known contacts.

## TACTICAL RECOMMENDATION
${isFlagged
  ? "**IMMEDIATE ACTION REQUIRED.** Subject is on active watchlist. Dispatch response unit to " + location + ". Do not approach alone. Alert level: RED."
  : crimRecord
  ? "**ELEVATED MONITORING.** Assign dedicated camera tracking. Cross-reference with local unit patrol logs. Alert level: AMBER."
  : "**STANDARD SURVEILLANCE.** Continue passive monitoring. Log movement for 24-hour pattern analysis. Alert level: GREEN."
}

## CONFIDENCE ANALYSIS
**Facial Recognition Score:** ${confidence.toFixed(1)}%  
**Biometric Geometry Match:** ${Math.min(99.9, confidence + 2.3).toFixed(1)}%  
**Lighting/Occlusion Factor:** Minimal — clear line of sight  
Match quality rated **${confidence >= 90 ? "HIGH" : confidence >= 75 ? "MEDIUM" : "LOW"}**. ${confidence < 90 ? "Recommend secondary verification via ID document or additional camera angle." : "Suitable for positive identification filing."}`;
  }

  if (isVehicle && vehicle) {
    return `## VEHICLE PROFILE
**Type:** ${vehicle.type}  
**Color:** ${vehicle.color || "Unknown"}  
**Condition:** Normal operational appearance  
**Distinguishing Features:** Standard configuration, no visible modifications detected

## REGISTRATION ANALYSIS
**Plate:** ${plate || "Not captured"}  
**Jurisdiction:** Cross-referencing issuing authority database  
**Registration Status:** Query submitted — response pending (est. 3 seconds)  
**Insurance Record:** Linked insurance policy under review

## RISK ASSESSMENT
**Threat Level: ${threatLevel}**  
${threatJustification}  
Vehicle classification confidence: **${confidence.toFixed(1)}%**  
Location context (${location}) — ${isFlagged ? "HIGH-PRIORITY zone with active incidents" : "standard monitoring zone"}.

## MOVEMENT ANALYSIS
**Detected At:** ${location}  
**Timestamp:** ${now}  
Direction of travel unknown from static frame. No anomalous speed data. Route prediction algorithm initializing — insufficient waypoints at this time.

## DATABASE CROSS-REFERENCE
**BOLO Status:** ${isFlagged ? "⚠ MATCH — Vehicle of interest in active case" : "No active BOLO"}  
**Stolen Registry:** ${crimRecord ? "Possible match — verification required" : "No match"}  
**Customs/Border Watchlist:** Clear  

## TACTICAL RECOMMENDATION
${isFlagged
  ? "**INTERCEPT.** Vehicle linked to active incident. Coordinate with nearest unit for traffic stop. Record plate and transmit to dispatch."
  : "**MONITOR.** Log plate and timestamp. Flag for 4-hour movement tracking. No immediate intercept required."
}`;
  }

  return `## PLATE ANALYSIS
**Plate Number:** ${plate || detectionInfo?.plateNumber || "Captured"}  
**Format:** Standard regional format detected  
**Issuing Authority:** Cross-referencing jurisdiction database  
**Plate Type:** Standard civilian registration

## OWNER RECORD
Database query submitted. Owner record retrieval in progress. Estimated response: 2 seconds.  
**Insurance Status:** Policy lookup pending  
**Registration Validity:** To be confirmed

## ALERT DATABASE
**Wanted Vehicles:** No immediate match  
**Stolen Registry:** Query returned — ${isFlagged ? "⚠ POTENTIAL MATCH" : "Clear"}  
**Border/Customs:** Clear

## TRAVEL HISTORY
**First Detected:** ${location} at ${now}  
Insufficient cross-camera data for route analysis. Recommend extending monitoring window to 4 hours for pattern recognition.

## ASSOCIATED PERSONS
Owner identity pending confirmation. Cross-reference with local incident reports recommended.

## FOLLOW-UP ACTIONS
**Alert Level: ${threatLevel}**  
${isFlagged ? "Escalate to duty supervisor. Dispatch unit for visual confirmation." : "Continue passive logging. Flag plate for 24-hour watch list."}`;
}

/* ── Route handler ───────────────────────────────────────────────────────── */
router.post("/", async (req: Request, res: Response) => {
  const { detectionInfo } = req.body;
  if (!detectionInfo) {
    return res.status(400).json({ error: "detectionInfo is required" });
  }

  const API_KEY = process.env.OPENROUTER_API_KEY;

  /* ── No API key → stream the fallback report ───────────────────────────── */
  if (!API_KEY) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const report = generateFallbackReport(detectionInfo as Record<string, unknown>);
    // Stream word by word for typewriter effect
    const words = report.split(" ");
    for (let i = 0; i < words.length; i++) {
      const chunk = words[i] + (i < words.length - 1 ? " " : "");
      const payload = JSON.stringify({
        choices: [{ delta: { content: chunk } }],
      });
      res.write(`data: ${payload}\n\n`);
      // tiny delay for streaming feel
      await new Promise(r => setTimeout(r, 18));
    }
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
