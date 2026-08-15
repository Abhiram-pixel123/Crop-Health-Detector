import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Plus, Tractor, Trash2, Pencil } from "lucide-react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { errorMessage, useCrops, useFarms } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingCards } from "@/components/common/states";
import { IRRIGATION_TYPES, SOIL_TYPES } from "@/lib/farmflow";
import { useI18n } from "@/i18n/LanguageProvider";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

const schema = z.object({
  name: z.string().trim().min(2, "Give your farm a name").max(120),
  location: z.string().trim().min(2, "A village or district improves weather accuracy").max(160),
  area: z.coerce.number().positive().max(100000).optional(),
});

type Farm = Tables<"farms">;
const blank = { name: "", location: "", area: "", area_unit: "acre", soil_type: "", irrigation_type: "" };

export default function Farms() {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useFarms();
  const { data: crops } = useCrops();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Farm | null>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const startAdd = () => { setEditing(null); setForm(blank); setErrors({}); setOpen(true); };
  const startEdit = (f: Farm) => {
    setEditing(f);
    setForm({
      name: f.name, location: f.location ?? "", area: f.area?.toString() ?? "",
      area_unit: f.area_unit, soil_type: f.soil_type ?? "", irrigation_type: f.irrigation_type ?? "",
    });
    setErrors({});
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ ...form, area: form.area || undefined });
      if (!parsed.success) {
        setErrors(Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""])));
        throw new Error("validation");
      }
      setErrors({});
      const payload = {
        name: parsed.data.name,
        location: parsed.data.location,
        area: parsed.data.area ?? null,
        area_unit: form.area_unit,
        soil_type: form.soil_type || null,
        irrigation_type: form.irrigation_type || null,
        // location changed -> let the weather function re-geocode
        latitude: editing && editing.location === parsed.data.location ? editing.latitude : null,
        longitude: editing && editing.location === parsed.data.location ? editing.longitude : null,
      };
      if (editing) {
        const { error } = await supabase.from("farms").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("farms").insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["farms"] });
      setOpen(false);
      toast.success(editing ? "Farm updated." : "Farm added.");
    },
    onError: (e) => { if ((e as Error).message !== "validation") toast.error(errorMessage(e, "Could not save the farm.")); },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("farms").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["farms"] });
      qc.invalidateQueries({ queryKey: ["crops"] });
      toast.success("Farm deleted.");
    },
    onError: (e) => toast.error(errorMessage(e, "Could not delete the farm.")),
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("nav.farms")}</h1>
          <p className="text-sm text-muted-foreground">Farms power weather intelligence and crop tracking.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startAdd}><Plus className="mr-2 h-4 w-4" /> Add farm</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit farm" : "Add a farm"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="f-name">Farm name</Label>
                <Input id="f-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="f-location">Location</Label>
                <Input id="f-location" placeholder="Village, district" value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })} />
                {errors.location && <p className="text-sm text-destructive">{errors.location}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="f-area">Area</Label>
                  <Input id="f-area" inputMode="decimal" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="f-unit">Unit</Label>
                  <Select value={form.area_unit} onValueChange={(v) => setForm({ ...form, area_unit: v })}>
                    <SelectTrigger id="f-unit"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="acre">Acre</SelectItem>
                      <SelectItem value="hectare">Hectare</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="f-soil">Soil type</Label>
                  <Select value={form.soil_type} onValueChange={(v) => setForm({ ...form, soil_type: v })}>
                    <SelectTrigger id="f-soil"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{SOIL_TYPES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="f-irr">Irrigation</Label>
                  <Select value={form.irrigation_type} onValueChange={(v) => setForm({ ...form, irrigation_type: v })}>
                    <SelectTrigger id="f-irr"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{IRRIGATION_TYPES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
              <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("common.save")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      {isLoading && <LoadingCards />}
      {error && <ErrorState message="Could not load your farms." onRetry={() => refetch()} />}

      {!isLoading && !error && (data ?? []).length === 0 && (
        <EmptyState icon={<Tractor className="h-6 w-6" />} title="No farms yet"
          description="Add your first farm to unlock weather risk, crop tracking and grounded AI advice."
          action={<Button onClick={startAdd}>Add a farm</Button>} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((f) => {
          const cropCount = (crops ?? []).filter((c) => c.farm_id === f.id).length;
          return (
            <Card key={f.id} className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{f.name}</h2>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />{f.location || "No location"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" onClick={() => startEdit(f)} aria-label={`Edit ${f.name}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${f.name}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {f.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This also removes its crops and their health history. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(f.id)}>{t("common.delete")}</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-muted-foreground">Area</dt><dd>{f.area ? `${f.area} ${f.area_unit}` : "—"}</dd></div>
                <div><dt className="text-muted-foreground">Crops</dt><dd>{cropCount}</dd></div>
                <div><dt className="text-muted-foreground">Soil</dt><dd>{f.soil_type || "—"}</dd></div>
                <div><dt className="text-muted-foreground">Irrigation</dt><dd>{f.irrigation_type || "—"}</dd></div>
              </dl>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
