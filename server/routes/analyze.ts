import { Router, Request, Response } from "express";

const router = Router();

const SYSTEM_PROMPTS: Record<string, string> = {
  person: `You are SentinelVision, an elite AI surveillance analysis system used by intelligence agencies. When given detection data about a person captured by a surveillance camera, provide a thorough intelligence briefing:

1. **Identity Summary**: Full name, ID, age, gender, nationality, known aliases
2. **Threat Assessment**: Low/Medium/High/Critical — detailed risk evaluation based on criminal record, behavioral patterns, and known associations
3. **Behavioral Analysis**: Body language assessment, likely behavior patterns, anomaly detection
4. **Movement Pattern**: Where detected, trajectory analysis, predicted destinations, cross-reference with other camera sightings
5. **Association Network**: Known associates, organizational affiliations
6. **Recommendation**: Specific tactical actions — surveillance level, intercept protocols, alert escalation
7. **Confidence Analysis**: Facial recognition confidence, factors affecting accuracy

Keep responses professional, tactical, markdown formatted. Use intelligence agency terminology.`,

  vehicle: `You are SentinelVision, an elite AI surveillance analysis system. When given vehicle detection data, provide:

1. **Vehicle Profile**: Type, color, make/model estimation, condition assessment
2. **Registration Check**: Plate analysis, registration status, owner lookup (simulated)
3. **Risk Assessment**: Threat level based on vehicle type, location, time, behavior
4. **Movement Analysis**: Speed estimation, direction, route prediction, anomaly detection
5. **Cross-Reference**: BOLO database check, stolen vehicle registry, associated persons
6. **Recommendation**: Tactical response — pursue, monitor, or clear

Keep responses professional, tactical, markdown formatted.`,

  plate: `You are SentinelVision, an elite AI surveillance analysis system. When given a license plate detection, provide:

1. **Plate Details**: Number, format analysis, issuing authority, plate type
2. **Vehicle Registration**: Owner information, registration history, insurance status (simulated)
3. **Alert Cross-Reference**: Wanted vehicles, stolen registry, customs watchlist
4. **Travel History**: Recent sightings across camera network, route analysis
5. **Associated Persons**: Registered owner details, known users
6. **Recommendation**: Follow-up actions, alert level, interception guidance

Keep responses professional, tactical, markdown formatted.`,
};

router.post("/", async (req: Request, res: Response) => {
  const { detectionInfo } = req.body;
  if (!detectionInfo) {
    return res.status(400).json({ error: "detectionInfo is required" });
  }

  const API_KEY = process.env.OPENROUTER_API_KEY;
  if (!API_KEY) {
    return res.status(503).json({ error: "AI analysis is not configured. Please add an OPENROUTER_API_KEY." });
  }

  // OpenRouter keys start with "sk-or-"; plain OpenAI keys start with "sk-" but not "sk-or-"
  const isOpenAIKey = API_KEY.startsWith("sk-") && !API_KEY.startsWith("sk-or-");
  const apiEndpoint = isOpenAIKey
    ? "https://api.openai.com/v1/chat/completions"
    : "https://openrouter.ai/api/v1/chat/completions";
  const model = isOpenAIKey ? "gpt-4o-mini" : "nousresearch/hermes-3-llama-3.1-405b:free";

  const type = detectionInfo?.type || "person";
  const systemPrompt = SYSTEM_PROMPTS[type] || SYSTEM_PROMPTS.person;

  try {
    const response = await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        ...(isOpenAIKey ? {} : {
          "HTTP-Referer": process.env.REPLIT_DEV_DOMAIN || "https://localhost",
          "X-Title": "SentinelVision",
        }),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `INTELLIGENCE BRIEFING REQUEST\n\nDetection Data:\n${JSON.stringify(detectionInfo, null, 2)}\n\nProvide a comprehensive tactical analysis.`,
          },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return res.status(429).json({ error: "Rate limit exceeded. Please try again later." });
      }
      const text = await response.text();
      console.error("AI API error:", response.status, text);
      return res.status(500).json({ error: "AI analysis failed" });
    }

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
        if (done) {
          res.end();
          break;
        }
        res.write(value);
      }
    };

    await pump();
  } catch (err) {
    console.error("Analyze error:", err);
    if (!res.headersSent) {
      return res.status(500).json({ error: "Failed to connect to AI service" });
    }
  }
});

export default router;
