import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Camera } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useHealthRecords, useScans } from "@/hooks/useFarmData";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { SeverityBadge, RiskBadge } from "@/components/common/indicators";
import { formatDate } from "@/lib/farmflow";

export default function CropDetail() {
  const { id } = useParams<{ id: string }>();

  const crop = useQuery({
    queryKey: ["crop", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("crops").select("*, farms(name, location)").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const records = useHealthRecords(id);
  const scans = useScans(30, id);

  const trend = (records.data ?? []).map((r) => ({
    date: new Date(r.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    health: r.health_score,
  }));

  const latest = records.data?.[records.data.length - 1];
  const previous = records.data?.[records.data.length - 2];
  const delta = latest && previous ? latest.health_score - previous.health_score : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/app/crops"><ArrowLeft className="mr-2 h-4 w-4" /> Back to crops</Link>
      </Button>

      {crop.isLoading && <LoadingRows />}
      {crop.error && <ErrorState message="Could not load this crop." onRetry={() => crop.refetch()} />}
      {!crop.isLoading && !crop.error && !crop.data && <ErrorState message="This crop no longer exists." />}

      {crop.data && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold">{crop.data.crop_name}</h1>
              <p className="text-sm text-muted-foreground">
                {crop.data.variety || "No variety"} · {(crop.data as { farms?: { name: string } }).farms?.name} · planted {formatDate(crop.data.planting_date)}
              </p>
            </div>
            <Button asChild><Link to="/app/plant-doctor"><Camera className="mr-2 h-4 w-4" /> Scan this crop</Link></Button>
          </header>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">Latest health</p>
              <p className="text-2xl font-semibold">{latest ? `${latest.health_score}%` : "—"}</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">Change since last scan</p>
              <p className="text-2xl font-semibold">{delta == null ? "—" : `${delta > 0 ? "+" : ""}${delta}%`}</p>
              {delta != null && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {delta < 0 ? "Leaf condition is deteriorating — review the newest diagnosis." : "Condition is stable or improving."}
                </p>
              )}
            </Card>
            <Card className="flex flex-col justify-center p-5">
              <p className="mb-2 text-sm text-muted-foreground">Current disease risk</p>
              <RiskBadge risk={latest?.disease_risk ?? undefined} />
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Health timeline</h2>
            {trend.length < 2 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Scan this crop on at least two different days to compare leaf condition over time.
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="health" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Scans for this crop</h2>
            {(scans.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No scans linked to this crop yet.</p>
            ) : (
              <ul className="divide-y">
                {(scans.data ?? []).map((s) => (
                  <li key={s.id}>
                    <Link to={`/app/scans/${s.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{s.disease_detected || "Diagnosis"}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(s.created_at)} · health {s.health_score ?? "—"}%</p>
                      </div>
                      <SeverityBadge severity={s.severity} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
