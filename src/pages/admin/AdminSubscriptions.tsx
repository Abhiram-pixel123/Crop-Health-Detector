import { useQuery } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { PageHeader, StatCard, TableShell, StatusBadge } from "@/components/admin/AdminUI";
import { ErrorState, LoadingCards } from "@/components/common/states";
import { fmtDate } from "@/hooks/useAdmin";

export default function AdminSubscriptions() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "subscriptions"],
    queryFn: async () => {
      const [subs, profiles] = await Promise.all([
        supabase.from("subscriptions").select("*").order("created_at", { ascending: false }),
        supabase.from("profiles").select("user_id"),
      ]);
      if (subs.error) throw subs.error;
      return { subs: subs.data ?? [], totalUsers: (profiles.data ?? []).length };
    },
  });

  if (isLoading) return <LoadingCards count={4} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const subs = data?.subs ?? [];
  const count = (fn: (s: typeof subs[number]) => boolean) => subs.filter(fn).length;
  const paid = count((s) => s.plan !== "free");

  return (
    <>
      <PageHeader title="Subscriptions" description="Plan distribution and lifecycle. Billing is not connected yet." />

      <Card className="mb-6 flex items-start gap-3 border-amber-500/30 bg-amber-500/5 p-4 text-sm">
        <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p><span className="font-medium">Payment integration not configured.</span>{" "}
          Plans are tracked in the database so the platform is ready for Stripe or Razorpay, but no payments are processed and no transactions exist.</p>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Free users" value={(data?.totalUsers ?? 0) - paid} hint="Accounts without a paid plan record" />
        <StatCard label="Pro" value={count((s) => s.plan === "pro")} />
        <StatCard label="Business" value={count((s) => s.plan === "business")} />
        <StatCard label="Trials" value={count((s) => s.status === "trialing")} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="Active subscriptions" value={count((s) => s.status === "active" && s.plan !== "free")} />
        <StatCard label="Cancelled" value={count((s) => s.status === "cancelled")} />
      </div>

      <TableShell>
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="p-3">Subscription</th><th className="p-3">Plan</th><th className="p-3">Status</th><th className="p-3">Trial ends</th><th className="p-3">Created</th></tr>
          </thead>
          <tbody>
            {subs.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No subscription records yet — every account is on the free tier.</td></tr>
            )}
            {subs.map((s) => (
              <tr key={s.id} className="border-b last:border-0">
                <td className="p-3 font-mono text-xs text-muted-foreground">{s.id.slice(0, 8)}</td>
                <td className="p-3 capitalize">{s.plan}</td>
                <td className="p-3"><StatusBadge status={s.status} /></td>
                <td className="p-3 text-muted-foreground">{fmtDate(s.trial_ends_at)}</td>
                <td className="p-3 text-muted-foreground">{fmtDate(s.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </>
  );
}
