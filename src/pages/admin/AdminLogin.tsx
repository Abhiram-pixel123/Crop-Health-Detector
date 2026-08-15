import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useMyRoles } from "@/hooks/useAdmin";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(1, "Enter your password").max(72),
});

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/admin") || value.startsWith("//")) return "/admin/dashboard";
  return value;
}

export default function AdminLogin() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const { isAdmin, signedIn, loading: rolesLoading } = useMyRoles();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!rolesLoading && signedIn && isAdmin) navigate(next, { replace: true });
  }, [rolesLoading, signedIn, isAdmin, navigate, next]);

  useEffect(() => {
    if (!rolesLoading && signedIn && !isAdmin) {
      setFormError("This account does not have administrator access.");
    }
  }, [rolesLoading, signedIn, isAdmin]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""])));
      return;
    }
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error) {
        // Deliberately generic: never reveal whether an account exists.
        setFormError("Invalid credentials. Please check your email and password.");
        return;
      }
      const { data: roles, error: rolesError } = await supabase
        .from("user_roles").select("role").eq("user_id", data.user!.id);
      if (rolesError) {
        setFormError("We could not verify your permissions right now. Please try again.");
        return;
      }
      const isPrivileged = (roles ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
      if (!isPrivileged) {
        await supabase.auth.signOut();
        setFormError("This account does not have administrator access.");
        return;
      }
      navigate(next, { replace: true });
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold">Farmflow Admin</h1>
          <p className="text-sm text-muted-foreground">Secure Super Admin Portal</p>
        </div>

        {formError && (
          <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        )}

        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="admin-email">Email</Label>
            <Input id="admin-email" type="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} aria-invalid={!!fieldErrors.email} />
            {fieldErrors.email && <p className="text-sm text-destructive">{fieldErrors.email}</p>}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="admin-password">Password</Label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
            </div>
            <Input id="admin-password" type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldErrors.password} />
            {fieldErrors.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Verifying…" : "Login"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Farmer account? <Link to="/login" className="font-medium text-primary hover:underline">Sign in here</Link>
        </p>
      </Card>
    </div>
  );
}
