import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GATEWAY_URL, aiHeaders, gatewayErrorResponse, getUserId, serviceClient } from "../_shared/auth.ts";

const MODEL = "google/gemini-2.5-pro";
const MODEL_VERSION = `gateway:${MODEL}`;

const BodySchema = z.object({
  imageDataUrl: z.string().min(32).max(12_000_000),
  imagePath: z.string().max(512).optional(),
  cropId: z.string().uuid().optional().nullable(),
  farmId: z.string().uuid().optional().nullable(),
  language: z.string().max(8).default("en"),
  context: z.string().max(2000).optional(),
});

const LANGS: Record<string, string> = { en: "English", hi: "Hindi", te: "Telugu" };

const schema = {
  type: "object",
  additionalProperties: false,
  required: [
    "is_plant", "crop", "disease", "confidence", "severity", "health_score",
    "symptoms", "explanation", "immediate_actions", "prevention", "monitoring", "expert_advice",
  ],
  properties: {
    is_plant: { type: "boolean" },
    crop: { type: "string" },
    disease: { type: "string" },
    confidence: { type: "number" },
    severity: { type: "string", enum: ["none", "low", "moderate", "high", "critical", "unknown"] },
    health_score: { type: "integer" },
    symptoms: { type: "string" },
    explanation: { type: "string" },
    immediate_actions: { type: "array", items: { type: "string" } },
    prevention: { type: "array", items: { type: "string" } },
    monitoring: { type: "array", items: { type: "string" } },
    expert_advice: { type: "string" },
  },
} as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const userId = await getUserId(req);
    if (!userId) {
      return new Response(JSON.stringify({ error: "You must be signed in to analyse a crop photo." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Invalid request", details: parsed.error.flatten().fieldErrors }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { imageDataUrl, imagePath, cropId, farmId, language, context } = parsed.data;
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/.test(imageDataUrl)) {
      return new Response(JSON.stringify({ error: "Only JPG, PNG or WebP images are supported." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let headers: Record<string, string>;
    try {
      headers = aiHeaders();
    } catch {
      return new Response(
        JSON.stringify({ error: "AI analysis is not configured for this deployment. No diagnosis was produced.", code: "AI_NOT_CONFIGURED" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const system = `You are Farmflow's agronomy vision analyst. Analyse the crop photo and report only what is visually supported.
Rules:
- If the image is not a plant/crop, set is_plant=false and leave diagnosis fields empty strings.
- confidence is 0-100 and must reflect genuine visual certainty. Never inflate it.
- health_score is 0-100 (100 = perfectly healthy tissue).
- symptoms: describe the visible signs (lesion shape, colour, distribution) that drove the conclusion.
- explanation: 2-3 sentences linking those symptoms to the likely disease/pest, hedged appropriately.
- Recommendations must be practical, safety-conscious cultural/IPM guidance. Do NOT give specific chemical dose rates or prescribe restricted pesticides; instead advise consulting the product label and a local agricultural officer.
- expert_advice: state when the farmer should contact a qualified agricultural expert.
Write all text fields in ${LANGS[language] ?? "English"}.`;

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          {
            role: "user",
            content: [
              { type: "text", text: context ? `Farmer notes: ${context}` : "Analyse this crop photo." },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          },
        ],
        response_format: { type: "json_schema", json_schema: { name: "diagnosis", strict: true, schema } },
      }),
    });

    if (!res.ok) return gatewayErrorResponse(res.status, await res.text(), corsHeaders);

    const json = await res.json();
    const raw = json?.choices?.[0]?.message?.content;
    let out: Record<string, unknown>;
    try {
      out = JSON.parse(raw);
    } catch {
      console.error("Unparseable model output", raw);
      return new Response(JSON.stringify({ error: "The AI returned an unreadable result. Please retry." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (out.is_plant === false) {
      return new Response(JSON.stringify({ error: "No plant was detected in that photo. Please upload a clear picture of the affected leaf or plant.", code: "NOT_A_PLANT" }), {
        status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const db = serviceClient();
    const { data: scan, error } = await db.from("plant_scans").insert({
      user_id: userId,
      farm_id: farmId ?? null,
      crop_id: cropId ?? null,
      image_path: imagePath ?? null,
      status: "completed",
      crop_detected: String(out.crop ?? ""),
      disease_detected: String(out.disease ?? ""),
      confidence: Number(out.confidence ?? 0),
      severity: String(out.severity ?? "unknown"),
      health_score: Math.max(0, Math.min(100, Math.round(Number(out.health_score ?? 0)))),
      symptoms: String(out.symptoms ?? ""),
      explanation: String(out.explanation ?? ""),
      recommendations: {
        immediate_actions: out.immediate_actions ?? [],
        prevention: out.prevention ?? [],
        monitoring: out.monitoring ?? [],
        expert_advice: out.expert_advice ?? "",
      },
      model_version: MODEL_VERSION,
    }).select().single();

    if (error) {
      console.error("Insert scan failed", error);
      return new Response(JSON.stringify({ error: "Diagnosis succeeded but saving it failed. Please retry." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (cropId) {
      const risk = ["high", "critical"].includes(scan.severity) ? "high" : scan.severity === "moderate" ? "moderate" : "low";
      await db.from("crop_health_records").insert({
        user_id: userId, crop_id: cropId, scan_id: scan.id,
        health_score: scan.health_score, disease_risk: risk,
        notes: scan.disease_detected,
      });
      if (risk === "high") {
        await db.from("notifications").insert({
          user_id: userId, type: "disease_risk",
          title: `High severity detected: ${scan.disease_detected}`,
          message: "Review the diagnosis and consider contacting an agricultural expert.",
        });
      }
    }

    return new Response(JSON.stringify({ scan }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-plant failure", e);
    return new Response(JSON.stringify({ error: "Unexpected server error while analysing the image." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
