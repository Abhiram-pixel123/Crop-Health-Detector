import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useScans } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { SeverityBadge } from "@/components/common/indicators";
import { formatDate, healthTone } from "@/lib/farmflow";
import { useI18n } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

export default function Scans() {
  const { t } = useI18n();
  const { data, isLoading, error, refetch } = useScans(100);
  const [q, setQ] = useState("");

  const filtered = (data ?? []).filter((s) =>
    `${s.disease_detected ?? ""} ${s.crop_detected ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("nav.scans")}</h1>
          <p className="text-sm text-muted-foreground">Every diagnosis you have run, newest first.</p>
        </div>
        <Button asChild><Link to="/app/plant-doctor"><Camera className="mr-2 h-4 w-4" />{t("cta.scan")}</Link></Button>
      </header>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input className="pl-9" placeholder="Search by crop or disease" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search scans" />
      </div>

      {isLoading && <LoadingRows />}
      {error && <ErrorState message="Could not load your scan history." onRetry={() => refetch()} />}

      {!isLoading && !error && filtered.length === 0 && (
        <EmptyState icon={<Camera className="h-6 w-6" />} title={data?.length ? "No matching scans" : "No scans yet"}
          description={data?.length ? "Try a different search term." : "Upload a clear photo of an affected leaf to get your first diagnosis."}
          action={!data?.length ? <Button asChild><Link to="/app/plant-doctor">Run a scan</Link></Button> : undefined} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <Card key={s.id} className="p-5 transition-shadow hover:shadow-md">
            <Link to={`/app/scans/${s.id}`} className="block space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-medium">{s.disease_detected || "Diagnosis"}</h2>
                  <p className="text-xs text-muted-foreground">{s.crop_detected || "Crop"} · {formatDate(s.created_at)}</p>
                </div>
                <SeverityBadge severity={s.severity} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Health</span>
                <span className={cn("font-semibold", healthTone(s.health_score))}>
                  {s.health_score == null ? "—" : `${s.health_score}%`}
                </span>
              </div>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
