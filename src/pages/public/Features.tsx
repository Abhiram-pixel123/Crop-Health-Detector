import { Link } from "react-router-dom";
import { Camera, CloudSun, LineChart, MessageCircle, Languages, ShieldCheck, Tractor, FileBarChart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const GROUPS = [
  {
    icon: Camera, title: "AI Plant Doctor",
    points: [
      "Upload or capture a photo directly from your phone camera",
      "Diagnosis with a confidence score and severity rating",
      "The model explains which visible symptoms drove its conclusion",
      "Rejects photos that do not contain a plant instead of guessing",
    ],
  },
  {
    icon: LineChart, title: "Crop health tracking",
    points: [
      "Link every scan to a specific crop",
      "Health score timeline shows day-to-day leaf deterioration or recovery",
      "Change since the last scan is highlighted so you notice decline early",
    ],
  },
  {
    icon: CloudSun, title: "Weather intelligence",
    points: [
      "Live temperature, humidity, rainfall and wind for each farm location",
      "5-day forecast with a disease-risk rating per day",
      "Spray-safety guidance based on rain and wind conditions",
    ],
  },
  {
    icon: MessageCircle, title: "Grounded AI assistant",
    points: [
      "Answers use your actual farms, crops, scans and weather records",
      "Says what it does not know instead of inventing data",
      "Replies in English, Hindi or Telugu",
    ],
  },
  {
    icon: Tractor, title: "Farm and crop management",
    points: ["Multiple farms with area, soil type and irrigation method", "Crop seasons with planting and expected harvest dates"],
  },
  {
    icon: FileBarChart, title: "Reports",
    points: ["Season summary of scans by severity", "Most frequent diagnoses", "CSV export of your full scan record"],
  },
  {
    icon: Languages, title: "Multilingual by design",
    points: ["Interface, form labels and AI answers all follow your language choice", "English, हिंदी and తెలుగు supported today"],
  },
  {
    icon: ShieldCheck, title: "Security",
    points: ["Row-level security on every table", "Scan photos stored in a private bucket, readable only by you", "AI keys never touch the browser"],
  },
];

export default function Features() {
  return (
    <div className="container mx-auto px-4 py-16">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold">Features</h1>
        <p className="mt-3 text-muted-foreground">
          Everything in Farmflow exists to answer one question faster: what is wrong with this crop, and what should I do today?
        </p>
      </header>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {GROUPS.map(({ icon: Icon, title, points }) => (
          <Card key={title} className="space-y-4 p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-lg font-semibold">{title}</h2>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {points.map((p) => (
                <li key={p} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{p}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Button size="lg" asChild><Link to="/register">Get started free</Link></Button>
      </div>
    </div>
  );
}
