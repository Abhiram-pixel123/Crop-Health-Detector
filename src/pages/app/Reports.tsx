import { Download, FileBarChart } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCrops, useFarms, useScans } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingCards } from "@/components/common/states";
import { formatDate } from "@/lib/farmflow";
import { toast } from "sonner";

export default function Reports() {
  const farms = useFarms();
  const crops = useCrops();
  const scans = useScans(200);

  const loading = farms.isLoading || crops.isLoading || scans.isLoading;
  const error = farms.error || crops.error || scans.error;

  const bySeverity = ["none", "low", "moderate", "high", "critical"].map((s) => ({
    severity: s,
    count: (scans.data ?? []).filter((x) => x.severity === s).length,
  }));

  const topDiseases = Object.entries(
    (scans.data ?? []).reduce<Record<string, number>>((acc, s) => {
      const key = s.disease_detected?.trim();
      if (key) acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const exportCsv = () => {
    const rows = [
      ["Date", "Crop", "Disease", "Severity", "Confidence", "Health score"],
      ...(scans.data ?? []).map((s) => [
        new Date(s.created_at).toISOString().slice(0, 10),
        s.crop_detected ?? "", s.disease_detected ?? "", s.severity ?? "",
        s.confidence?.toString() ?? "", s.health_score?.toString() ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `farmflow-scans-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded.");
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Reports</h1>
          <p className="text-sm text-muted-foreground">A season-level view of your crop health record.</p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={!(scans.data ?? []).length}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </header>

      {loading && <LoadingCards count={3} />}
      {error && <ErrorState message="Could not build your report." onRetry={() => { scans.refetch(); crops.refetch(); farms.refetch(); }} />}

      {!loading && !error && (scans.data ?? []).length === 0 && (
        <EmptyState icon={<FileBarChart className="h-6 w-6" />} title="Nothing to report yet"
          description="Run a few scans and your season summary will build itself here." />
      )}

      {!loading && !error && (scans.data ?? []).length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5"><p className="text-sm text-muted-foreground">Total scans</p><p className="text-2xl font-semibold">{scans.data?.length}</p></Card>
            <Card className="p-5"><p className="text-sm text-muted-foreground">Farms tracked</p><p className="text-2xl font-semibold">{farms.data?.length ?? 0}</p></Card>
            <Card className="p-5"><p className="text-sm text-muted-foreground">Crops tracked</p><p className="text-2xl font-semibold">{crops.data?.length ?? 0}</p></Card>
          </div>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Diagnoses by severity</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySeverity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="severity" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Most frequent diagnoses</h2>
            <ul className="divide-y">
              {topDiseases.map(([name, count]) => (
                <li key={name} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{name}</span><span className="font-semibold tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              Latest scan: {formatDate(scans.data?.[0]?.created_at)}
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
