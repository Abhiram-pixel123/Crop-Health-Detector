import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const SUPER_ADMIN = "super_admin";
const PRIVILEGED = ["admin", "super_admin"];

function service() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function authorize(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data, error } = await anon.auth.getUser();
  if (error || !data.user) return null;
  const db = service();
  const { data: roles } = await db.from("user_roles").select("role").eq("user_id", data.user.id);
  const roleList = (roles ?? []).map((r: { role: string }) => r.role);
  if (!roleList.some((r) => PRIVILEGED.includes(r))) return null;
  return { id: data.user.id, email: data.user.email ?? null, roles: roleList, isSuper: roleList.includes(SUPER_ADMIN) };
}

type Actor = NonNullable<Awaited<ReturnType<typeof authorize>>>;

async function audit(actor: Actor, action: string, entity: string, entityId: string | null, result = "success", details?: unknown) {
  await service().from("admin_audit_logs").insert({
    admin_id: actor.id,
    admin_email: actor.email,
    action,
    entity,
    entity_id: entityId,
    result,
    details: (details ?? null) as never,
  });
}

const Body = z.object({
  action: z.string().min(1).max(64),
  payload: z.record(z.unknown()).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const actor = await authorize(req);
    if (!actor) return json({ error: "Unauthorized" }, 403);

    const parsedBody = Body.safeParse(await req.json().catch(() => null));
    if (!parsedBody.success) return json({ error: "Invalid request body" }, 400);
    const { action } = parsedBody.data;
    const payload = (parsedBody.data.payload ?? {}) as Record<string, unknown>;
    const db = service();

    switch (action) {
      case "overview": {
        const since = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
        const [users, profiles, farms, crops, scans, models, feedback] = await Promise.all([
          db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
          db.from("profiles").select("user_id,status,created_at,last_active_at,location"),
          db.from("farms").select("id,area,area_unit,created_at"),
          db.from("crops").select("id,crop_name,status"),
          db.from("plant_scans").select("id,status,created_at,disease_detected,crop_detected,severity,health_score,confidence,model_version"),
          db.from("ai_models").select("id,stage"),
          db.from("model_feedback").select("id,status"),
        ]);
        const authUsers = users.data?.users ?? [];
        const profileRows = profiles.data ?? [];
        const scanRows = scans.data ?? [];
        return json({
          users: {
            total: authUsers.length,
            new7d: authUsers.filter((u) => u.created_at > since(7)).length,
            active30d: authUsers.filter((u) => u.last_sign_in_at && u.last_sign_in_at > since(30)).length,
            suspended: profileRows.filter((p) => p.status === "suspended").length,
          },
          farms: {
            total: farms.data?.length ?? 0,
            new30d: (farms.data ?? []).filter((f) => f.created_at > since(30)).length,
            totalArea: (farms.data ?? []).reduce((s, f) => s + Number(f.area ?? 0), 0),
          },
          crops: {
            total: crops.data?.length ?? 0,
            active: (crops.data ?? []).filter((c) => c.status === "active").length,
            byName: Object.entries(
              (crops.data ?? []).reduce<Record<string, number>>((acc, c) => {
                const k = (c.crop_name ?? "unknown").toLowerCase();
                acc[k] = (acc[k] ?? 0) + 1;
                return acc;
              }, {}),
            ).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
          },
          scans: {
            total: scanRows.length,
            today: scanRows.filter((s) => s.created_at > since(1)).length,
            week: scanRows.filter((s) => s.created_at > since(7)).length,
            failed: scanRows.filter((s) => s.status === "failed").length,
            healthy: scanRows.filter((s) => (s.health_score ?? 0) >= 70).length,
            diseased: scanRows.filter((s) => s.health_score != null && s.health_score < 70).length,
            avgConfidence: scanRows.length
              ? scanRows.reduce((s, r) => s + Number(r.confidence ?? 0), 0) / scanRows.filter((r) => r.confidence != null).length || 0
              : 0,
            topDiseases: Object.entries(
              scanRows.reduce<Record<string, number>>((acc, s) => {
                if (!s.disease_detected) return acc;
                acc[s.disease_detected] = (acc[s.disease_detected] ?? 0) + 1;
                return acc;
              }, {}),
            ).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
            severity: Object.entries(
              scanRows.reduce<Record<string, number>>((acc, s) => {
                const k = s.severity ?? "unknown";
                acc[k] = (acc[k] ?? 0) + 1;
                return acc;
              }, {}),
            ).map(([name, count]) => ({ name, count })),
            topCrops: Object.entries(
              scanRows.reduce<Record<string, number>>((acc, s) => {
                if (!s.crop_detected) return acc;
                const k = s.crop_detected.toLowerCase();
                acc[k] = (acc[k] ?? 0) + 1;
                return acc;
              }, {}),
            ).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
          },
          models: {
            total: models.data?.length ?? 0,
            production: (models.data ?? []).filter((m) => m.stage === "production").length,
            pendingReview: (feedback.data ?? []).filter((f) => f.status === "needs_review").length,
          },
        });
      }

      case "users": {
        const { data: list, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (error) throw error;
        const [profiles, roles, farms, scans] = await Promise.all([
          db.from("profiles").select("user_id,full_name,status,location,last_active_at,language"),
          db.from("user_roles").select("user_id,role"),
          db.from("farms").select("user_id"),
          db.from("plant_scans").select("user_id"),
        ]);
        const count = (rows: { user_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.user_id === id).length;
        return json({
          users: list.users.map((u) => {
            const p = (profiles.data ?? []).find((x) => x.user_id === u.id);
            return {
              id: u.id,
              email: u.email,
              created_at: u.created_at,
              last_sign_in_at: u.last_sign_in_at ?? null,
              banned_until: (u as { banned_until?: string }).banned_until ?? null,
              full_name: p?.full_name ?? null,
              status: p?.status ?? "active",
              language: p?.language ?? "en",
              region: p?.location ?? null,
              roles: (roles.data ?? []).filter((r) => r.user_id === u.id).map((r) => r.role),
              farms: count(farms.data, u.id),
              scans: count(scans.data, u.id),
            };
          }),
        });
      }

      case "set_role": {
        const schema = z.object({ userId: z.string().uuid(), role: z.enum(["farmer", "agricultural_expert", "consultant", "admin", "super_admin"]) });
        const p = schema.safeParse(payload);
        if (!p.success) return json({ error: "Invalid input" }, 400);
        if (!actor.isSuper) return json({ error: "Only a super admin can change roles" }, 403);
        if (p.data.userId === actor.id) return json({ error: "You cannot change your own role" }, 400);
        const { data: target } = await db.auth.admin.getUserById(p.data.userId);
        const existing = await db.from("user_roles").select("role").eq("user_id", p.data.userId);
        if ((existing.data ?? []).some((r) => r.role === SUPER_ADMIN)) {
          return json({ error: "The super admin role cannot be modified" }, 400);
        }
        await db.from("user_roles").delete().eq("user_id", p.data.userId);
        const { error } = await db.from("user_roles").insert({ user_id: p.data.userId, role: p.data.role });
        if (error) throw error;
        await audit(actor, "Changed user role", "user", p.data.userId, "success", { role: p.data.role, email: target.user?.email });
        return json({ ok: true });
      }

      case "set_status": {
        const schema = z.object({ userId: z.string().uuid(), status: z.enum(["active", "suspended"]) });
        const p = schema.safeParse(payload);
        if (!p.success) return json({ error: "Invalid input" }, 400);
        const roles = await db.from("user_roles").select("role").eq("user_id", p.data.userId);
        if ((roles.data ?? []).some((r) => r.role === SUPER_ADMIN)) return json({ error: "The super admin cannot be suspended" }, 400);
        if (p.data.userId === actor.id) return json({ error: "You cannot suspend your own account" }, 400);
        await db.from("profiles").update({ status: p.data.status }).eq("user_id", p.data.userId);
        await db.auth.admin.updateUserById(p.data.userId, { ban_duration: p.data.status === "suspended" ? "876000h" : "none" });
        await audit(actor, p.data.status === "suspended" ? "Suspended user" : "Activated user", "user", p.data.userId);
        return json({ ok: true });
      }

      case "delete_user": {
        const p = z.object({ userId: z.string().uuid() }).safeParse(payload);
        if (!p.success) return json({ error: "Invalid input" }, 400);
        if (!actor.isSuper) return json({ error: "Only a super admin can delete users" }, 403);
        if (p.data.userId === actor.id) return json({ error: "You cannot delete your own account" }, 400);
        const roles = await db.from("user_roles").select("role").eq("user_id", p.data.userId);
        if ((roles.data ?? []).some((r) => r.role === SUPER_ADMIN)) return json({ error: "The super admin cannot be deleted" }, 400);
        const { error } = await db.auth.admin.deleteUser(p.data.userId);
        if (error) throw error;
        await audit(actor, "Deleted user", "user", p.data.userId);
        return json({ ok: true });
      }

      case "broadcast": {
        const schema = z.object({
          title: z.string().trim().min(1).max(140),
          message: z.string().trim().max(2000).optional(),
          audience: z.enum(["all", "crop", "region", "selected"]),
          crop: z.string().trim().max(80).optional(),
          region: z.string().trim().max(120).optional(),
          priority: z.enum(["low", "normal", "high"]).default("normal"),
          userIds: z.array(z.string().uuid()).max(500).optional(),
          startsAt: z.string().optional(),
          endsAt: z.string().optional(),
        });
        const p = schema.safeParse(payload);
        if (!p.success) return json({ error: p.error.flatten().fieldErrors }, 400);
        const d = p.data;

        let targets: string[] = [];
        if (d.audience === "selected") targets = d.userIds ?? [];
        else if (d.audience === "crop" && d.crop) {
          const { data } = await db.from("crops").select("user_id").ilike("crop_name", d.crop);
          targets = [...new Set((data ?? []).map((r) => r.user_id))];
        } else if (d.audience === "region" && d.region) {
          const { data } = await db.from("profiles").select("user_id").ilike("location", `%${d.region}%`);
          targets = [...new Set((data ?? []).map((r) => r.user_id))];
        } else {
          const { data } = await db.from("profiles").select("user_id").eq("status", "active");
          targets = [...new Set((data ?? []).map((r) => r.user_id))];
        }

        if (targets.length) {
          await db.from("notifications").insert(
            targets.map((user_id) => ({
              user_id,
              title: d.title,
              message: d.message ?? null,
              type: d.priority === "high" ? "warning" : "info",
            })),
          );
        }
        const { data: created } = await db.from("platform_notifications").insert({
          title: d.title, message: d.message ?? null, audience: d.audience, crop: d.crop ?? null,
          region: d.region ?? null, priority: d.priority, created_by: actor.id,
          starts_at: d.startsAt ?? null, ends_at: d.endsAt ?? null, delivered_count: targets.length,
        }).select("id").maybeSingle();
        await audit(actor, "Sent notification", "notification", created?.id ?? null, "success", { delivered: targets.length });
        return json({ ok: true, delivered: targets.length });
      }

      case "health": {
        const checks: { service: string; status: string; detail: string }[] = [];
        const t0 = Date.now();
        const dbCheck = await db.from("profiles").select("user_id", { count: "exact", head: true });
        checks.push({
          service: "Database",
          status: dbCheck.error ? "offline" : Date.now() - t0 > 1500 ? "degraded" : "operational",
          detail: dbCheck.error ? "Query failed" : `Responded in ${Date.now() - t0}ms`,
        });

        const authCheck = await db.auth.admin.listUsers({ page: 1, perPage: 1 });
        checks.push({
          service: "Authentication",
          status: authCheck.error ? "offline" : "operational",
          detail: authCheck.error ? "Auth admin API unreachable" : "Auth API reachable",
        });

        const storage = await db.storage.getBucket("scans");
        checks.push({
          service: "Storage",
          status: storage.error ? "offline" : "operational",
          detail: storage.error ? "Bucket unreachable" : "Private bucket 'scans' available",
        });

        const aiKey = Deno.env.get("LOVABLE_API_KEY");
        let aiStatus = "offline";
        let aiDetail = "AI key not configured";
        if (aiKey) {
          try {
            const r = await fetch("https://ai.gateway.lovable.dev/v1/models", { headers: { "Lovable-API-Key": aiKey } });
            aiStatus = r.ok ? "operational" : r.status === 429 || r.status === 402 ? "degraded" : "offline";
            aiDetail = r.ok ? "AI gateway reachable" : `Gateway responded ${r.status}`;
          } catch {
            aiDetail = "AI gateway unreachable";
          }
        }
        checks.push({ service: "AI service", status: aiStatus, detail: aiDetail });

        try {
          const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=17.38&longitude=78.48&current=temperature_2m");
          checks.push({ service: "Weather API", status: r.ok ? "operational" : "degraded", detail: r.ok ? "Open-Meteo reachable" : `Responded ${r.status}` });
        } catch {
          checks.push({ service: "Weather API", status: "offline", detail: "Open-Meteo unreachable" });
        }

        const { data: failures } = await db
          .from("plant_scans")
          .select("id,created_at,error_message")
          .eq("status", "failed")
          .order("created_at", { ascending: false })
          .limit(10);

        return json({ checks, failures: failures ?? [] });
      }

      case "log": {
        const p = z.object({
          logAction: z.string().trim().min(1).max(120),
          entity: z.string().trim().max(60).optional(),
          entityId: z.string().trim().max(80).optional(),
          details: z.record(z.unknown()).optional(),
        }).safeParse(payload);
        if (!p.success) return json({ error: "Invalid input" }, 400);
        await audit(actor, p.data.logAction, p.data.entity ?? "system", p.data.entityId ?? null, "success", p.data.details);
        return json({ ok: true });
      }

      case "save_setting": {
        const p = z.object({ key: z.string().trim().min(1).max(80), value: z.record(z.unknown()) }).safeParse(payload);
        if (!p.success) return json({ error: "Invalid input" }, 400);
        if (!actor.isSuper) return json({ error: "Only a super admin can change platform settings" }, 403);
        const { error } = await db.from("platform_settings").upsert({
          key: p.data.key, value: p.data.value as never, updated_by: actor.id, updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        await audit(actor, "Changed system setting", "setting", p.data.key, "success", p.data.value);
        return json({ ok: true });
      }

      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    console.error("admin-api error", e);
    return json({ error: "Request failed. Please try again." }, 500);
  }
});
