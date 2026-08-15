import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScanResult } from "@/components/app/ScanResult";
import healthyPlant from "@/assets/healthy-plant.jpg";
import type { Tables } from "@/integrations/supabase/types";

const SAMPLE: Tables<"plant_scans"> = {
  id: "sample",
  user_id: "sample",
  farm_id: null,
  crop_id: null,
  image_path: null,
  status: "completed",
  created_at: new Date().toISOString(),
  crop_detected: "Tomato",
  disease_detected: "Early blight (Alternaria solani)",
  confidence: 84,
  severity: "moderate",
  health_score: 61,
  symptoms: "Concentric brown lesions with yellow halos on the lower, older leaves, spreading upward from the base of the plant.",
  explanation:
    "The target-like rings and their concentration on older foliage are characteristic of early blight, which spreads quickly in warm, humid weather after rainfall.",
  recommendations: {
    immediate_actions: [
      "Remove and destroy visibly affected lower leaves — do not compost them near the field.",
      "Avoid overhead irrigation so foliage stays dry, and water at the base early in the day.",
      "Improve airflow by staking plants and thinning dense growth.",
    ],
    prevention: [
      "Rotate away from tomato, potato and other solanaceous crops for at least two seasons.",
      "Mulch to stop soil splash carrying spores onto lower leaves.",
      "Start the next season with certified disease-free seed or seedlings.",
    ],
    monitoring: [
      "Inspect lower leaves every two days during humid weather.",
      "Re-scan the same plant in three to five days to check whether the health score is recovering.",
    ],
    expert_advice:
      "If lesions reach the stems or fruit, or spread to more than a third of the canopy, contact your local agricultural officer before applying any fungicide.",
  },
  error_message: null,
  model_version: "sample",
};

export default function Demo() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-16">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-bold">See a real diagnosis</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          This is a sample result, shown exactly as Farmflow presents it after a scan. Create an account to run this on your own crop.
        </p>
      </header>

      <Card className="mb-8 border-primary/20 bg-primary/5 p-4 text-center text-sm text-muted-foreground">
        Sample data — not a diagnosis of your crop.
      </Card>

      <ScanResult scan={SAMPLE} imageUrl={healthyPlant} />

      <div className="mt-10 text-center">
        <Button size="lg" asChild><Link to="/register">Scan your own crop</Link></Button>
      </div>
    </div>
  );
}
