import { Languages } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { Lang } from "@/i18n/translations";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, languages } = useI18n();
  return (
    <div className="flex items-center gap-2">
      {!compact && <Languages className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
      <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
        <SelectTrigger className="h-9 w-[130px]" aria-label="Select language">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {languages.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
