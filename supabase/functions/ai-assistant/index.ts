import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GATEWAY_URL, aiHeaders, gatewayErrorResponse, getUserId, serviceClient } from "../_shared/auth.ts";

const MODEL = "google/gemini-3.6-flash";
const LANGS: Record<string, string> = { en: "English", hi: "Hindi", te: "Telugu" };

const BodySchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(4000),
  language: z.string().max(8).default("en"),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return new Response(JSON.stringify({ error: "Sign in required." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Please enter a valid question (1-4000 characters)." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { message, language } = parsed.data;

    let headers: Record<string, string>;
    try { headers = aiHeaders(); } catch {
      return new Response(JSON.stringify({ error: "The AI assistant is not configured for this deployment.", code: "AI_NOT_CONFIGURED" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const db = serviceClient();

    let conversationId = parsed.data.conversationId ?? null;
    if (conversationId) {
      const { data: conv } = await db.from("ai_conversations").select("id").eq("id", conversationId).eq("user_id", userId).maybeSingle();
      if (!conv) conversationId = null;
    }
    if (!conversationId) {
      const { data: conv, error } = await db.from("ai_conversations")
        .insert({ user_id: userId, title: message.slice(0, 60) }).select().single();
      if (error) throw error;
      conversationId = conv.id;
    }

    // Farm context (the assistant is grounded in the farmer's real records)
    const [{ data: farms }, { data: crops }, { data: scans }, { data: weather }] = await Promise.all([
      db.from("farms").select("name,location,area,area_unit,soil_type,irrigation_type").eq("user_id", userId).limit(10),
      db.from("crops").select("crop_name,variety,planting_date,expected_harvest_date,status").eq("user_id", userId).limit(20),
      db.from("plant_scans").select("crop_detected,disease_detected,severity,health_score,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
      db.from("weather_records").select("temperature,humidity,rainfall,weather_condition,disease_risk,recorded_at").eq("user_id", userId).order("recorded_at", { ascending: false }).limit(3),
    ]);

    const { data: history } = await db.from("ai_messages")
      .select("role,message").eq("conversation_id", conversationId).order("created_at").limit(40);

    const system = `You are the Farmflow AI Agriculture Assistant, helping a farmer with practical crop guidance.
Reply in ${LANGS[language] ?? "English"}. Be concise, warm and practical; use short markdown sections when helpful.
Ground every answer in the farmer's records below. If a record is missing, say so and ask for it instead of inventing data.
If the farmer describes visual symptoms, ask them to run a scan on the AI Plant Doctor page with a clear photo.
Never give specific pesticide dose rates or claim certainty; recommend label instructions and a local agricultural officer for serious damage.
Always end disease guidance with: "AI-generated guidance. For serious crop damage, consult a qualified agricultural expert."

FARMER RECORDS
Farms: ${JSON.stringify(farms ?? [])}
Crops: ${JSON.stringify(crops ?? [])}
Recent scans: ${JSON.stringify(scans ?? [])}
Recent weather: ${JSON.stringify(weather ?? [])}`;

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          ...(history ?? []).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.message })),
          { role: "user", content: message },
        ],
      }),
    });
    if (!res.ok) return gatewayErrorResponse(res.status, await res.text(), corsHeaders);

    const json = await res.json();
    const reply = json?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return new Response(JSON.stringify({ error: "The assistant returned an empty reply. Please retry." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await db.from("ai_messages").insert([
      { user_id: userId, conversation_id: conversationId, role: "user", message },
      { user_id: userId, conversation_id: conversationId, role: "assistant", message: reply },
    ]);

    return new Response(JSON.stringify({ conversationId, reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-assistant failure", e);
    return new Response(JSON.stringify({ error: "Unexpected server error in the assistant." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
