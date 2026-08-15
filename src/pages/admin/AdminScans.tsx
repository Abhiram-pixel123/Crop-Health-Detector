import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { SeverityBadge } from "@/components/common/indicators";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDateTime, logAdminAction } from "@/hooks/useAdmin";
import { useAuth } from "@/hooks/useAuth";

type Scan = {
  id: string; created_at: string; status: string; crop_detected: string | null; disease_detected: string | null;
  confidence: number | null; severity: string | null; model_version: string | null; health_score: number | null;
  explanation: string | null; symptoms: string | null; image_path: string | null;
};

export default function AdminScans() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Scan | null>(null);
  const [correction, setCorrection] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "scans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("plant_scans")
        .select("id,created_at,status,crop_detected,disease_detected,confidence,severity,model_version,health_score,explanation,symptoms,image_path")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return data as Scan[];
    },
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((s) => {
      if (q && !(s.disease_detected ?? "").toLowerCase().includes(q) && !(s.crop_detected ?? "").toLowerCase().includes(q)) return false;
      if (severity !== "all" && (s.severity ?? "unknown") !== severity) return false;
      if (status !== "all" && s.status !== status) return false;
      return true;
    });
  }, [data, search, severity, status]);

  const flagForReview = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("model_feedback").insert({
        scan_id: selected.id,
        original_prediction: selected.disease_detected,
        original_confidence: selected.confidence,
        corrected_label: correction.trim() || null,
        model_version: selected.model_version,
        status: correction.trim() ? "corrected" : "needs_review",
        reviewer_id: user?.id ?? null,
        reviewed_at: correction.trim() ? new Date().toISOString() : null,
        notes: notes.trim() || null,
      });
      if (error) throw error;
      await logAdminAction("Reviewed AI prediction", "scan", selected.id, { corrected: !!correction.trim() });
      toast.success("Review recorded for model retraining.");
      setSelected(null); setCorrection(""); setNotes("");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="AI scans" description="Prediction monitoring. Owner identities are not shown — reviews focus on model quality." />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Search crop or disease" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search scans" />
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="unknown">Unknown</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="complete">Complete</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {isLoading && <LoadingRows count={6} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Scan</th><th className="p-3">Crop</th><th className="p-3">Prediction</th>
                <th className="p-3">Confidence</th><th className="p-3">Severity</th><th className="p-3">Model</th>
                <th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">No scans match these filters.</td></tr>}
              {rows.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs text-muted-foreground">{s.id.slice(0, 8)}</td>
                  <td className="p-3 capitalize">{s.crop_detected ?? "—"}</td>
                  <td className="p-3">{s.disease_detected ?? "—"}</td>
                  <td className="p-3 tabular-nums">{s.confidence == null ? "—" : `${Math.round(Number(s.confidence))}%`}</td>
                  <td className="p-3">{s.severity ? <SeverityBadge severity={s.severity} /> : "—"}</td>
                  <td className="p-3 text-xs text-muted-foreground">{s.model_version ?? "—"}</td>
                  <td className="p-3"><StatusBadge status={s.status} /></td>
                  <td className="p-3 text-muted-foreground">{fmtDateTime(s.created_at)}</td>
                  <td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => setSelected(s)}>Inspect</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) { setSelected(null); setCorrection(""); setNotes(""); } }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Scan {selected?.id.slice(0, 8)}</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <dl className="space-y-2">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Prediction</dt><dd>{selected.disease_detected ?? "—"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Confidence</dt><dd>{selected.confidence == null ? "—" : `${Math.round(Number(selected.confidence))}%`}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Health score</dt><dd>{selected.health_score ?? "—"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Model version</dt><dd>{selected.model_version ?? "—"}</dd></div>
              </dl>
              {selected.symptoms && <p className="text-muted-foreground">{selected.symptoms}</p>}
              {selected.explanation && <p className="text-muted-foreground">{selected.explanation}</p>}
              <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                Scan images stay in the private storage bucket and are only accessible to the farmer who uploaded them.
              </p>

              <div className="space-y-3 border-t pt-4">
                <p className="font-medium">Expert review</p>
                <div className="space-y-2">
                  <Label htmlFor="correction">Corrected label (optional)</Label>
                  <Input id="correction" value={correction} onChange={(e) => setCorrection(e.target.value)} placeholder="e.g. Tomato Late Blight" maxLength={120} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="review-notes">Notes</Label>
                  <Textarea id="review-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} rows={3} />
                </div>
                <Button onClick={flagForReview} disabled={saving}>
                  {correction.trim() ? "Save correction" : "Flag for review"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
