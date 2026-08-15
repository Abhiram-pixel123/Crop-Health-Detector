import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { getUserId, serviceClient } from "../_shared/auth.ts";

const BodySchema = z.object({ farmId: z.string().uuid() });

const CODES: Record<number, string> = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
};

function assessRisk(humidity: number, rainfall: number, temp: number) {
  let score = 0;
  if (humidity >= 85) score += 2; else if (humidity >= 70) score += 1;
  if (rainfall >= 10) score += 2; else if (rainfall >= 1) score += 1;
  if (temp >= 18 && temp <= 30) score += 1;
  if (score >= 4) return "high";
  if (score >= 2) return "moderate";
  return "low";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return new Response(JSON.stringify({ error: "Sign in required." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "A valid farm is required." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const db = serviceClient();
    const { data: farm } = await db.from("farms").select("*").eq("id", parsed.data.farmId).eq("user_id", userId).maybeSingle();
    if (!farm) {
      return new Response(JSON.stringify({ error: "Farm not found." }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let lat = farm.latitude, lon = farm.longitude;
    if (lat == null || lon == null) {
      if (!farm.location) {
        return new Response(JSON.stringify({ error: "Add a location to this farm to enable weather intelligence.", code: "NO_LOCATION" }), {
          status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(farm.location)}`);
      const gj = await geo.json();
      const hit = gj?.results?.[0];
      if (!hit) {
        return new Response(JSON.stringify({ error: `Could not locate "${farm.location}". Please edit the farm with a more precise location.`, code: "GEOCODE_FAILED" }), {
          status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      lat = hit.latitude; lon = hit.longitude;
      await db.from("farms").update({ latitude: lat, longitude: lon }).eq("id", farm.id);
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,weather_code&forecast_days=5&timezone=auto`;
    const wres = await fetch(url);
    if (!wres.ok) {
      return new Response(JSON.stringify({ error: "The weather service is unavailable right now. Please retry." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const w = await wres.json();
    const c = w.current;
    const risk = assessRisk(c.relative_humidity_2m, c.precipitation, c.temperature_2m);

    await db.from("weather_records").insert({
      user_id: userId, farm_id: farm.id,
      temperature: c.temperature_2m, humidity: c.relative_humidity_2m,
      rainfall: c.precipitation, wind_speed: c.wind_speed_10m,
      weather_condition: CODES[c.weather_code] ?? "Unknown", disease_risk: risk,
    });

    const forecast = (w.daily?.time ?? []).map((d: string, i: number) => ({
      date: d,
      max: w.daily.temperature_2m_max[i],
      min: w.daily.temperature_2m_min[i],
      rain: w.daily.precipitation_sum[i],
      humidity: w.daily.relative_humidity_2m_mean?.[i] ?? null,
      condition: CODES[w.daily.weather_code[i]] ?? "Unknown",
      risk: assessRisk(w.daily.relative_humidity_2m_mean?.[i] ?? 0, w.daily.precipitation_sum[i] ?? 0, w.daily.temperature_2m_max[i] ?? 0),
    }));

    return new Response(JSON.stringify({
      current: {
        temperature: c.temperature_2m, humidity: c.relative_humidity_2m,
        rainfall: c.precipitation, wind_speed: c.wind_speed_10m,
        condition: CODES[c.weather_code] ?? "Unknown", disease_risk: risk,
      },
      forecast, latitude: lat, longitude: lon, source: "Open-Meteo",
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("farm-weather failure", e);
    return new Response(JSON.stringify({ error: "Unexpected server error while fetching weather." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
