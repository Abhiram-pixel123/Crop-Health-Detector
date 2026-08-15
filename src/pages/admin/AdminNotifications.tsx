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
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { adminApi, fmtDateTime } from "@/hooks/useAdmin";

export default function AdminNotifications() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: "", message: "", audience: "all", crop: "", region: "", priority: "normal", startsAt: "", endsAt: "",
  });
  const [sending, setSending] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "platform-notifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("platform_notifications").select("*").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });

  const send = async () => {
    if (!form.title.trim()) { toast.error("A title is required."); return; }
    setSending(true);
    try {
      const res = await adminApi<{ delivered: number }>("broadcast", {
        title: form.title.trim(),
        message: form.message.trim() || undefined,
        audience: form.audience,
        crop: form.audience === "crop" ? form.crop.trim() : undefined,
        region: form.audience === "region" ? form.region.trim() : undefined,
        priority: form.priority,
        startsAt: form.startsAt || undefined,
        endsAt: form.endsAt || undefined,
      });
      toast.success(`Notification delivered to ${res.delivered} user(s).`);
      setForm({ title: "", message: "", audience: "all", crop: "", region: "", priority: "normal", startsAt: "", endsAt: "" });
      qc.invalidateQueries({ queryKey: ["admin", "platform-notifications"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader title="Notifications" description="Send platform announcements and advisories. Recipient identities are never listed." />

      <Card className="mb-6 space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="n-title">Title</Label>
            <Input id="n-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={140} /></div>
          <div className="space-y-2"><Label htmlFor="n-priority">Priority</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger id="n-priority"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="high">High</SelectItem></SelectContent>
            </Select></div>
        </div>
        <div className="space-y-2"><Label htmlFor="n-message">Message</Label>
          <Textarea id="n-message" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={2000} /></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2"><Label htmlFor="n-audience">Target audience</Label>
            <Select value={form.audience} onValueChange={(v) => setForm({ ...form, audience: v })}>
              <SelectTrigger id="n-audience"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All active users</SelectItem>
                <SelectItem value="crop">Users growing a crop</SelectItem>
                <SelectItem value="region">Users in a region</SelectItem>
              </SelectContent>
            </Select></div>
          {form.audience === "crop" && (
            <div className="space-y-2"><Label htmlFor="n-crop">Crop</Label>
              <Input id="n-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} maxLength={80} placeholder="e.g. tomato" /></div>
          )}
          {form.audience === "region" && (
            <div className="space-y-2"><Label htmlFor="n-region">Region</Label>
              <Input id="n-region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} maxLength={120} placeholder="e.g. Telangana" /></div>
          )}
          <div className="space-y-2"><Label htmlFor="n-start">Starts</Label>
            <Input id="n-start" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="n-end">Ends</Label>
            <Input id="n-end" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild><Button disabled={sending}>Send notification</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Send this notification?</AlertDialogTitle>
              <AlertDialogDescription>
                Every targeted farmer receives this message in their in-app notification centre immediately. The action is recorded in the audit log.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={send}>Send</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>

      {isLoading && <LoadingRows count={3} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="p-3">Title</th><th className="p-3">Audience</th><th className="p-3">Priority</th><th className="p-3">Delivered</th><th className="p-3">Window</th><th className="p-3">Sent</th></tr>
            </thead>
            <tbody>
              {(data ?? []).length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No announcements sent yet.</td></tr>}
              {(data ?? []).map((n) => (
                <tr key={n.id} className="border-b last:border-0">
                  <td className="p-3"><p className="font-medium">{n.title}</p><p className="max-w-md truncate text-xs text-muted-foreground">{n.message}</p></td>
                  <td className="p-3 capitalize">{n.audience}{n.crop ? ` · ${n.crop}` : ""}{n.region ? ` · ${n.region}` : ""}</td>
                  <td className="p-3"><StatusBadge status={n.priority} /></td>
                  <td className="p-3 tabular-nums">{n.delivered_count}</td>
                  <td className="p-3 text-xs text-muted-foreground">{n.starts_at ? fmtDateTime(n.starts_at) : "—"} → {n.ends_at ? fmtDateTime(n.ends_at) : "—"}</td>
                  <td className="p-3 text-muted-foreground">{fmtDateTime(n.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
