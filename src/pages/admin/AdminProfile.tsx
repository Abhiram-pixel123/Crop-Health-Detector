import { toast } from "sonner";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader, StatusBadge } from "@/components/admin/AdminUI";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMyRoles, ROLE_LABELS, fmtDateTime } from "@/hooks/useAdmin";

export default function AdminProfile() {
  const { user } = useAuth();
  const { roles } = useMyRoles();
  const [sending, setSending] = useState(false);

  const resetPassword = async () => {
    if (!user?.email) return;
    setSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    if (error) { toast.error("Could not send the reset email. Please try again."); return; }
    toast.success("Password reset link sent to your email.");
  };

  return (
    <>
      <PageHeader title="Admin profile" description="Your administrator identity and account security." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-semibold">Identity</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Email</dt><dd>{user?.email}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Roles</dt>
              <dd className="flex gap-1">{roles.length ? roles.map((r) => <StatusBadge key={r} status={ROLE_LABELS[r]} />) : "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Account created</dt><dd>{fmtDateTime(user?.created_at)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Last sign in</dt><dd>{fmtDateTime(user?.last_sign_in_at)}</dd></div>
          </dl>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-semibold">Security</h2>
          <p className="text-sm text-muted-foreground">
            Your password is stored and verified only by the authentication service — it is never held by Farmflow, never shown in the interface and never written to logs.
          </p>
          <Button variant="outline" onClick={resetPassword} disabled={sending}>
            {sending ? "Sending…" : "Send password reset link"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Multi-factor authentication is not enabled yet. The role model and audit trail are already in place to support it when you turn it on.
          </p>
        </Card>
      </div>
    </>
  );
}
