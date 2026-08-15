import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDate, logAdminAction, useMyRoles } from "@/hooks/useAdmin";

const STAGES = ["development", "testing", "staging", "production", "retired"] as const;

export default function AdminAiModels() {
  const qc = useQueryClient();
  const { isSuperAdmin } = useMyRoles();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", version: "", provider: "", stage: "development", notes: "" });

  const models = useQuery({
    queryKey: ["admin", "models"],
    queryFn: async () => {
      const [m, scans, feedback] = await Promise.all([
        supabase.from("ai_models").select("*").order("created_at", { ascending: false }),
        supabase.from("plant_scans").select("model_version,confidence,status"),
        supabase.from("model_feedback").select("id,model_version,status,original_prediction,corrected_label"),
      ]);
      if (m.error) throw m.error;
      return { models: m.data ?? [], scans: scans.data ?? [], feedback: feedback.data ?? [] };
    },
  });

  const stats = (version: string, name: string) => {
    const rows = (models.data?.scans ?? []).filter((s) => s.model_version === version || s.model_version === `${name}:${version}`);
    const withConf = rows.filter((r) => r.confidence != null);
    return {
      predictions: rows.length,
      avgConfidence: withConf.length ? Math.round(withConf.reduce((s, r) => s + Number(r.confidence), 0) / withConf.length) : null,
    };
  };

  const save = async () => {
    if (!form.name.trim() || !form.version.trim()) { toast.error("Name and version are required."); return; }
    const { error } = await supabase.from("ai_models").insert({
      name: form.name.trim(), version: form.version.trim(), provider: form.provider.trim() || null,
      stage: form.stage, notes: form.notes.trim() || null,
      deployed_at: form.stage === "production" ? new Date().toISOString() : null,
    });
    if (error) { toast.error(error.message); return; }
    await logAdminAction("Registered AI model", "ai_model", `${form.name}@${form.version}`);
    toast.success("Model registered.");
    setOpen(false);
    setForm({ name: "", version: "", provider: "", stage: "development", notes: "" });
    qc.invalidateQueries({ queryKey: ["admin", "models"] });
  };

  const changeStage = async (id: string, stage: string, label: string) => {
    const { error } = await supabase.from("ai_models").update({
      stage, deployed_at: stage === "production" ? new Date().toISOString() : null,
    }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await logAdminAction("Updated AI model", "ai_model", id, { stage });
    toast.success(`${label} moved to ${stage}.`);
    qc.invalidateQueries({ queryKey: ["admin", "models"] });
  };

  const pendingReviews = (models.data?.feedback ?? []).filter((f) => f.status === "needs_review").length;

  return (
    <>
      <PageHeader
        title="AI models"
        description="Model registry, deployment stages and live prediction monitoring."
        action={isSuperAdmin && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button>Register model</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Register a model version</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="space-y-2"><Label htmlFor="m-name">Model name</Label>
                  <Input id="m-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} /></div>
                <div className="space-y-2"><Label htmlFor="m-version">Version</Label>
                  <Input id="m-version" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} maxLength={40} /></div>
                <div className="space-y-2"><Label htmlFor="m-provider">Provider</Label>
                  <Input id="m-provider" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} maxLength={80} /></div>
                <div className="space-y-2"><Label htmlFor="m-stage">Stage</Label>
                  <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v })}>
                    <SelectTrigger id="m-stage"><SelectValue /></SelectTrigger>
                    <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                  </Select></div>
                <div className="space-y-2"><Label htmlFor="m-notes">Notes</Label>
                  <Textarea id="m-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} maxLength={1000} /></div>
                <Button onClick={save} className="w-full">Save to registry</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      />

      <Card className="mb-4 p-4 text-sm text-muted-foreground">
        MLOps pipeline: data collection → validation → training → evaluation → registry → deployment → monitoring → feedback → retraining.
        Accuracy, precision, recall and F1 stay blank until real evaluation runs are recorded — Farmflow never displays estimated metrics.
        {pendingReviews > 0 && <span className="ml-1 font-medium text-foreground">{pendingReviews} prediction(s) awaiting expert review.</span>}
      </Card>

      {models.isLoading && <LoadingRows count={4} />}
      {models.error && <ErrorState message={(models.error as Error).message} onRetry={() => models.refetch()} />}

      {!models.isLoading && !models.error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Model</th><th className="p-3">Version</th><th className="p-3">Stage</th>
                <th className="p-3">Predictions</th><th className="p-3">Avg confidence</th>
                <th className="p-3">Accuracy / P / R / F1</th><th className="p-3">Created</th><th className="p-3">Deployed</th>
                {isSuperAdmin && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(models.data?.models ?? []).length === 0 && (
                <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">No models registered yet. Register the model version used by the Plant Doctor to start tracking performance.</td></tr>
              )}
              {(models.data?.models ?? []).map((m) => {
                const s = stats(m.version, m.name);
                return (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{m.name}<p className="text-xs text-muted-foreground">{m.provider ?? "—"}</p></td>
                    <td className="p-3 font-mono text-xs">{m.version}</td>
                    <td className="p-3"><StatusBadge status={m.stage} /></td>
                    <td className="p-3 tabular-nums">{s.predictions}</td>
                    <td className="p-3 tabular-nums">{s.avgConfidence == null ? "—" : `${s.avgConfidence}%`}</td>
                    <td className="p-3 tabular-nums text-muted-foreground">
                      {[m.accuracy, m.precision_score, m.recall_score, m.f1_score].every((v) => v == null)
                        ? "No evaluation data"
                        : [m.accuracy, m.precision_score, m.recall_score, m.f1_score].map((v) => (v == null ? "—" : Number(v).toFixed(2))).join(" / ")}
                    </td>
                    <td className="p-3 text-muted-foreground">{fmtDate(m.created_at)}</td>
                    <td className="p-3 text-muted-foreground">{fmtDate(m.deployed_at)}</td>
                    {isSuperAdmin && (
                      <td className="p-3">
                        <div className="flex justify-end gap-2">
                          {m.stage !== "production" && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild><Button size="sm">Deploy</Button></AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Promote {m.name} {m.version} to production?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This model version becomes the reference production model for prediction monitoring. The change is recorded in the audit log.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => changeStage(m.id, "production", m.name)}>Deploy</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                          {m.stage === "production" && (
                            <Button size="sm" variant="outline" onClick={() => changeStage(m.id, "staging", m.name)}>Rollback</Button>
                          )}
                          {m.stage !== "retired" && (
                            <Button size="sm" variant="outline" onClick={() => changeStage(m.id, "retired", m.name)}>Retire</Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
