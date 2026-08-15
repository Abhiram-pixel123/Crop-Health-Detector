import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { SeverityBadge } from "@/components/common/indicators";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDate, logAdminAction } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";

type Disease = {
  id: string; name: string; crop: string | null; description: string | null; symptoms: string | null;
  severity: string; prevention: string | null; recommendations: string | null; source: string | null;
  status: string; updated_at: string;
};

const empty = {
  name: "", crop: "", description: "", symptoms: "", severity: "moderate",
  prevention: "", recommendations: "", source: "", status: "active",
};

export default function AdminDiseases() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [cropFilter, setCropFilter] = useState("all");
  const [editing, setEditing] = useState<Disease | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "diseases"],
    queryFn: async () => {
      const { data, error } = await supabase.from("diseases").select("*").order("name");
      if (error) throw error;
      return data as Disease[];
    },
  });

  const crops = useMemo(
    () => [...new Set((data ?? []).map((d) => d.crop).filter(Boolean) as string[])].sort(),
    [data],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((d) => {
      if (q && !d.name.toLowerCase().includes(q) && !(d.symptoms ?? "").toLowerCase().includes(q)) return false;
      if (cropFilter !== "all" && d.crop !== cropFilter) return false;
      return true;
    });
  }, [data, search, cropFilter]);

  const startCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (d: Disease) => {
    setEditing(d);
    setForm({
      name: d.name, crop: d.crop ?? "", description: d.description ?? "", symptoms: d.symptoms ?? "",
      severity: d.severity, prevention: d.prevention ?? "", recommendations: d.recommendations ?? "",
      source: d.source ?? "", status: d.status,
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error("Disease name is required."); return; }
    setSaving(true);
    const payload = {
      name: form.name.trim(), crop: form.crop.trim() || null, description: form.description.trim() || null,
      symptoms: form.symptoms.trim() || null, severity: form.severity, prevention: form.prevention.trim() || null,
      recommendations: form.recommendations.trim() || null, source: form.source.trim() || null,
      status: form.status, updated_by: user?.id ?? null,
    };
    const { error } = editing
      ? await supabase.from("diseases").update(payload).eq("id", editing.id)
      : await supabase.from("diseases").insert({ ...payload, created_by: user?.id ?? null });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await logAdminAction(editing ? "Updated disease information" : "Added disease", "disease", editing?.id ?? form.name);
    toast.success(editing ? "Disease updated." : "Disease added.");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin", "diseases"] });
  };

  const toggleStatus = async (d: Disease) => {
    const status = d.status === "active" ? "disabled" : "active";
    const { error } = await supabase.from("diseases").update({ status, updated_by: user?.id ?? null }).eq("id", d.id);
    if (error) { toast.error(error.message); return; }
    await logAdminAction("Updated disease information", "disease", d.id, { status });
    qc.invalidateQueries({ queryKey: ["admin", "diseases"] });
  };

  return (
    <>
      <PageHeader
        title="Disease database"
        description="Reference entries used across Farmflow. Always cite a credible agricultural source."
        action={<Button onClick={startCreate}>Add disease</Button>}
      />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Search disease or symptom" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search diseases" />
        <Select value={cropFilter} onValueChange={setCropFilter}>
          <SelectTrigger className="sm:w-52"><SelectValue placeholder="Crop" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All crops</SelectItem>
            {crops.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </Card>

      {isLoading && <LoadingRows count={4} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Disease</th><th className="p-3">Crop</th><th className="p-3">Severity</th>
                <th className="p-3">Source</th><th className="p-3">Status</th><th className="p-3">Updated</th><th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No disease entries yet. Add the diseases your region deals with most.</td></tr>
              )}
              {rows.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium">{d.name}</p>
                    {d.symptoms && <p className="max-w-md truncate text-xs text-muted-foreground">{d.symptoms}</p>}
                  </td>
                  <td className="p-3 capitalize">{d.crop ?? "—"}</td>
                  <td className="p-3"><SeverityBadge severity={d.severity} /></td>
                  <td className="p-3 max-w-[200px] truncate text-xs text-muted-foreground">{d.source ?? "Not cited"}</td>
                  <td className="p-3"><StatusBadge status={d.status} /></td>
                  <td className="p-3 text-muted-foreground">{fmtDate(d.updated_at)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => startEdit(d)}>Edit</Button>
                      <Button size="sm" variant="outline" onClick={() => toggleStatus(d)}>{d.status === "active" ? "Disable" : "Enable"}</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit disease" : "Add disease"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="d-name">Name</Label>
                <Input id="d-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} /></div>
              <div className="space-y-2"><Label htmlFor="d-crop">Crop</Label>
                <Input id="d-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} maxLength={80} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="d-desc">Description</Label>
              <Textarea id="d-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} /></div>
            <div className="space-y-2"><Label htmlFor="d-symp">Symptoms</Label>
              <Textarea id="d-symp" rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} maxLength={2000} /></div>
            <div className="space-y-2"><Label htmlFor="d-prev">Prevention</Label>
              <Textarea id="d-prev" rows={2} value={form.prevention} onChange={(e) => setForm({ ...form, prevention: e.target.value })} maxLength={2000} /></div>
            <div className="space-y-2"><Label htmlFor="d-rec">Recommended actions</Label>
              <Textarea id="d-rec" rows={2} value={form.recommendations} onChange={(e) => setForm({ ...form, recommendations: e.target.value })} maxLength={2000} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="d-sev">Severity</Label>
                <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                  <SelectTrigger id="d-sev"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem><SelectItem value="moderate">Moderate</SelectItem><SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select></div>
              <div className="space-y-2"><Label htmlFor="d-status">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger id="d-status"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="disabled">Disabled</SelectItem></SelectContent>
                </Select></div>
            </div>
            <div className="space-y-2"><Label htmlFor="d-src">Source / reference</Label>
              <Input id="d-src" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} maxLength={300}
                placeholder="e.g. ICAR advisory, FAO plant health guide" /></div>
            <Button onClick={save} disabled={saving} className="w-full">{editing ? "Save changes" : "Add disease"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
