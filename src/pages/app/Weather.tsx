import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { CloudSun, Droplets, Thermometer, Wind, RefreshCw, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useFarms } from "@/hooks/useFarmData";
import { EmptyState, ErrorState, LoadingCards } from "@/components/common/states";
import { RiskBadge } from "@/components/common/indicators";
import { useI18n } from "@/i18n/LanguageProvider";

type Forecast = { date: string; max: number; min: number; rain: number; humidity: number | null; condition: string; risk: string };
type WeatherData = {
  current: { temperature: number; humidity: number; rainfall: number; wind_speed: number; condition: string; disease_risk: string };
  forecast: Forecast[];
};

const advice = (risk: string, rain: number, wind: number) => {
  const tips: string[] = [];
  if (risk === "high") tips.push("Humid, wet conditions favour fungal disease — inspect leaves daily and improve airflow between plants.");
  if (risk === "moderate") tips.push("Conditions are borderline for disease. Scout the field every two days.");
  if (risk === "low") tips.push("Weather is currently unfavourable for most foliar disease. Keep to your normal monitoring routine.");
  if (rain >= 1) tips.push("Rain is expected — avoid spraying, as it washes off treatment and increases runoff.");
  if (wind >= 20) tips.push("Wind above 20 km/h causes spray drift. Wait for calmer conditions, ideally early morning or evening.");
  tips.push("Always follow the product label and consult your local agricultural officer before applying any pesticide.");
  return tips;
};

export default function Weather() {
  const { t } = useI18n();
  const { data: farms, isLoading: farmsLoading } = useFarms();
  const [farmId, setFarmId] = useState<string>("");
  const [data, setData] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!farmId && farms?.length) setFarmId(farms[0].id);
  }, [farms, farmId]);

  const load = useMutation({
    mutationFn: async (id: string) => {
      setError(null);
      const { data: res, error: fnErr } = await supabase.functions.invoke("farm-weather", { body: { farmId: id } });
      if (fnErr) {
        const ctx = (fnErr as unknown as { context?: Response }).context;
        let message = "Weather data is unavailable right now. Please retry.";
        try { const parsed = ctx ? await ctx.json() : null; if (parsed?.error) message = parsed.error; } catch { /* default */ }
        throw new Error(message);
      }
      if (res?.error) throw new Error(res.error);
      return res as WeatherData;
    },
    onSuccess: (d) => setData(d),
    onError: (e) => { setData(null); setError((e as Error).message); },
  });

  useEffect(() => {
    if (farmId) load.mutate(farmId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmId]);

  if (farmsLoading) return <LoadingCards />;

  if (!(farms ?? []).length) {
    return (
      <EmptyState icon={<CloudSun className="h-6 w-6" />} title="Add a farm to see weather"
        description="Weather and disease risk are calculated from your farm's location."
        action={<Button asChild><Link to="/app/farms">Add a farm</Link></Button>} />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("weather.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("weather.note")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={farmId} onValueChange={setFarmId}>
            <SelectTrigger className="w-52" aria-label="Select farm"><SelectValue /></SelectTrigger>
            <SelectContent>{(farms ?? []).map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => farmId && load.mutate(farmId)} aria-label="Refresh weather" disabled={load.isPending}>
            {load.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {load.isPending && <LoadingCards count={4} />}
      {error && <ErrorState message={error} onRetry={() => farmId && load.mutate(farmId)} />}

      {data && !load.isPending && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Thermometer className="h-5 w-5 text-warning" aria-hidden="true" />
                <div><p className="text-sm text-muted-foreground">Temperature</p><p className="text-2xl font-semibold">{Math.round(data.current.temperature)}°C</p></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Droplets className="h-5 w-5 text-accent" aria-hidden="true" />
                <div><p className="text-sm text-muted-foreground">Humidity</p><p className="text-2xl font-semibold">{Math.round(data.current.humidity)}%</p></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <CloudSun className="h-5 w-5 text-primary" aria-hidden="true" />
                <div><p className="text-sm text-muted-foreground">Conditions</p><p className="text-lg font-semibold">{data.current.condition}</p></div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Wind className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <div><p className="text-sm text-muted-foreground">Wind</p><p className="text-2xl font-semibold">{Math.round(data.current.wind_speed)} km/h</p></div>
              </div>
            </Card>
          </div>

          <Card className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{t("weather.risk")}</h2>
              <RiskBadge risk={data.current.disease_risk} />
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {advice(data.current.disease_risk, data.current.rainfall, data.current.wind_speed).map((a, i) => (
                <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{a}</li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="mb-4 text-lg font-semibold">5-day outlook</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {data.forecast.map((f) => (
                <div key={f.date} className="rounded-lg border p-4">
                  <p className="text-sm font-medium">
                    {new Date(f.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{f.condition}</p>
                  <p className="mt-2 text-lg font-semibold">{Math.round(f.max)}° / {Math.round(f.min)}°</p>
                  <p className="text-xs text-muted-foreground">Rain {f.rain ?? 0} mm</p>
                  <div className="mt-2"><RiskBadge risk={f.risk} /></div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
