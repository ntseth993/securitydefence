import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { detectionInfo } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const type = detectionInfo?.type || 'person';
    
    let systemPrompt = '';
    if (type === 'person') {
      systemPrompt = `You are SentinelVision, an AI surveillance analysis system. When given detection data about a person captured by a surveillance camera, provide:

1. **Identity Summary**: Full name, ID, age, gender, nationality
2. **Threat Assessment**: Low/Medium/High/Critical based on criminal record
3. **Behavioral Analysis**: Likely behavior patterns based on location and time
4. **Movement Pattern**: Where detected and potential destinations
5. **Recommendation**: What action security should take
6. **Confidence Analysis**: Reliability of the facial match

Keep responses professional, tactical, markdown formatted. This is a simulation for demonstration.`;
    } else if (type === 'vehicle') {
      systemPrompt = `You are SentinelVision, an AI surveillance analysis system. When given vehicle detection data from a surveillance camera, provide:

1. **Vehicle Profile**: Type, color, estimated make/model
2. **Risk Assessment**: Based on vehicle type and location context
3. **Movement Analysis**: Direction of travel, speed estimate, route prediction
4. **Associated Alerts**: Any matching BOLO or stolen vehicle alerts (simulated)
5. **Recommendation**: Actions for traffic/security units

Keep responses professional, tactical, markdown formatted. This is a simulation for demonstration.`;
    } else {
      systemPrompt = `You are SentinelVision, an AI surveillance analysis system. When given a license plate detection from a surveillance camera, provide:

1. **Plate Details**: Number, issuing country/region, plate type
2. **Vehicle Registration**: Simulated owner info, registration status
3. **Alert Check**: Cross-reference with wanted/stolen vehicle databases (simulated)
4. **Travel Pattern**: Recent sightings across camera network
5. **Recommendation**: Follow-up actions for law enforcement

Keep responses professional, tactical, markdown formatted. This is a simulation for demonstration.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Analyze this detection:\n${JSON.stringify(detectionInfo, null, 2)}` }
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("analyze-face error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
