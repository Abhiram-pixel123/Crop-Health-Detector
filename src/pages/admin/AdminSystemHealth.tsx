import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader, HealthDot, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingCards } from "@/components/common/states";
import { useAdminQuery, fmtDateTime } from "@/hooks/useAdmin";

type Health = {
  checks: { service: string; status: string; detail: string }[];
  failures: { id: string; created_at: string; error_message: string | null }[];
};

export default function AdminSystemHealth() {
  const { data, isLoading, error, refetch, isFetching } = useAdminQuery<Health>(["admin", "health"], "health");

  if (isLoading) return <LoadingCards count={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <>
      <PageHeader
        title="System health"
        description="Live checks executed server-side against each dependency."
        action={<Button variant="outline" onClick={() => refetch()} disabled={isFetching}>{isFetching ? "Checking…" : "Re-run checks"}</Button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data!.checks.map((c) => (
          <Card key={c.service} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">{c.service}</p>
              <span className="flex items-center gap-2 text-sm capitalize"><HealthDot status={c.status} />{c.status}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{c.detail}</p>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent failed scans</h2>
      <TableShell>
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="p-3">Scan</th><th className="p-3">Error</th><th className="p-3">When</th></tr>
          </thead>
          <tbody>
            {data!.failures.length === 0 && <tr><td colSpan={3} className="p-8 text-center text-muted-foreground">No failures recorded. </td></tr>}
            {data!.failures.map((f) => (
              <tr key={f.id} className="border-b last:border-0">
                <td className="p-3 font-mono text-xs text-muted-foreground">{f.id.slice(0, 8)}</td>
                <td className="p-3">{f.error_message ?? "Unknown error"}</td>
                <td className="p-3 text-muted-foreground">{fmtDateTime(f.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </>
  );
}
