import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { detectionInfo, saveToDb } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Optionally save detection to database
    let detectionId: string | null = null;
    if (saveToDb) {
      const authHeader = req.headers.get("Authorization");
      if (authHeader) {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_ANON_KEY")!,
          { global: { headers: { Authorization: authHeader } } }
        );
        
        const token = authHeader.replace("Bearer ", "");
        const { data: claimsData } = await supabase.auth.getClaims(token);
        const userId = claimsData?.claims?.sub;

        if (userId) {
          const { data: det } = await supabase.from("detections").insert({
            user_id: userId,
            camera_id: saveToDb.cameraId || "unknown",
            camera_name: saveToDb.cameraName || "Unknown",
            camera_location: detectionInfo.cameraLocation || "Unknown",
            detection_type: detectionInfo.type || "person",
            label: detectionInfo.person?.fullName || detectionInfo.plate || detectionInfo.vehicle?.type || "Unknown",
            confidence: detectionInfo.confidence || 0,
            plate_number: detectionInfo.plate || null,
            vehicle_type: detectionInfo.vehicle?.type || null,
            vehicle_color: detectionInfo.vehicle?.color || null,
            is_flagged: detectionInfo.person?.isFlagged || false,
            matched: !!detectionInfo.person,
          }).select("id").single();
          
          detectionId = det?.id || null;
        }
      }
    }

    const type = detectionInfo?.type || 'person';
    
    let systemPrompt = '';
    if (type === 'person') {
      systemPrompt = `You are SentinelVision, an elite AI surveillance analysis system used by intelligence agencies. When given detection data about a person captured by a surveillance camera, provide a thorough intelligence briefing:

1. **Identity Summary**: Full name, ID, age, gender, nationality, known aliases
2. **Threat Assessment**: Low/Medium/High/Critical — detailed risk evaluation based on criminal record, behavioral patterns, and known associations
3. **Behavioral Analysis**: Body language assessment, likely behavior patterns, anomaly detection
4. **Movement Pattern**: Where detected, trajectory analysis, predicted destinations, cross-reference with other camera sightings
5. **Association Network**: Known associates, organizational affiliations
6. **Recommendation**: Specific tactical actions — surveillance level, intercept protocols, alert escalation
7. **Confidence Analysis**: Facial recognition confidence, factors affecting accuracy

Keep responses professional, tactical, markdown formatted. Use intelligence agency terminology.`;
    } else if (type === 'vehicle') {
      systemPrompt = `You are SentinelVision, an elite AI surveillance analysis system. When given vehicle detection data, provide:

1. **Vehicle Profile**: Type, color, make/model estimation, condition assessment
2. **Registration Check**: Plate analysis, registration status, owner lookup (simulated)
3. **Risk Assessment**: Threat level based on vehicle type, location, time, behavior
4. **Movement Analysis**: Speed estimation, direction, route prediction, anomaly detection
5. **Cross-Reference**: BOLO database check, stolen vehicle registry, associated persons
6. **Recommendation**: Tactical response — pursue, monitor, or clear

Keep responses professional, tactical, markdown formatted.`;
    } else {
      systemPrompt = `You are SentinelVision, an elite AI surveillance analysis system. When given a license plate detection, provide:

1. **Plate Details**: Number, format analysis, issuing authority, plate type
2. **Vehicle Registration**: Owner information, registration history, insurance status (simulated)
3. **Alert Cross-Reference**: Wanted vehicles, stolen registry, customs watchlist
4. **Travel History**: Recent sightings across camera network, route analysis
5. **Associated Persons**: Registered owner details, known users
6. **Recommendation**: Follow-up actions, alert level, interception guidance

Keep responses professional, tactical, markdown formatted.`;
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
          { role: "user", content: `INTELLIGENCE BRIEFING REQUEST\n\nDetection Data:\n${JSON.stringify(detectionInfo, null, 2)}\n\nProvide a comprehensive tactical analysis.` }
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

    // Add detection ID header so client can save analysis later
    const headers: Record<string, string> = {
      ...corsHeaders,
      "Content-Type": "text/event-stream",
    };
    if (detectionId) {
      headers["X-Detection-Id"] = detectionId;
    }

    return new Response(response.body, { headers });
  } catch (e) {
    console.error("analyze-face error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
