import { AlertTriangle, ClipboardList, Eye, ShieldCheck, Stethoscope } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SeverityBadge, HealthScore, ConfidenceMeter } from "@/components/common/indicators";
import { useI18n } from "@/i18n/LanguageProvider";
import { formatDate } from "@/lib/farmflow";
import type { Tables } from "@/integrations/supabase/types";

type Scan = Tables<"plant_scans">;

type Recos = {
  immediate_actions?: string[];
  prevention?: string[];
  monitoring?: string[];
  expert_advice?: string;
};

function List({ icon, title, items }: { icon: React.ReactNode; title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">{icon}{title}</h3>
      <ul className="space-y-1.5 text-sm text-muted-foreground">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{it}</li>
        ))}
      </ul>
    </div>
  );
}

export function ScanResult({ scan, imageUrl }: { scan: Scan; imageUrl?: string | null }) {
  const { t } = useI18n();
  const r = (scan.recommendations ?? {}) as Recos;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_1.4fr]">
          {imageUrl ? (
            <img src={imageUrl} alt={`Scanned crop showing ${scan.disease_detected || "plant condition"}`}
              className="h-56 w-full rounded-lg object-cover" loading="lazy" />
          ) : (
            <div className="flex h-56 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
              Image not available
            </div>
          )}

          <div className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{scan.crop_detected || "Crop"} · {formatDate(scan.created_at)}</p>
              <h2 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-semibold">
                <Stethoscope className="h-6 w-6 text-primary" aria-hidden="true" />
                {scan.disease_detected || t("result.diagnosis")}
              </h2>
              <div className="mt-2"><SeverityBadge severity={scan.severity} /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ConfidenceMeter value={scan.confidence} />
              <HealthScore score={scan.health_score} label={t("result.health")} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {scan.symptoms && (
          <Card className="p-6">
            <h3 className="mb-2 text-sm font-semibold">{t("result.symptoms")}</h3>
            <p className="text-sm text-muted-foreground">{scan.symptoms}</p>
          </Card>
        )}
        {scan.explanation && (
          <Card className="p-6">
            <h3 className="mb-2 text-sm font-semibold">{t("result.explanation")}</h3>
            <p className="text-sm text-muted-foreground">{scan.explanation}</p>
          </Card>
        )}
      </div>

      <Card className="space-y-6 p-6">
        <List icon={<ClipboardList className="h-4 w-4 text-primary" />} title={t("result.immediate")} items={r.immediate_actions} />
        <List icon={<ShieldCheck className="h-4 w-4 text-success" />} title={t("result.prevention")} items={r.prevention} />
        <List icon={<Eye className="h-4 w-4 text-accent" />} title={t("result.monitoring")} items={r.monitoring} />
        {r.expert_advice && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="h-4 w-4 text-warning" />{t("result.expert")}
            </h3>
            <p className="text-sm text-muted-foreground">{r.expert_advice}</p>
          </div>
        )}
      </Card>

      <p className="text-xs text-muted-foreground">{t("doctor.disclaimer")}</p>
    </div>
  );
}
