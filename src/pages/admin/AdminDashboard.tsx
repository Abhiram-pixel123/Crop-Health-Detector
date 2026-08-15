import { Users, Tractor, ScanLine, Brain, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader, StatCard, CountList, HealthDot } from "@/components/admin/AdminUI";
import { ErrorState, LoadingCards } from "@/components/common/states";
import { useAdminQuery } from "@/hooks/useAdmin";

type Overview = {
  users: { total: number; new7d: number; active30d: number; suspended: number };
  farms: { total: number; new30d: number; totalArea: number };
  crops: { total: number; active: number; byName: { name: string; count: number }[] };
  scans: {
    total: number; today: number; week: number; failed: number; healthy: number; diseased: number;
    avgConfidence: number;
    topDiseases: { name: string; count: number }[];
    severity: { name: string; count: number }[];
    topCrops: { name: string; count: number }[];
  };
  models: { total: number; production: number; pendingReview: number };
};

type Health = { checks: { service: string; status: string; detail: string }[] };

export default function AdminDashboard() {
  const overview = useAdminQuery<Overview>(["admin", "overview"], "overview");
  const health = useAdminQuery<Health>(["admin", "health", "summary"], "health");

  if (overview.isLoading) return <LoadingCards count={6} />;
  if (overview.error) return <ErrorState message={(overview.error as Error).message} onRetry={() => overview.refetch()} />;
  const d = overview.data!;

  return (
    <>
      <PageHeader title="Platform overview" description="Live figures read directly from the Farmflow database." />

      <section aria-labelledby="users-h" className="mb-6">
        <h2 id="users-h" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Users</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total users" value={d.users.total} icon={<Users className="h-4 w-4" />} />
          <StatCard label="Active (30 days)" value={d.users.active30d} hint="Signed in within 30 days" />
          <StatCard label="New (7 days)" value={d.users.new7d} />
          <StatCard label="Suspended" value={d.users.suspended} />
        </div>
      </section>

      <section aria-labelledby="farms-h" className="mb-6">
        <h2 id="farms-h" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Farms &amp; crops</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total farms" value={d.farms.total} icon={<Tractor className="h-4 w-4" />} />
          <StatCard label="New farms (30 days)" value={d.farms.new30d} />
          <StatCard label="Registered area" value={d.farms.totalArea ? d.farms.totalArea.toFixed(1) : "—"} hint="Sum of farm areas as entered by owners" />
          <StatCard label="Active crops" value={d.crops.active} hint={`${d.crops.total} total crop records`} />
        </div>
      </section>

      <section aria-labelledby="scans-h" className="mb-6">
        <h2 id="scans-h" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">AI scans</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total scans" value={d.scans.total} icon={<ScanLine className="h-4 w-4" />} />
          <StatCard label="Today" value={d.scans.today} />
          <StatCard label="This week" value={d.scans.week} />
          <StatCard label="Failed scans" value={d.scans.failed} icon={<AlertTriangle className="h-4 w-4" />} />
        </div>
      </section>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">Most scanned crops</h3>
          <CountList items={d.scans.topCrops} empty="No scans recorded yet." />
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">Most detected diseases</h3>
          <CountList items={d.scans.topDiseases} empty="No diagnoses recorded yet." />
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">Severity distribution</h3>
          <CountList items={d.scans.severity} empty="No severity data yet." />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">Healthy vs diseased scans</h3>
          {d.scans.total === 0 ? (
            <p className="text-sm text-muted-foreground">No scans recorded yet.</p>
          ) : (
            <CountList items={[{ name: "healthy (score ≥ 70)", count: d.scans.healthy }, { name: "diseased (score &lt; 70)", count: d.scans.diseased }]} empty="" />
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">Model registry</h3>
          <div className="space-y-2 text-sm">
            <p className="flex justify-between"><span className="text-muted-foreground">Registered models</span><span className="font-medium tabular-nums">{d.models.total}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">In production</span><span className="font-medium tabular-nums">{d.models.production}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Predictions awaiting review</span><span className="font-medium tabular-nums">{d.models.pendingReview}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Average confidence</span>
              <span className="font-medium tabular-nums">{d.scans.avgConfidence ? `${Math.round(d.scans.avgConfidence)}%` : "—"}</span></p>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Brain className="h-3.5 w-3.5" aria-hidden="true" /> Accuracy metrics appear once evaluation data is recorded.
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold">System status</h3>
          {health.isLoading && <p className="text-sm text-muted-foreground">Checking services…</p>}
          {health.error && <p className="text-sm text-destructive">Status checks unavailable.</p>}
          <ul className="space-y-2">
            {(health.data?.checks ?? []).map((c) => (
              <li key={c.service} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{c.service}</span>
                <span className="flex items-center gap-2 capitalize"><HealthDot status={c.status} />{c.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
