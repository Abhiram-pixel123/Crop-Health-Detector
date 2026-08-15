import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { errorMessage, useProfile } from "@/hooks/useFarmData";
import { useI18n } from "@/i18n/LanguageProvider";
import { LoadingRows } from "@/components/common/states";
import type { Lang } from "@/i18n/translations";
import { toast } from "sonner";

const schema = z.object({
  full_name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
});

export default function Settings() {
  const { t, lang, setLang, languages } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: profile, isLoading } = useProfile();
  const [form, setForm] = useState({ full_name: "", phone: "", location: "", experience_years: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        location: profile.location ?? "",
        experience_years: profile.experience_years?.toString() ?? "",
      });
    }
  }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) {
        setErrors(Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""])));
        throw new Error("validation");
      }
      setErrors({});
      const { error } = await supabase.from("profiles").upsert({
        user_id: user!.id,
        full_name: parsed.data.full_name,
        phone: form.phone.trim() || null,
        location: form.location.trim() || null,
        experience_years: form.experience_years ? Number(form.experience_years) : null,
        language: lang,
        onboarding_completed: true,
      }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["profile"] }); toast.success("Profile saved."); },
    onError: (e) => { if ((e as Error).message !== "validation") toast.error(errorMessage(e, "Could not save your profile.")); },
  });

  if (isLoading) return <LoadingRows />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("settings.title")}</h1>
        <p className="text-sm text-muted-foreground">Your details help tailor advice to your region and language.</p>
      </header>

      <Card className="space-y-4 p-6">
        <div className="space-y-2">
          <Label htmlFor="s-name">Full name</Label>
          <Input id="s-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          {errors.full_name && <p className="text-sm text-destructive">{errors.full_name}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="s-phone">Phone</Label>
            <Input id="s-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="s-exp">Years farming</Label>
            <Input id="s-exp" inputMode="numeric" value={form.experience_years}
              onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-location">Region</Label>
          <Input id="s-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-lang">{t("settings.language")}</Label>
          <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
            <SelectTrigger id="s-lang"><SelectValue /></SelectTrigger>
            <SelectContent>{languages.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t("common.save")}
        </Button>
      </Card>

      <Card className="space-y-2 p-6">
        <h2 className="font-semibold">Account</h2>
        <p className="text-sm text-muted-foreground">Signed in as {user?.email}</p>
      </Card>
    </div>
  );
}
