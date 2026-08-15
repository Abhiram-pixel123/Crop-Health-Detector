import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    const stored = sessionStorage.getItem("farmflow.next");
    sessionStorage.removeItem("farmflow.next");
    const next = stored && stored.startsWith("/") && !stored.startsWith("//") ? stored : "/app";
    navigate(user ? next : "/login", { replace: true });
  }, [user, loading, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" /> Signing you in…
    </div>
  );
}
