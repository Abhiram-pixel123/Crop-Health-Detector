import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import { useMyRoles } from "@/hooks/useAdmin";

export default function AdminRoute({ requireSuperAdmin = false }: { requireSuperAdmin?: boolean }) {
  const { isAdmin, isSuperAdmin, loading, signedIn } = useMyRoles();
  const location = useLocation();

  if (loading) {
    return (
      <div className="space-y-4 p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!signedIn) {
    return <Navigate to={`/admin/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (!isAdmin || (requireSuperAdmin && !isSuperAdmin)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
        <Card className="max-w-md space-y-4 p-8 text-center" role="alert">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold">Unauthorized</h1>
          <p className="text-sm text-muted-foreground">
            Your account does not have permission to view this area. Administrative access is granted by a super admin only.
          </p>
          <div className="flex justify-center gap-2">
            <Button asChild variant="outline"><Link to="/app">Go to my farm</Link></Button>
            <Button asChild><Link to="/admin/login">Admin sign in</Link></Button>
          </div>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
