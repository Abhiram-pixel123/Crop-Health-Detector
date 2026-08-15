import { Store, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const RESOURCES = [
  {
    title: "Agmarknet daily mandi prices",
    description: "Official commodity prices from regulated markets across India, updated every working day.",
    href: "https://agmarknet.gov.in/",
  },
  {
    title: "FAO food price index",
    description: "Global commodity price trends useful for planning what to sow next season.",
    href: "https://www.fao.org/worldfoodsituation/foodpricesindex/en/",
  },
  {
    title: "Local agricultural extension office",
    description: "Your district office can confirm approved treatments, subsidies and buyer contacts.",
    href: "https://www.google.com/search?q=agricultural+extension+office+near+me",
  },
];

export default function Market() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Market</h1>
        <p className="text-sm text-muted-foreground">
          Farmflow does not publish its own price feed. These are the trusted sources we point farmers to.
        </p>
      </header>

      <Card className="flex items-start gap-3 border-primary/20 bg-primary/5 p-5">
        <Store className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          Live in-app mandi pricing is on the roadmap. Until it is verified against an official feed, we would rather send you to the
          real source than show numbers we cannot stand behind.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RESOURCES.map((r) => (
          <Card key={r.href} className="flex flex-col justify-between gap-4 p-5">
            <div>
              <h2 className="font-semibold">{r.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <a href={r.href} target="_blank" rel="noopener noreferrer">
                Open <ExternalLink className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
