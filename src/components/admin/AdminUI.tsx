import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        {icon && <span className="rounded-md bg-primary/10 p-2 text-primary">{icon}</span>}
      </div>
    </Card>
  );
}

const statusStyles: Record<string, string> = {
  operational: "bg-primary/10 text-primary border-primary/30",
  active: "bg-primary/10 text-primary border-primary/30",
  production: "bg-primary/10 text-primary border-primary/30",
  published: "bg-primary/10 text-primary border-primary/30",
  degraded: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400",
  needs_review: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400",
  pending: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400",
  draft: "bg-muted text-muted-foreground border-border",
  offline: "bg-destructive/10 text-destructive border-destructive/30",
  failed: "bg-destructive/10 text-destructive border-destructive/30",
  suspended: "bg-destructive/10 text-destructive border-destructive/30",
};

export function StatusBadge({ status, className }: { status?: string | null; className?: string }) {
  const key = (status ?? "unknown").toLowerCase();
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
      statusStyles[key] ?? "bg-muted text-muted-foreground border-border",
      className,
    )}>
      {key.replace(/_/g, " ")}
    </span>
  );
}

export function HealthDot({ status }: { status: string }) {
  const color = status === "operational" ? "bg-primary" : status === "degraded" ? "bg-amber-500" : "bg-destructive";
  return <span className={cn("inline-block h-2.5 w-2.5 rounded-full", color)} aria-hidden="true" />;
}

export function TableShell({ children }: { children: ReactNode }) {
  return <Card className="overflow-x-auto"><div className="min-w-[720px]">{children}</div></Card>;
}

export function CountList({ items, empty }: { items: { name: string; count: number }[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...items.map((i) => i.count));
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.name} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-sm capitalize">{i.name}</span>
            <span className="text-sm font-medium tabular-nums">{i.count}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted">
            <div className="h-1.5 rounded-full bg-primary" style={{ width: `${(i.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
