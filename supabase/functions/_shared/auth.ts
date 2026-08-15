import { createClient } from "npm:@supabase/supabase-js@2";

export function serviceClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

/** Returns the authenticated user id, or null when the request is not signed in. */
export async function getUserId(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const client = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

export const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

export function aiHeaders() {
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) throw new Error("AI_NOT_CONFIGURED");
  return { "Content-Type": "application/json", "Lovable-API-Key": key };
}

export function gatewayErrorResponse(status: number, body: string, corsHeaders: Record<string, string>) {
  let message = "The AI service returned an error. Please try again.";
  if (status === 429) message = "AI rate limit reached. Please wait a moment and try again.";
  if (status === 402) message = "AI credits exhausted. Please top up credits to continue using AI features.";
  console.error("AI gateway error", status, body);
  return new Response(JSON.stringify({ error: message, code: status }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
