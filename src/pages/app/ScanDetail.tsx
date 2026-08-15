import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ScanResult } from "@/components/app/ScanResult";
import { ErrorState, LoadingRows } from "@/components/common/states";

export default function ScanDetail() {
  const { id } = useParams<{ id: string }>();
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["scan", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("plant_scans").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    let active = true;
    (async () => {
      if (!data?.image_path) { setImageUrl(null); return; }
      const { data: signed } = await supabase.storage.from("scans").createSignedUrl(data.image_path, 3600);
      if (active) setImageUrl(signed?.signedUrl ?? null);
    })();
    return () => { active = false; };
  }, [data?.image_path]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/app/scans"><ArrowLeft className="mr-2 h-4 w-4" /> Back to scan history</Link>
      </Button>

      {isLoading && <LoadingRows />}
      {error && <ErrorState message="Could not load this scan." onRetry={() => refetch()} />}
      {!isLoading && !error && !data && <ErrorState message="This scan no longer exists." />}
      {data && <ScanResult scan={data} imageUrl={imageUrl} />}
    </div>
  );
}
