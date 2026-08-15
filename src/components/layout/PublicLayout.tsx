import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { useI18n } from "@/i18n/LanguageProvider";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const links = [
  { to: "/features", key: "nav.features" },
  { to: "/how-it-works", key: "nav.how" },
  { to: "/about", key: "nav.about" },
  { to: "/pricing", key: "nav.pricing" },
  { to: "/contact", key: "nav.contact" },
] as const;

export default function PublicLayout() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  cn("rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                    isActive && "text-foreground")
                }
              >
                {t(l.key)}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSwitcher compact />
            {user ? (
              <Button asChild><Link to="/app">{t("nav.dashboard")}</Link></Button>
            ) : (
              <>
                <Button variant="ghost" asChild><Link to="/login">{t("nav.login")}</Link></Button>
                <Button asChild><Link to="/register">{t("nav.register")}</Link></Button>
              </>
            )}
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
        {open && (
          <div className="border-t bg-background px-4 pb-4 lg:hidden">
            <nav aria-label="Mobile" className="flex flex-col py-2">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                  {t(l.key)}
                </NavLink>
              ))}
            </nav>
            <div className="flex flex-col gap-2 pt-2">
              <LanguageSwitcher />
              {user ? (
                <Button asChild><Link to="/app">{t("nav.dashboard")}</Link></Button>
              ) : (
                <>
                  <Button variant="outline" asChild><Link to="/login">{t("nav.login")}</Link></Button>
                  <Button asChild><Link to="/register">{t("nav.register")}</Link></Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t bg-muted/40">
        <div className="container mx-auto grid gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-muted-foreground">{t("brand.tagline")}</p>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Product</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/features" className="hover:text-foreground">{t("nav.features")}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-foreground">{t("nav.how")}</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground">{t("nav.pricing")}</Link></li>
              <li><Link to="/demo" className="hover:text-foreground">Demo mode</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Company</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/about" className="hover:text-foreground">{t("nav.about")}</Link></li>
              <li><Link to="/contact" className="hover:text-foreground">{t("nav.contact")}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Get started</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/register" className="hover:text-foreground">Create an account</Link></li>
              <li><Link to="/login" className="hover:text-foreground">Log in</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t px-4 py-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Farmflow. AI-generated guidance — for serious crop damage, consult a qualified agricultural expert.
        </div>
      </footer>
    </div>
  );
}
