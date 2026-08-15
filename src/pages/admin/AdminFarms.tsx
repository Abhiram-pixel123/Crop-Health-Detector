import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDate, coarseLocation } from "@/hooks/useAdmin";

export default function AdminFarms() {
  const [search, setSearch] = useState("");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "farms"],
    queryFn: async () => {
      const [farms, crops, profiles] = await Promise.all([
        supabase.from("farms").select("*").order("created_at", { ascending: false }),
        supabase.from("crops").select("id,farm_id,status"),
        supabase.from("profiles").select("user_id,full_name,location"),
      ]);
      if (farms.error) throw farms.error;
      return {
        farms: farms.data ?? [],
        crops: crops.data ?? [],
        profiles: profiles.data ?? [],
      };
    },
  });

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.farms
      .map((f) => {
        const owner = data.profiles.find((p) => p.user_id === f.user_id);
        const farmCrops = data.crops.filter((c) => c.farm_id === f.id);
        return {
          ...f,
          ownerName: owner?.full_name || "Farmer account",
          cropCount: farmCrops.length,
          activeCrops: farmCrops.filter((c) => c.status === "active").length,
        };
      })
      .filter((f) => !q || f.name.toLowerCase().includes(q) || (f.location ?? "").toLowerCase().includes(q));
  }, [data, search]);

  return (
    <>
      <PageHeader title="Farms" description="Registered farms across the platform. Precise coordinates are never displayed." />

      <Card className="mb-4 p-4">
        <Input placeholder="Search farm or region" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search farms" />
      </Card>

      {isLoading && <LoadingRows count={5} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Farm</th><th className="p-3">Owner</th><th className="p-3">Region</th>
                <th className="p-3">Area</th><th className="p-3">Crops</th><th className="p-3">Soil / irrigation</th><th className="p-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No farms registered yet.</td></tr>}
              {rows.map((f) => (
                <tr key={f.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{f.name}</td>
                  <td className="p-3">{f.ownerName}</td>
                  <td className="p-3 text-muted-foreground">{coarseLocation(f.location)}</td>
                  <td className="p-3 tabular-nums">{f.area ? `${f.area} ${f.area_unit}` : "—"}</td>
                  <td className="p-3 tabular-nums">{f.activeCrops} active / {f.cropCount}</td>
                  <td className="p-3 text-muted-foreground">{[f.soil_type, f.irrigation_type].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="p-3 text-muted-foreground">{fmtDate(f.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
