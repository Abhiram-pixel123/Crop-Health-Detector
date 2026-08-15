import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AppRole = "farmer" | "consultant" | "agricultural_expert" | "admin" | "super_admin";

export const ROLE_LABELS: Record<AppRole, string> = {
  farmer: "Farmer",
  consultant: "Consultant",
  agricultural_expert: "Agricultural expert",
  admin: "Admin",
  super_admin: "Super admin",
};

/** Roles are read from the database (RLS-protected); never from client state. */
export function useMyRoles() {
  const { user, loading } = useAuth();
  const query = useQuery({
    queryKey: ["my-roles", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []).map((r) => r.role as AppRole);
    },
  });
  const roles = query.data ?? [];
  return {
    roles,
    isAdmin: roles.includes("admin") || roles.includes("super_admin"),
    isSuperAdmin: roles.includes("super_admin"),
    isStaff: roles.some((r) => ["admin", "super_admin", "agricultural_expert", "consultant"].includes(r)),
    loading: loading || (!!user && query.isLoading),
    signedIn: !!user,
  };
}

/** All privileged operations run inside the admin-api edge function, which re-checks the caller's role. */
export async function adminApi<T = unknown>(action: string, payload?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("admin-api", { body: { action, payload } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx) {
      try {
        const body = await ctx.clone().json();
        if (body?.error) throw new Error(typeof body.error === "string" ? body.error : "Request rejected.");
      } catch (parsed) {
        if (parsed instanceof Error && parsed.message !== "Unexpected end of JSON input") throw parsed;
      }
    }
    throw new Error(error.message || "Request failed.");
  }
  if (data && typeof data === "object" && "error" in (data as Record<string, unknown>)) {
    throw new Error(String((data as { error: unknown }).error));
  }
  return data as T;
}

export function useAdminQuery<T>(key: unknown[], action: string, payload?: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: key,
    enabled,
    queryFn: () => adminApi<T>(action, payload),
  });
}

export function logAdminAction(logAction: string, entity?: string, entityId?: string, details?: Record<string, unknown>) {
  return adminApi("log", { logAction, entity, entityId, details }).catch(() => undefined);
}

export function fmtDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function fmtDateTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Coarse location only — privacy by design. */
export function coarseLocation(value?: string | null) {
  if (!value) return "Not shared";
  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(-2).join(", ") : parts[0];
}

export function maskEmail(email?: string | null) {
  if (!email) return "—";
  const [name, domain] = email.split("@");
  if (!domain) return "—";
  const visible = name.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(name.length - 2, 2))}@${domain}`;
}
