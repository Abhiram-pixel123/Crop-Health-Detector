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
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDateTime, logAdminAction } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";

type Article = {
  id: string; disease_name: string; crop: string | null; symptoms: string | null; prevention: string | null;
  recommended_actions: string | null; severity: string; notes: string | null; sources: string | null;
  status: string; updated_at: string; updated_by: string | null;
};

const empty = {
  disease_name: "", crop: "", symptoms: "", prevention: "", recommended_actions: "",
  severity: "moderate", notes: "", sources: "", status: "draft",
};

export default function AdminKnowledgeBase() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "knowledge"],
    queryFn: async () => {
      const { data, error } = await supabase.from("knowledge_articles").select("*").order("updated_at", { ascending: false });
      if (error) throw error;
      return data as Article[];
    },
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((a) => !q || a.disease_name.toLowerCase().includes(q) || (a.crop ?? "").toLowerCase().includes(q));
  }, [data, search]);

  const startEdit = (a: Article) => {
    setEditing(a);
    setForm({
      disease_name: a.disease_name, crop: a.crop ?? "", symptoms: a.symptoms ?? "", prevention: a.prevention ?? "",
      recommended_actions: a.recommended_actions ?? "", severity: a.severity, notes: a.notes ?? "",
      sources: a.sources ?? "", status: a.status,
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.disease_name.trim()) { toast.error("Disease name is required."); return; }
    if (form.status === "published" && !form.sources.trim()) {
      toast.error("Cite at least one source before publishing.");
      return;
    }
    setSaving(true);
    const payload = {
      disease_name: form.disease_name.trim(), crop: form.crop.trim() || null, symptoms: form.symptoms.trim() || null,
      prevention: form.prevention.trim() || null, recommended_actions: form.recommended_actions.trim() || null,
      severity: form.severity, notes: form.notes.trim() || null, sources: form.sources.trim() || null,
      status: form.status, updated_by: user?.id ?? null,
    };
    const { error } = editing
      ? await supabase.from("knowledge_articles").update(payload).eq("id", editing.id)
      : await supabase.from("knowledge_articles").insert(payload);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await logAdminAction(editing ? "Updated knowledge article" : "Created knowledge article", "knowledge_article", editing?.id ?? form.disease_name);
    toast.success("Saved.");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin", "knowledge"] });
  };

  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Reviewed agronomic guidance. Articles must cite a source before they can be published."
        action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>New article</Button>}
      />

      <Card className="mb-4 p-4">
        <Input placeholder="Search article" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search knowledge base" />
      </Card>

      {isLoading && <LoadingRows count={4} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Disease</th><th className="p-3">Crop</th><th className="p-3">Severity</th>
                <th className="p-3">Sources</th><th className="p-3">Status</th><th className="p-3">Last updated</th><th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No articles yet. Draft your first agronomic guidance entry.</td></tr>
              )}
              {rows.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{a.disease_name}</td>
                  <td className="p-3 capitalize">{a.crop ?? "—"}</td>
                  <td className="p-3 capitalize">{a.severity}</td>
                  <td className="p-3 max-w-[220px] truncate text-xs text-muted-foreground">{a.sources ?? "Not cited"}</td>
                  <td className="p-3"><StatusBadge status={a.status} /></td>
                  <td className="p-3 text-muted-foreground">{fmtDateTime(a.updated_at)}</td>
                  <td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => startEdit(a)}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit article" : "New article"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="k-name">Disease name</Label>
                <Input id="k-name" value={form.disease_name} onChange={(e) => setForm({ ...form, disease_name: e.target.value })} maxLength={120} /></div>
              <div className="space-y-2"><Label htmlFor="k-crop">Crop</Label>
                <Input id="k-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} maxLength={80} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="k-symp">Symptoms</Label>
              <Textarea id="k-symp" rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} maxLength={3000} /></div>
            <div className="space-y-2"><Label htmlFor="k-prev">Prevention</Label>
              <Textarea id="k-prev" rows={2} value={form.prevention} onChange={(e) => setForm({ ...form, prevention: e.target.value })} maxLength={3000} /></div>
            <div className="space-y-2"><Label htmlFor="k-rec">Recommended actions</Label>
              <Textarea id="k-rec" rows={2} value={form.recommended_actions} onChange={(e) => setForm({ ...form, recommended_actions: e.target.value })} maxLength={3000} /></div>
            <div className="space-y-2"><Label htmlFor="k-notes">Additional notes</Label>
              <Textarea id="k-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={2000} /></div>
            <div className="space-y-2"><Label htmlFor="k-src">Sources</Label>
              <Textarea id="k-src" rows={2} value={form.sources} onChange={(e) => setForm({ ...form, sources: e.target.value })} maxLength={1000} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="k-sev">Severity</Label>
                <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                  <SelectTrigger id="k-sev"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="moderate">Moderate</SelectItem><SelectItem value="high">High</SelectItem></SelectContent>
                </Select></div>
              <div className="space-y-2"><Label htmlFor="k-status">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger id="k-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="in_review">In review</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select></div>
            </div>
            <Button onClick={save} disabled={saving} className="w-full">Save article</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
