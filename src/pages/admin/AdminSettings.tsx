import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader, HealthDot } from "@/components/admin/AdminUI";
import { LoadingCards } from "@/components/common/states";
import { adminApi, useAdminQuery, useMyRoles, fmtDateTime } from "@/hooks/useAdmin";

type Settings = {
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  registrationsOpen: boolean;
  aiAssistantEnabled: boolean;
  weatherAlertsEnabled: boolean;
  knowledgeBasePublic: boolean;
  subscriptionsEnabled: boolean;
};

const DEFAULTS: Settings = {
  platformName: "Farmflow",
  supportEmail: "",
  maintenanceMode: false,
  registrationsOpen: true,
  aiAssistantEnabled: true,
  weatherAlertsEnabled: true,
  knowledgeBasePublic: false,
  subscriptionsEnabled: false,
};

export default function AdminSettings() {
  const qc = useQueryClient();
  const { isSuperAdmin } = useMyRoles();
  const [form, setForm] = useState<Settings>(DEFAULTS);

  const stored = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("platform_settings").select("*").eq("key", "platform").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const health = useAdminQuery<{ checks: { service: string; status: string; detail: string }[] }>(["admin", "health", "settings"], "health");

  useEffect(() => {
    if (stored.data?.value) setForm({ ...DEFAULTS, ...(stored.data.value as Partial<Settings>) });
  }, [stored.data]);

  if (stored.isLoading) return <LoadingCards count={3} />;

  const save = async (confirmMessage?: string) => {
    try {
      await adminApi("save_setting", { key: "platform", value: form as unknown as Record<string, unknown> });
      toast.success(confirmMessage ?? "Settings saved.");
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const toggle = (key: keyof Settings) => (v: boolean) => setForm({ ...form, [key]: v });
  const ai = health.data?.checks.find((c) => c.service === "AI service");

  return (
    <>
      <PageHeader title="Settings" description="Platform configuration. Only a super admin can save changes." />

      {!isSuperAdmin && (
        <Card className="mb-4 border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          You can review settings, but only a super admin can change them.
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="text-sm font-semibold">Platform</h2>
          <div className="space-y-2"><Label htmlFor="s-name">Platform name</Label>
            <Input id="s-name" value={form.platformName} disabled={!isSuperAdmin} maxLength={60}
              onChange={(e) => setForm({ ...form, platformName: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="s-email">Support email</Label>
            <Input id="s-email" type="email" value={form.supportEmail} disabled={!isSuperAdmin} maxLength={160}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="s-reg" className="font-normal">New farmer registrations open</Label>
            <Switch id="s-reg" checked={form.registrationsOpen} disabled={!isSuperAdmin} onCheckedChange={toggle("registrationsOpen")} />
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="text-sm font-semibold">Feature flags</h2>
          {([
            ["aiAssistantEnabled", "AI assistant"],
            ["weatherAlertsEnabled", "Weather risk alerts"],
            ["knowledgeBasePublic", "Public knowledge base"],
            ["subscriptionsEnabled", "Subscription plans"],
          ] as [keyof Settings, string][]).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <Label htmlFor={`s-${key}`} className="font-normal">{label}</Label>
              <Switch id={`s-${key}`} checked={form[key] as boolean} disabled={!isSuperAdmin} onCheckedChange={toggle(key)} />
            </div>
          ))}
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-semibold">AI configuration</h2>
          <div className="flex items-center gap-2 text-sm capitalize">
            <HealthDot status={ai?.status ?? "offline"} /> {ai?.status ?? "unknown"}
          </div>
          <p className="text-xs text-muted-foreground">{ai?.detail ?? "Status unavailable."} API keys are stored as backend secrets and are never exposed to the browser.</p>
        </Card>

        <Card className="space-y-3 border-destructive/30 p-5">
          <h2 className="text-sm font-semibold text-destructive">Danger zone</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="s-maint" className="font-normal">Maintenance mode</Label>
              <p className="text-xs text-muted-foreground">Signals that the farmer app is undergoing maintenance.</p>
            </div>
            <Switch id="s-maint" checked={form.maintenanceMode} disabled={!isSuperAdmin} onCheckedChange={toggle("maintenanceMode")} />
          </div>
          {isSuperAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="destructive">Apply configuration</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Apply these platform settings?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {form.maintenanceMode
                      ? "Maintenance mode will be switched ON. Farmers will be told the platform is temporarily unavailable."
                      : "Feature flags and platform configuration will change for all users immediately."} This action is recorded in the audit log.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => save("Configuration applied.")}>Confirm and apply</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </Card>
      </div>

      {isSuperAdmin && (
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={() => save()}>Save settings</Button>
          <span className="text-xs text-muted-foreground">
            Last updated {stored.data?.updated_at ? fmtDateTime(stored.data.updated_at) : "never"}.
          </span>
        </div>
      )}
    </>
  );
}
