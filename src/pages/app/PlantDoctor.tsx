import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n/LanguageProvider";
import { useCrops } from "@/hooks/useFarmData";
import { fileToDataUrl, validateImage } from "@/lib/farmflow";
import { ScanResult } from "@/components/app/ScanResult";
import { ErrorState } from "@/components/common/states";
import type { Tables } from "@/integrations/supabase/types";
import { toast } from "sonner";

export default function PlantDoctor() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: crops } = useCrops();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [cropId, setCropId] = useState<string>("none");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<Tables<"plant_scans"> | null>(null);

  const pick = (f: File | null) => {
    if (!f) return;
    const invalid = validateImage(f);
    if (invalid) { toast.error(invalid); return; }
    setError(null);
    setScan(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const clear = () => {
    setFile(null);
    setPreview(null);
    setScan(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const analyse = async () => {
    if (!file || !user) return;
    setLoading(true);
    setError(null);
    try {
      const dataUrl = await fileToDataUrl(file);

      // Store the original photo privately so the farmer keeps a visual history.
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("scans").upload(path, file, { contentType: file.type });
      if (upErr) console.warn("Scan image upload failed", upErr.message);

      const selectedCrop = cropId !== "none" ? crops?.find((c) => c.id === cropId) : null;

      const { data, error: fnErr } = await supabase.functions.invoke("analyze-plant", {
        body: {
          imageDataUrl: dataUrl,
          imagePath: upErr ? undefined : path,
          cropId: selectedCrop?.id ?? null,
          farmId: selectedCrop?.farm_id ?? null,
          language: lang,
          context: notes.trim() || undefined,
        },
      });

      if (fnErr) {
        const body = (fnErr as unknown as { context?: Response }).context;
        let message = "The analysis could not be completed. Please try again.";
        try {
          const parsed = body ? await body.json() : null;
          if (parsed?.error) message = parsed.error;
        } catch { /* keep default message */ }
        setError(message);
        return;
      }
      if (data?.error) { setError(data.error); return; }

      setScan(data.scan);
      qc.invalidateQueries({ queryKey: ["scans"] });
      qc.invalidateQueries({ queryKey: ["health-records"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch {
      setError("Something went wrong while analysing the photo. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("doctor.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("doctor.subtitle")}</p>
      </header>

      <Card className="p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
              className="sr-only" id="crop-photo" onChange={(e) => pick(e.target.files?.[0] ?? null)} />

            {preview ? (
              <div className="relative">
                <img src={preview} alt="Selected crop photo preview" className="h-64 w-full rounded-lg object-cover" />
                <Button size="icon" variant="secondary" className="absolute right-2 top-2" onClick={clear} aria-label={t("doctor.remove")}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label htmlFor="crop-photo"
                className="flex h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border bg-muted/30 text-center transition-colors hover:border-primary/50">
                <Camera className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
                <span className="text-sm font-medium">{t("doctor.upload")}</span>
                <span className="text-xs text-muted-foreground">JPG, PNG or WebP · up to 8 MB</span>
              </label>
            )}

            <Button variant="outline" className="w-full" onClick={() => inputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> {preview ? "Choose a different photo" : t("doctor.upload")}
            </Button>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="crop-select">Link to a crop ({t("common.optional")})</Label>
              <Select value={cropId} onValueChange={setCropId}>
                <SelectTrigger id="crop-select"><SelectValue placeholder="Not linked" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not linked</SelectItem>
                  {(crops ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.crop_name}{c.variety ? ` · ${c.variety}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Linking a crop records the result in that crop's health timeline.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">What are you seeing? ({t("common.optional")})</Label>
              <Textarea id="notes" rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Yellow spots started three days ago after heavy rain" />
            </div>

            <Button className="w-full" size="lg" onClick={analyse} disabled={!file || loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("doctor.analysing")}</> : t("doctor.analyze")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("doctor.disclaimer")}</p>
          </div>
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={file ? analyse : undefined} />}
      {scan && <ScanResult scan={scan} imageUrl={preview} />}
    </div>
  );
}
