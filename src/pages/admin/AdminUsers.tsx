import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, StatusBadge, TableShell } from "@/components/admin/AdminUI";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { adminApi, useAdminQuery, useMyRoles, ROLE_LABELS, fmtDate, fmtDateTime, coarseLocation, type AppRole } from "@/hooks/useAdmin";

type AdminUser = {
  id: string; email: string | null; created_at: string; last_sign_in_at: string | null;
  full_name: string | null; status: string; language: string; region: string | null;
  roles: AppRole[]; farms: number; scans: number;
};

const ROLE_OPTIONS: AppRole[] = ["farmer", "agricultural_expert", "consultant", "admin"];

export default function AdminUsers() {
  const qc = useQueryClient();
  const { isSuperAdmin } = useMyRoles();
  const { data, isLoading, error, refetch } = useAdminQuery<{ users: AdminUser[] }>(["admin", "users"], "users");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const rows = useMemo(() => {
    const list = data?.users ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (q && !(u.email ?? "").toLowerCase().includes(q) && !(u.full_name ?? "").toLowerCase().includes(q)) return false;
      if (roleFilter !== "all" && !u.roles.includes(roleFilter as AppRole)) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      return true;
    });
  }, [data, search, roleFilter, statusFilter]);

  const run = async (id: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(id);
    try {
      await fn();
      toast.success(ok);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader title="Users" description="Accounts, roles and activity. Only a super admin can change privileged roles." />

      <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <Input placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="sm:w-52"><SelectValue placeholder="Role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {(["farmer", "agricultural_expert", "consultant", "admin", "super_admin"] as AppRole[]).map((r) => (
              <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {isLoading && <LoadingRows count={6} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}

      {!isLoading && !error && (
        <TableShell>
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Registered</th>
                <th className="p-3">Farms</th><th className="p-3">Scans</th><th className="p-3">Status</th>
                <th className="p-3">Last activity</th><th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No users match these filters.</td></tr>
              )}
              {rows.map((u) => {
                const isSuper = u.roles.includes("super_admin");
                return (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="p-3">
                      <p className="font-medium">{u.full_name || "Unnamed farmer"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="p-3">
                      {isSuper || !isSuperAdmin ? (
                        <span className="text-xs font-medium">{u.roles.map((r) => ROLE_LABELS[r]).join(", ") || "—"}</span>
                      ) : (
                        <Select
                          value={u.roles[0] ?? "farmer"}
                          onValueChange={(v) => run(u.id, () => adminApi("set_role", { userId: u.id, role: v }), "Role updated.")}
                        >
                          <SelectTrigger className="h-8 w-44" aria-label={`Role for ${u.email}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLE_OPTIONS.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )}
                    </td>
                    <td className="p-3 text-muted-foreground">{fmtDate(u.created_at)}</td>
                    <td className="p-3 tabular-nums">{u.farms}</td>
                    <td className="p-3 tabular-nums">{u.scans}</td>
                    <td className="p-3"><StatusBadge status={u.status} /></td>
                    <td className="p-3 text-muted-foreground">{fmtDate(u.last_sign_in_at)}</td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setView(u)}>View</Button>
                        {!isSuper && (
                          <Button
                            size="sm" variant="outline" disabled={busy === u.id}
                            onClick={() => run(u.id, () => adminApi("set_status", { userId: u.id, status: u.status === "suspended" ? "active" : "suspended" }),
                              u.status === "suspended" ? "User activated." : "User suspended.")}
                          >
                            {u.status === "suspended" ? "Activate" : "Suspend"}
                          </Button>
                        )}
                        {!isSuper && isSuperAdmin && (
                          <Button size="sm" variant="destructive" onClick={() => setConfirmDelete(u)}>Delete</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableShell>
      )}

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{view?.full_name || "Unnamed farmer"}</DialogTitle></DialogHeader>
          {view && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Email</dt><dd>{view.email}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Roles</dt><dd>{view.roles.map((r) => ROLE_LABELS[r]).join(", ") || "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Region</dt><dd>{coarseLocation(view.region)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Language</dt><dd className="uppercase">{view.language}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Registered</dt><dd>{fmtDateTime(view.created_at)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Last sign in</dt><dd>{fmtDateTime(view.last_sign_in_at)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Farms / scans</dt><dd>{view.farms} / {view.scans}</dd></div>
            </dl>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this account?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.email} and all of their farms, crops and scan history will be permanently removed.
              This cannot be undone and the action will be recorded in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && run(confirmDelete.id, () => adminApi("delete_user", { userId: confirmDelete.id }), "User deleted.")}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
