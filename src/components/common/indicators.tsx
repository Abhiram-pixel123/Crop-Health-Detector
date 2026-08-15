import { cn } from "@/lib/utils";
import { healthTone, riskTone, severityTone } from "@/lib/farmflow";
import { Progress } from "@/components/ui/progress";

export function SeverityBadge({ severity, className }: { severity?: string | null; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize", severityTone(severity), className)}>
      {severity || "unknown"}
    </span>
  );
}

export function RiskBadge({ risk, className }: { risk?: string | null; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize", riskTone(risk), className)}>
      {risk || "unknown"} risk
    </span>
  );
}

export function HealthScore({ score, label }: { score?: number | null; label?: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted-foreground">{label ?? "Health score"}</span>
        <span className={cn("text-2xl font-semibold tabular-nums", healthTone(score))}>
          {score == null ? "—" : `${score}%`}
        </span>
      </div>
      <Progress value={score ?? 0} className="h-2" />
    </div>
  );
}

export function ConfidenceMeter({ value }: { value?: number | null }) {
  const v = value == null ? null : Math.round(value);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted-foreground">Confidence</span>
        <span className="text-2xl font-semibold tabular-nums">{v == null ? "—" : `${v}%`}</span>
      </div>
      <Progress value={v ?? 0} className="h-2" />
    </div>
  );
}
