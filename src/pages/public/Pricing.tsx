import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PLANS = [
  {
    name: "Free",
    price: "₹0",
    note: "for smallholders getting started",
    features: ["1 farm", "Up to 5 crops", "AI plant diagnosis", "Weather and disease risk", "All three languages"],
    cta: "Start free", to: "/register", highlight: false,
  },
  {
    name: "Grower",
    price: "Coming soon",
    note: "for farms running multiple plots",
    features: ["Unlimited farms and crops", "Full scan history and CSV reports", "Priority AI assistant", "Season comparison"],
    cta: "Join the waitlist", to: "/contact", highlight: true,
  },
  {
    name: "Cooperative",
    price: "Talk to us",
    note: "for FPOs, cooperatives and agri-businesses",
    features: ["Multiple farmer accounts", "Aggregate district reporting", "Onboarding and training support"],
    cta: "Contact us", to: "/contact", highlight: false,
  },
];

export default function Pricing() {
  return (
    <div className="container mx-auto px-4 py-16">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold">Pricing</h1>
        <p className="mt-3 text-muted-foreground">
          Diagnosis stays free for individual farmers. Paid tiers are being finalised — nothing is charged today.
        </p>
      </header>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.name} className={`flex flex-col gap-5 p-6 ${p.highlight ? "border-primary shadow-lg" : ""}`}>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold">{p.name}</h2>
                {p.highlight && <Badge>Most popular</Badge>}
              </div>
              <p className="mt-3 text-3xl font-bold">{p.price}</p>
              <p className="text-sm text-muted-foreground">{p.note}</p>
            </div>
            <ul className="flex-1 space-y-2 text-sm text-muted-foreground">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />{f}</li>
              ))}
            </ul>
            <Button variant={p.highlight ? "default" : "outline"} asChild><Link to={p.to}>{p.cta}</Link></Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
