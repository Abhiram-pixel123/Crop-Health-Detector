import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const STEPS = [
  { n: "01", title: "Create your account", body: "Sign up with email or Google. Nothing is charged and no card is required." },
  { n: "02", title: "Add your farm", body: "Name, location, area, soil and irrigation. Location powers weather and disease-risk estimates." },
  { n: "03", title: "Add your crops", body: "Each crop keeps its own health timeline across the season." },
  { n: "04", title: "Scan a leaf", body: "Photograph the affected area in daylight. Fill most of the frame and keep the leaf in focus." },
  { n: "05", title: "Read the diagnosis", body: "You get the likely disease, confidence, severity, the symptoms observed, and immediate, preventive and monitoring steps." },
  { n: "06", title: "Act, then re-scan", body: "Apply the guidance, then scan again in a few days. The health trend tells you whether it is working." },
];

const TIPS = [
  "Take photos in natural daylight — flash distorts leaf colour.",
  "Get close: the affected area should fill most of the frame.",
  "Include both healthy and affected tissue when you can.",
  "Avoid blurry, shaded or heavily filtered photos.",
];

export default function HowItWorks() {
  return (
    <div className="container mx-auto px-4 py-16">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold">How Farmflow works</h1>
        <p className="mt-3 text-muted-foreground">From signup to a treated crop in six steps.</p>
      </header>

      <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.n}>
            <Card className="h-full space-y-2 p-6">
              <span className="font-display text-3xl font-bold text-primary/30">{s.n}</span>
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <p className="text-sm text-muted-foreground">{s.body}</p>
            </Card>
          </li>
        ))}
      </ol>

      <Card className="mt-12 space-y-3 p-6">
        <h2 className="text-lg font-semibold">Getting the best diagnosis</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          {TIPS.map((tip) => (
            <li key={tip} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{tip}</li>
          ))}
        </ul>
        <p className="pt-2 text-xs text-muted-foreground">
          AI-generated guidance. For serious crop damage, consult a qualified agricultural expert.
        </p>
      </Card>

      <div className="mt-12 text-center">
        <Button size="lg" asChild><Link to="/register">Try it on your crop</Link></Button>
      </div>
    </div>
  );
}
