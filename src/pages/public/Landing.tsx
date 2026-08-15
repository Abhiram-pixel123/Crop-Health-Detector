import { Link } from "react-router-dom";
import {
  Camera, CloudSun, LineChart, MessageCircle, ShieldCheck, Languages, ArrowRight, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/i18n/LanguageProvider";
import heroImage from "@/assets/hero-farmflow.jpg";
import healthyPlant from "@/assets/healthy-plant.jpg";

const FEATURES = [
  { icon: Camera, title: "AI Plant Doctor", body: "Photograph an affected leaf and get a diagnosis with confidence, severity and a practical action plan." },
  { icon: LineChart, title: "Crop health timeline", body: "Every scan is recorded per crop, so you can see whether leaf condition is improving or deteriorating." },
  { icon: CloudSun, title: "Weather-aware risk", body: "Live conditions and a 5-day outlook translated into disease risk and safe spraying guidance." },
  { icon: MessageCircle, title: "Grounded AI assistant", body: "Ask questions in your language. Answers use your real farms, crops, scans and weather — not guesses." },
  { icon: Languages, title: "English, हिंदी, తెలుగు", body: "The whole interface, inputs and AI responses switch language together." },
  { icon: ShieldCheck, title: "Private by default", body: "Your photos and farm records are visible only to you, protected by row-level security." },
];

export default function Landing() {
  const { t } = useI18n();

  return (
    <>
      <section className="hero-surface relative overflow-hidden">
        <img src={heroImage} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="container relative mx-auto grid gap-10 px-4 py-20 lg:grid-cols-2 lg:py-28">
          <div className="space-y-6 text-primary-foreground">
            <span className="inline-flex items-center rounded-full border border-primary-foreground/25 px-3 py-1 text-xs font-medium">
              AI crop intelligence
            </span>
            <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">
              Catch crop disease before it costs you the season
            </h1>
            <p className="max-w-xl text-lg text-primary-foreground/85">{t("brand.tagline")}</p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" variant="secondary" asChild>
                <Link to="/register">Start free <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
                <Link to="/demo">{t("cta.demo")}</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-primary-foreground/80">
              {["No card required", "Works on any phone", "3 languages"].map((x) => (
                <li key={x} className="flex items-center gap-2"><Check className="h-4 w-4" aria-hidden="true" />{x}</li>
              ))}
            </ul>
          </div>

          <div className="relative hidden lg:block">
            <img src={healthyPlant} alt="Close-up of a healthy crop leaf being inspected"
              className="h-full w-full rounded-2xl object-cover shadow-2xl" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold">Everything a working farm actually needs</h2>
          <p className="mt-3 text-muted-foreground">
            Farmflow is built around one loop: scan, understand, act, and watch the crop recover.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <Card key={title} className="surface-card space-y-3 p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-muted/50 py-16 lg:py-24">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-3">
          {[
            { n: "01", title: "Photograph the problem", body: "Take a clear photo of the affected leaf or plant, in daylight, filling most of the frame." },
            { n: "02", title: "Get an honest diagnosis", body: "Our vision model reports the likely disease, its confidence, severity and the symptoms it saw." },
            { n: "03", title: "Act and track recovery", body: "Follow the immediate, preventive and monitoring steps, then re-scan to see the health trend." },
          ].map((s) => (
            <div key={s.n} className="space-y-3">
              <span className="font-display text-4xl font-bold text-primary/30">{s.n}</span>
              <h3 className="text-xl font-semibold">{s.title}</h3>
              <p className="text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 py-16 lg:py-24">
        <Card className="hero-surface flex flex-col items-center gap-5 p-10 text-center text-primary-foreground">
          <h2 className="max-w-2xl text-3xl font-bold">Start protecting your crop today</h2>
          <p className="max-w-xl text-primary-foreground/85">
            Create an account, add your farm, and run your first scan in under three minutes.
          </p>
          <Button size="lg" variant="secondary" asChild><Link to="/register">Create free account</Link></Button>
        </Card>
      </section>
    </>
  );
}
