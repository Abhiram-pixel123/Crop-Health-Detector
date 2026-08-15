import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { fmtDateTime } from "@/hooks/useAdmin";

export default function AdminAuditLogs() {
  const [search, setSearch] = useState("");
  const [entity, setEntity] = useState("all");
  const [from, setFrom] = useState("");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "audit"],
    queryFn: async () => {
      const { data, error } = await supabase.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });

  const entities = useMemo(() => [...new Set((data ?? []).map((l) => l.entity).filter(Boolean) as string[])], [data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((l) => {
      if (q && !l.action.toLowerCase().includes(q) && !(l.admin_email ?? "").toLowerCase().includes(q)) return false;
      if (entity !== "all" && l.entity !== entity) return false;
      if (from && new Date(l.created_at) < new Date(from)) return false;
      return true;
    });
  }, [data, search, entity, from]);

  return (
    <>
      <PageHeader title="Audit logs" description="Every privileged action is recorded server-side. Credentials and tokens are never logged." />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Search action or admin" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search audit logs" />
        <Select value={entity} onValueChange={setEntity}>
          <SelectTrigger className="sm:w-48"><SelectValue placeholder="Entity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All entities</SelectItem>
            {entities.map((e) => <SelectItem key={e} value={e} className="capitalize">{e}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="sm:w-48" aria-label="From date" />
      </Card>

      {isLoading && <LoadingRows count={6} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="p-3">When</th><th className="p-3">Admin</th><th className="p-3">Action</th><th className="p-3">Entity</th><th className="p-3">Target</th><th className="p-3">Result</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No admin actions recorded for these filters.</td></tr>}
              {rows.map((l) => (
                <tr key={l.id} className="border-b last:border-0">
                  <td className="p-3 whitespace-nowrap text-muted-foreground">{fmtDateTime(l.created_at)}</td>
                  <td className="p-3">{l.admin_email ?? l.admin_id.slice(0, 8)}</td>
                  <td className="p-3 font-medium">{l.action}</td>
                  <td className="p-3 capitalize text-muted-foreground">{l.entity ?? "—"}</td>
                  <td className="p-3 font-mono text-xs text-muted-foreground">{l.entity_id ? String(l.entity_id).slice(0, 12) : "—"}</td>
                  <td className="p-3"><StatusBadge status={l.result} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
