import { Card } from "@/components/ui/card";

export default function About() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-4xl font-bold">About Farmflow</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Farmflow exists because most crop losses are not caused by a lack of effort — they are caused by finding out too late.
      </p>

      <div className="mt-10 space-y-6">
        <Card className="space-y-3 p-6">
          <h2 className="text-xl font-semibold">What we do</h2>
          <p className="text-sm text-muted-foreground">
            We turn a phone photo into an honest, explainable read on crop health, then keep a record of it so a farmer can see whether
            a field is recovering or getting worse. Around that we add weather-based disease risk and an assistant that only speaks
            about the farm's real records.
          </p>
        </Card>

        <Card className="space-y-3 p-6">
          <h2 className="text-xl font-semibold">How we handle AI honestly</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />Every diagnosis carries a confidence score, and we never inflate it.</li>
            <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />The model explains the visible symptoms behind its conclusion.</li>
            <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />If the photo is not a plant, we say so instead of inventing a disease.</li>
            <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />We do not prescribe chemical dose rates. We point to the product label and your local agricultural officer.</li>
          </ul>
        </Card>

        <Card className="space-y-3 p-6">
          <h2 className="text-xl font-semibold">Language access</h2>
          <p className="text-sm text-muted-foreground">
            Advice that a farmer cannot read is not advice. The interface, the input labels and the AI responses all follow the same
            language choice — English, हिंदी or తెలుగు — and more languages can be added without touching the app's logic.
          </p>
        </Card>

        <Card className="space-y-3 p-6">
          <h2 className="text-xl font-semibold">Your data</h2>
          <p className="text-sm text-muted-foreground">
            Farm records and scan photos belong to the farmer. Every table is protected by row-level security, photos live in a private
            bucket, and AI requests run server-side so credentials never reach the browser.
          </p>
        </Card>
      </div>
    </div>
  );
}
