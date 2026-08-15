import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, TableShell } from "@/components/admin/AdminUI";
import { RiskBadge } from "@/components/common/indicators";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDate, coarseLocation } from "@/hooks/useAdmin";

export default function AdminCrops() {
  const [search, setSearch] = useState("");
  const [health, setHealth] = useState("all");
  const [risk, setRisk] = useState("all");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "crops"],
    queryFn: async () => {
      const [crops, farms, profiles, records, scans] = await Promise.all([
        supabase.from("crops").select("*").order("created_at", { ascending: false }),
        supabase.from("farms").select("id,name,location,user_id"),
        supabase.from("profiles").select("user_id,full_name"),
        supabase.from("crop_health_records").select("crop_id,health_score,disease_risk,created_at").order("created_at", { ascending: false }),
        supabase.from("plant_scans").select("id,crop_id"),
      ]);
      if (crops.error) throw crops.error;
      return { crops: crops.data ?? [], farms: farms.data ?? [], profiles: profiles.data ?? [], records: records.data ?? [], scans: scans.data ?? [] };
    },
  });

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.crops
      .map((c) => {
        const farm = data.farms.find((f) => f.id === c.farm_id);
        const owner = data.profiles.find((p) => p.user_id === c.user_id);
        const latest = data.records.find((r) => r.crop_id === c.id);
        return {
          ...c,
          farmName: farm?.name ?? "—",
          region: coarseLocation(farm?.location),
          ownerName: owner?.full_name || "Farmer account",
          healthScore: latest?.health_score ?? null,
          risk: latest?.disease_risk ?? null,
          scanCount: data.scans.filter((s) => s.crop_id === c.id).length,
        };
      })
      .filter((c) => {
        if (q && !c.crop_name.toLowerCase().includes(q) && !c.region.toLowerCase().includes(q)) return false;
        if (health !== "all") {
          const s = c.healthScore;
          if (health === "unknown" && s != null) return false;
          if (health === "healthy" && !(s != null && s >= 70)) return false;
          if (health === "at-risk" && !(s != null && s < 70)) return false;
        }
        if (risk !== "all" && (c.risk ?? "unknown") !== risk) return false;
        return true;
      });
  }, [data, search, health, risk]);

  return (
    <>
      <PageHeader title="Crops" description="Crop records with their latest recorded health and disease risk." />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Search crop or region" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search crops" />
        <Select value={health} onValueChange={setHealth}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder="Health" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All health</SelectItem>
            <SelectItem value="healthy">Healthy (≥70)</SelectItem>
            <SelectItem value="at-risk">At risk (&lt;70)</SelectItem>
            <SelectItem value="unknown">Not assessed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={risk} onValueChange={setRisk}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder="Disease risk" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All risk levels</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="unknown">Unknown</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {isLoading && <LoadingRows count={5} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Crop</th><th className="p-3">Farm</th><th className="p-3">Owner</th><th className="p-3">Region</th>
                <th className="p-3">Planted</th><th className="p-3">Health</th><th className="p-3">Risk</th><th className="p-3">Scans</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No crops match these filters.</td></tr>}
              {rows.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-medium capitalize">{c.crop_name}</p>
                    {c.variety && <p className="text-xs text-muted-foreground">{c.variety}</p>}
                  </td>
                  <td className="p-3">{c.farmName}</td>
                  <td className="p-3">{c.ownerName}</td>
                  <td className="p-3 text-muted-foreground">{c.region}</td>
                  <td className="p-3 text-muted-foreground">{fmtDate(c.planting_date)}</td>
                  <td className="p-3 tabular-nums">{c.healthScore == null ? "—" : `${c.healthScore}%`}</td>
                  <td className="p-3">{c.risk ? <RiskBadge risk={c.risk} /> : <span className="text-muted-foreground">—</span>}</td>
                  <td className="p-3 tabular-nums">{c.scanCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
