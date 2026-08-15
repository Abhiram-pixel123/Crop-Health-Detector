export type Severity = "none" | "low" | "moderate" | "high" | "critical" | "unknown";
export type Risk = "low" | "moderate" | "high";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export function validateImage(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Image is larger than 8 MB. Please choose a smaller photo.";
  if (file.size === 0) return "That file appears to be empty.";
  return null;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

export function severityTone(s?: string | null) {
  switch (s) {
    case "critical":
    case "high":
      return "bg-destructive/10 text-destructive border-destructive/30";
    case "moderate":
      return "bg-warning/10 text-warning border-warning/30";
    case "low":
      return "bg-accent/10 text-accent border-accent/30";
    case "none":
      return "bg-success/10 text-success border-success/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export function riskTone(r?: string | null) {
  switch (r) {
    case "high": return "bg-destructive/10 text-destructive border-destructive/30";
    case "moderate": return "bg-warning/10 text-warning border-warning/30";
    default: return "bg-success/10 text-success border-success/30";
  }
}

export function healthTone(score?: number | null) {
  if (score == null) return "text-muted-foreground";
  if (score >= 75) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-destructive";
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const SOIL_TYPES = ["Alluvial", "Black (Regur)", "Red", "Laterite", "Sandy", "Clay", "Loam", "Silt"];
export const IRRIGATION_TYPES = ["Rainfed", "Drip", "Sprinkler", "Canal", "Borewell", "Flood"];
