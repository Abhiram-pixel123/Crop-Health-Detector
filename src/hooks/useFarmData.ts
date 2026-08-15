import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useFarms() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["farms", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("farms").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useCrops(farmId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["crops", user?.id, farmId ?? "all"],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("crops").select("*, farms(name)").order("created_at", { ascending: false });
      if (farmId) q = q.eq("farm_id", farmId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
}

export function useScans(limit = 50, cropId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["scans", user?.id, limit, cropId ?? "all"],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("plant_scans").select("*").order("created_at", { ascending: false }).limit(limit);
      if (cropId) q = q.eq("crop_id", cropId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
}

export function useHealthRecords(cropId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["health-records", user?.id, cropId ?? "all"],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("crop_health_records").select("*").order("created_at", { ascending: true }).limit(200);
      if (cropId) q = q.eq("crop_id", cropId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });
}

export function errorMessage(e: unknown, fallback = "Something went wrong. Please try again.") {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    return (e as { message: string }).message;
  }
  return fallback;
}
