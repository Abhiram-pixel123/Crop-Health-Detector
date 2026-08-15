import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, Tractor, Sprout, ScanLine, Brain, Bug, BookOpen,
  Bell, CreditCard, Activity, ScrollText, Settings, UserCircle, LogOut, Menu, Leaf,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { useMyRoles, ROLE_LABELS, type AppRole } from "@/hooks/useAdmin";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/farms", label: "Farms", icon: Tractor },
  { to: "/admin/crops", label: "Crops", icon: Sprout },
  { to: "/admin/scans", label: "AI Scans", icon: ScanLine },
  { to: "/admin/ai-models", label: "AI Models", icon: Brain },
  { to: "/admin/diseases", label: "Diseases", icon: Bug },
  { to: "/admin/knowledge-base", label: "Knowledge Base", icon: BookOpen },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { to: "/admin/system-health", label: "System Health", icon: Activity },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/profile", label: "Profile", icon: UserCircle },
];

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-0.5 p-3">
      {nav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white",
              isActive && "bg-white/15 text-white",
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const { roles } = useMyRoles();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const topRole = (roles.includes("super_admin") ? "super_admin" : roles[0] ?? "admin") as AppRole;

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin/login", { replace: true });
  };

  const brand = (
    <div className="flex items-center gap-2 px-4 py-4">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Leaf className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">Farmflow Admin</p>
        <p className="text-[11px] text-slate-400">Control center</p>
      </div>
    </div>
  );

  const identity = (
    <div className="border-t border-white/10 p-3">
      <p className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{ROLE_LABELS[topRole]}</p>
      <p className="truncate px-3 pb-2 text-xs text-slate-300">{user?.email}</p>
      <button
        onClick={handleSignOut}
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" /> Logout
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-900 lg:flex">
        {brand}
        <div className="flex-1 overflow-y-auto">
          <SideNav />
        </div>
        {identity}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open admin navigation">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-slate-900 p-0">
                {brand}
                <SideNav onNavigate={() => setOpen(false)} />
                {identity}
              </SheetContent>
            </Sheet>
            <span className="text-sm font-semibold lg:hidden">Farmflow Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">{user?.email}</span>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {ROLE_LABELS[topRole]}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
