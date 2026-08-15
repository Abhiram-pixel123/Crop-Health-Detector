import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Stethoscope, Tractor, Sprout, History, CloudSun,
  MessageCircle, FileBarChart, Store, Settings, Menu, LogOut, Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/common/Logo";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { NotificationsPanel } from "@/components/app/NotificationsPanel";
import { useI18n } from "@/i18n/LanguageProvider";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/i18n/translations";

const nav: { to: string; key: TranslationKey; icon: typeof LayoutDashboard; end?: boolean }[] = [
  { to: "/app", key: "nav.dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/plant-doctor", key: "nav.plantDoctor", icon: Stethoscope },
  { to: "/app/farms", key: "nav.farms", icon: Tractor },
  { to: "/app/crops", key: "nav.crops", icon: Sprout },
  { to: "/app/scans", key: "nav.scans", icon: History },
  { to: "/app/weather", key: "nav.weather", icon: CloudSun },
  { to: "/app/assistant", key: "nav.assistant", icon: MessageCircle },
  { to: "/app/reports", key: "nav.reports", icon: FileBarChart },
  { to: "/app/market", key: "nav.market", icon: Store },
  { to: "/app/settings", key: "nav.settings", icon: Settings },
];

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  return (
    <nav aria-label="Farm application" className="flex flex-col gap-1 p-3">
      {nav.map(({ to, key, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground")
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t(key)}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <Logo to="/app" className="text-sidebar-foreground [&>span:last-child]:text-sidebar-foreground" />
        </div>
        <div className="flex-1 overflow-y-auto"><SideNav /></div>
        <div className="border-t border-sidebar-border p-3">
          <p className="truncate px-3 pb-2 text-xs text-sidebar-foreground/60">{user?.email}</p>
          <button onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <LogOut className="h-4 w-4" aria-hidden="true" /> {t("nav.logout")}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
                <div className="flex h-16 items-center border-b border-sidebar-border px-4">
                  <Logo to="/app" />
                </div>
                <SideNav onNavigate={() => setOpen(false)} />
                <div className="border-t border-sidebar-border p-3">
                  <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium">
                    <LogOut className="h-4 w-4" /> {t("nav.logout")}
                  </button>
                </div>
              </SheetContent>
            </Sheet>
            <Logo to="/app" className="lg:hidden" />
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <NotificationsPanel />
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/app/plant-doctor"><Bell className="mr-2 hidden h-4 w-4" />{t("cta.scan")}</Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
