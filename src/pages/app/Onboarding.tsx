import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Loader2, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n/LanguageProvider";
import { IRRIGATION_TYPES, SOIL_TYPES } from "@/lib/farmflow";
import { errorMessage } from "@/hooks/useFarmData";
import { toast } from "sonner";
import type { Lang } from "@/i18n/translations";

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  experience_years: z.coerce.number().int().min(0).max(80).optional(),
});

const farmSchema = z.object({
  name: z.string().trim().min(2, "Give your farm a name").max(120),
  location: z.string().trim().min(2, "A village, town or district helps weather accuracy").max(160),
  area: z.coerce.number().positive("Enter a positive area").max(100000).optional(),
});

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang, setLang, languages } = useI18n();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [profile, setProfile] = useState({ full_name: "", phone: "", location: "", experience_years: "" });
  const [farm, setFarm] = useState({ name: "", location: "", area: "", area_unit: "acre", soil_type: "", irrigation_type: "" });
  const [crop, setCrop] = useState({ crop_name: "", variety: "", planting_date: "" });

  const flat = (e: z.ZodError) =>
    Object.fromEntries(Object.entries(e.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""]));

  const nextFromProfile = () => {
    const parsed = profileSchema.safeParse({ ...profile, experience_years: profile.experience_years || undefined });
    if (!parsed.success) { setErrors(flat(parsed.error)); return; }
    setErrors({}); setStep(2);
  };

  const nextFromFarm = () => {
    const parsed = farmSchema.safeParse({ ...farm, area: farm.area || undefined });
    if (!parsed.success) { setErrors(flat(parsed.error)); return; }
    setErrors({}); setStep(3);
  };

  const finish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error: pErr } = await supabase.from("profiles").upsert({
        user_id: user.id,
        full_name: profile.full_name.trim(),
        phone: profile.phone.trim() || null,
        location: profile.location.trim() || null,
        experience_years: profile.experience_years ? Number(profile.experience_years) : null,
        language: lang,
        onboarding_completed: true,
      }, { onConflict: "user_id" });
      if (pErr) throw pErr;

      const { data: newFarm, error: fErr } = await supabase.from("farms").insert({
        user_id: user.id,
        name: farm.name.trim(),
        location: farm.location.trim(),
        area: farm.area ? Number(farm.area) : null,
        area_unit: farm.area_unit,
        soil_type: farm.soil_type || null,
        irrigation_type: farm.irrigation_type || null,
      }).select().single();
      if (fErr) throw fErr;

      if (crop.crop_name.trim()) {
        const { error: cErr } = await supabase.from("crops").insert({
          user_id: user.id,
          farm_id: newFarm.id,
          crop_name: crop.crop_name.trim(),
          variety: crop.variety.trim() || null,
          planting_date: crop.planting_date || null,
        });
        if (cErr) throw cErr;
      }

      toast.success("Your farm is set up.");
      navigate("/app", { replace: true });
    } catch (e) {
      toast.error(errorMessage(e, "Could not save your setup. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Set up Farmflow</h1>
        <p className="text-sm text-muted-foreground">Three quick steps — you can change everything later.</p>
        <Progress value={(step / 3) * 100} className="mt-4 h-2" />
      </div>

      <Card className="space-y-5 p-6">
        {step === 1 && (
          <>
            <h2 className="text-lg font-semibold">About you</h2>
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
              {errors.full_name && <p className="text-sm text-destructive">{errors.full_name}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input id="phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exp">Years farming (optional)</Label>
                <Input id="exp" inputMode="numeric" value={profile.experience_years}
                  onChange={(e) => setProfile({ ...profile, experience_years: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lang">Preferred language</Label>
              <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
                <SelectTrigger id="lang"><SelectValue /></SelectTrigger>
                <SelectContent>{languages.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={nextFromProfile}>Continue</Button>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-lg font-semibold">Your first farm</h2>
            <div className="space-y-2">
              <Label htmlFor="farm_name">Farm name</Label>
              <Input id="farm_name" value={farm.name} onChange={(e) => setFarm({ ...farm, name: e.target.value })} />
              {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="farm_location">Location (village / district)</Label>
              <Input id="farm_location" value={farm.location} onChange={(e) => setFarm({ ...farm, location: e.target.value })} />
              {errors.location && <p className="text-sm text-destructive">{errors.location}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="area">Area</Label>
                <Input id="area" inputMode="decimal" value={farm.area} onChange={(e) => setFarm({ ...farm, area: e.target.value })} />
                {errors.area && <p className="text-sm text-destructive">{errors.area}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select value={farm.area_unit} onValueChange={(v) => setFarm({ ...farm, area_unit: v })}>
                  <SelectTrigger id="unit"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="acre">Acre</SelectItem>
                    <SelectItem value="hectare">Hectare</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="soil">Soil type</Label>
                <Select value={farm.soil_type} onValueChange={(v) => setFarm({ ...farm, soil_type: v })}>
                  <SelectTrigger id="soil"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{SOIL_TYPES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="irrigation">Irrigation</Label>
              <Select value={farm.irrigation_type} onValueChange={(v) => setFarm({ ...farm, irrigation_type: v })}>
                <SelectTrigger id="irrigation"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{IRRIGATION_TYPES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1" onClick={nextFromFarm}>Continue</Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-lg font-semibold">Add a crop (optional)</h2>
            <div className="space-y-2">
              <Label htmlFor="crop_name">Crop</Label>
              <Input id="crop_name" placeholder="e.g. Tomato, Paddy, Cotton" value={crop.crop_name}
                onChange={(e) => setCrop({ ...crop, crop_name: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="variety">Variety (optional)</Label>
                <Input id="variety" value={crop.variety} onChange={(e) => setCrop({ ...crop, variety: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="planting">Planting date (optional)</Label>
                <Input id="planting" type="date" value={crop.planting_date} onChange={(e) => setCrop({ ...crop, planting_date: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
              <Button className="flex-1" onClick={finish} disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />} Finish setup
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
