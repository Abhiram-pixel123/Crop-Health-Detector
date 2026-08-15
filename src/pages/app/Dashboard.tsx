import { Link } from "react-router-dom";
import { Camera, Sprout, Tractor, Activity, ArrowRight } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/LanguageProvider";
import { useCrops, useFarms, useHealthRecords, useScans } from "@/hooks/useFarmData";
import { useProfile } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingCards } from "@/components/common/states";
import { SeverityBadge } from "@/components/common/indicators";
import { formatDate, healthTone } from "@/lib/farmflow";
import { cn } from "@/lib/utils";

function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string | number; tone?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={cn("text-2xl font-semibold tabular-nums", tone)}>{value}</p>
        </div>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { t } = useI18n();
  const { data: profile } = useProfile();
  const farms = useFarms();
  const crops = useCrops();
  const scans = useScans(10);
  const records = useHealthRecords();

  const loading = farms.isLoading || crops.isLoading || scans.isLoading;
  const error = farms.error || crops.error || scans.error;

  const scored = (scans.data ?? []).filter((s) => s.health_score != null);
  const avgHealth = scored.length ? Math.round(scored.reduce((a, s) => a + (s.health_score ?? 0), 0) / scored.length) : null;

  const trend = (records.data ?? []).map((r) => ({
    date: new Date(r.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    health: r.health_score,
  }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {profile?.full_name ? `Welcome back, ${profile.full_name.split(" ")[0]}` : t("dash.title")}
          </h1>
          <p className="text-sm text-muted-foreground">Here is how your farms are doing today.</p>
        </div>
        <Button asChild><Link to="/app/plant-doctor"><Camera className="mr-2 h-4 w-4" />{t("cta.scan")}</Link></Button>
      </header>

      {error && <ErrorState message="Could not load your farm data." onRetry={() => { farms.refetch(); crops.refetch(); scans.refetch(); }} />}
      {loading && <LoadingCards count={4} />}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat icon={<Tractor className="h-5 w-5" />} label={t("dash.farms")} value={farms.data?.length ?? 0} />
            <Stat icon={<Sprout className="h-5 w-5" />} label={t("dash.activeCrops")}
              value={(crops.data ?? []).filter((c) => c.status === "active").length} />
            <Stat icon={<Camera className="h-5 w-5" />} label={t("dash.scans")} value={scans.data?.length ?? 0} />
            <Stat icon={<Activity className="h-5 w-5" />} label={t("dash.avgHealth")}
              value={avgHealth == null ? "—" : `${avgHealth}%`} tone={healthTone(avgHealth)} />
          </div>

          {(farms.data ?? []).length === 0 && (
            <EmptyState
              icon={<Tractor className="h-6 w-6" />}
              title="Add your first farm"
              description="Farms unlock weather intelligence, crop tracking and grounded AI advice."
              action={<Button asChild><Link to="/app/farms">Add a farm</Link></Button>}
            />
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="mb-4 text-lg font-semibold">{t("dash.healthTrend")}</h2>
              {trend.length < 2 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Scan a crop at least twice to see how its health changes over time.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Line type="monotone" dataKey="health" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">{t("dash.recentScans")}</h2>
                <Link to="/app/scans" className="flex items-center gap-1 text-sm text-primary hover:underline">
                  All scans <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {(scans.data ?? []).length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No scans yet — upload a leaf photo to get started.</p>
              ) : (
                <ul className="divide-y">
                  {(scans.data ?? []).slice(0, 6).map((s) => (
                    <li key={s.id}>
                      <Link to={`/app/scans/${s.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{s.disease_detected || "Diagnosis"}</p>
                          <p className="text-xs text-muted-foreground">{s.crop_detected || "Crop"} · {formatDate(s.created_at)}</p>
                        </div>
                        <SeverityBadge severity={s.severity} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
