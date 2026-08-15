import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Sprout, Trash2, Pencil } from "lucide-react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { errorMessage, useCrops, useFarms } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingCards } from "@/components/common/states";
import { formatDate } from "@/lib/farmflow";
import { useI18n } from "@/i18n/LanguageProvider";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

const schema = z.object({
  crop_name: z.string().trim().min(2, "Enter the crop name").max(80),
  farm_id: z.string().uuid("Select a farm"),
});

type Crop = Tables<"crops">;
const blank = { crop_name: "", variety: "", farm_id: "", planting_date: "", expected_harvest_date: "", status: "active", area: "" };

export default function Crops() {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useCrops();
  const { data: farms } = useFarms();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Crop | null>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const startAdd = () => {
    setEditing(null);
    setForm({ ...blank, farm_id: farms?.[0]?.id ?? "" });
    setErrors({}); setOpen(true);
  };
  const startEdit = (c: Crop) => {
    setEditing(c);
    setForm({
      crop_name: c.crop_name, variety: c.variety ?? "", farm_id: c.farm_id,
      planting_date: c.planting_date ?? "", expected_harvest_date: c.expected_harvest_date ?? "",
      status: c.status, area: c.area?.toString() ?? "",
    });
    setErrors({}); setOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) {
        setErrors(Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""])));
        throw new Error("validation");
      }
      setErrors({});
      const payload = {
        crop_name: parsed.data.crop_name,
        farm_id: parsed.data.farm_id,
        variety: form.variety.trim() || null,
        planting_date: form.planting_date || null,
        expected_harvest_date: form.expected_harvest_date || null,
        status: form.status,
        area: form.area ? Number(form.area) : null,
      };
      if (editing) {
        const { error } = await supabase.from("crops").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("crops").insert({ ...payload, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["crops"] });
      setOpen(false);
      toast.success(editing ? "Crop updated." : "Crop added.");
    },
    onError: (e) => { if ((e as Error).message !== "validation") toast.error(errorMessage(e, "Could not save the crop.")); },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("crops").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crops"] }); toast.success("Crop deleted."); },
    onError: (e) => toast.error(errorMessage(e, "Could not delete the crop.")),
  });

  const noFarms = (farms ?? []).length === 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("nav.crops")}</h1>
          <p className="text-sm text-muted-foreground">Track each crop's season, health and scan history.</p>
        </div>
        <Button onClick={startAdd} disabled={noFarms}><Plus className="mr-2 h-4 w-4" /> Add crop</Button>
      </header>

      {noFarms && !isLoading && (
        <EmptyState icon={<Sprout className="h-6 w-6" />} title="Add a farm first"
          description="Crops belong to a farm, so create a farm before adding crops."
          action={<Button asChild><Link to="/app/farms">Go to farms</Link></Button>} />
      )}

      {isLoading && <LoadingCards />}
      {error && <ErrorState message="Could not load your crops." onRetry={() => refetch()} />}

      {!isLoading && !error && !noFarms && (data ?? []).length === 0 && (
        <EmptyState icon={<Sprout className="h-6 w-6" />} title="No crops yet"
          description="Add a crop to build a health timeline from every scan."
          action={<Button onClick={startAdd}>Add a crop</Button>} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((c) => (
          <Card key={c.id} className="space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{c.crop_name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  {c.variety || "No variety"} · {(c as Crop & { farms?: { name: string } }).farms?.name ?? "Farm"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon" variant="ghost" onClick={() => startEdit(c)} aria-label={`Edit ${c.crop_name}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label={`Delete ${c.crop_name}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {c.crop_name}?</AlertDialogTitle>
                      <AlertDialogDescription>Its health records will be removed too. This cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove.mutate(c.id)}>{t("common.delete")}</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant={c.status === "active" ? "default" : "secondary"} className="capitalize">{c.status}</Badge>
              <Badge variant="outline">Planted {formatDate(c.planting_date)}</Badge>
            </div>
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link to={`/app/crops/${c.id}`}>View health timeline</Link>
            </Button>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit crop" : "Add a crop"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="c-name">Crop name</Label>
              <Input id="c-name" placeholder="e.g. Tomato" value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
              {errors.crop_name && <p className="text-sm text-destructive">{errors.crop_name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-farm">Farm</Label>
              <Select value={form.farm_id} onValueChange={(v) => setForm({ ...form, farm_id: v })}>
                <SelectTrigger id="c-farm"><SelectValue placeholder="Select a farm" /></SelectTrigger>
                <SelectContent>{(farms ?? []).map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
              </Select>
              {errors.farm_id && <p className="text-sm text-destructive">{errors.farm_id}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="c-variety">Variety ({t("common.optional")})</Label>
                <Input id="c-variety" value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="c-status">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger id="c-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="harvested">Harvested</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="c-plant">Planting date</Label>
                <Input id="c-plant" type="date" value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="c-harvest">Expected harvest</Label>
                <Input id="c-harvest" type="date" value={form.expected_harvest_date}
                  onChange={(e) => setForm({ ...form, expected_harvest_date: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
