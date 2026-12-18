import { WEATHER_CONFIG } from "@/config/site";

export interface CurrentWeather {
  temperature: number;
  weathercode: number;
  is_day: number;
}

export interface WeatherDetails {
  label: string;
  icon: string;
  tips: string;
}

export function getWeatherDetails(code: number, isDay: number): WeatherDetails {
  if (code === 0) {
    return {
      label: "Clear Sky",
      icon: isDay ? "ph-sun" : "ph-moon",
      tips: "Pack sunglasses, sunscreen, and a cap for the bright sun.",
    };
  }
  if (code <= 3) {
    return {
      label: "Partly Cloudy",
      icon: isDay ? "ph-cloud-sun" : "ph-cloud-moon",
      tips: "Perfect weather! A light jacket and comfortable walking shoes.",
    };
  }
  if (code <= 48) {
    return {
      label: "Foggy",
      icon: "ph-cloud-fog",
      tips: "Visibility is low. Carry a windcheater and warm layers.",
    };
  }
  if (code <= 57) {
    return {
      label: "Drizzle",
      icon: "ph-cloud-rain",
      tips: "Light drizzle. Carry an umbrella or a light raincoat.",
    };
  }
  if (code <= 67) {
    return {
      label: "Rainy",
      icon: "ph-cloud-rain",
      tips: "It's raining! Pack a sturdy umbrella, raincoat, and waterproof shoes.",
    };
  }
  if (code <= 77) {
    return {
      label: "Snow",
      icon: "ph-snowflake",
      tips: "Very cold. Pack heavy winter wear and gloves.",
    };
  }
  if (code <= 82) {
    return {
      label: "Heavy Rain",
      icon: "ph-cloud-lightning",
      tips: "Heavy rains expected. Stay dry with full rain gear and waterproof bags.",
    };
  }
  return {
    label: "Thunderstorm",
    icon: "ph-cloud-lightning",
    tips: "Thunderstorms ahead. Carry rain gear and try to avoid open areas.",
  };
}

export function readCachedWeather(): CurrentWeather | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WEATHER_CONFIG.cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: CurrentWeather };
    if (Date.now() - parsed.ts < WEATHER_CONFIG.cacheTtlMs && parsed.data) {
      return parsed.data;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export async function fetchCurrentWeather(signal?: AbortSignal): Promise<CurrentWeather | null> {
  const cached = readCachedWeather();
  if (cached) return cached;

  const res = await fetch(WEATHER_CONFIG.apiUrl, { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { current_weather?: CurrentWeather };
  if (!data?.current_weather) return null;

  try {
    window.sessionStorage.setItem(
      WEATHER_CONFIG.cacheKey,
      JSON.stringify({ ts: Date.now(), data: data.current_weather })
    );
  } catch {
    // Ignore storage errors
  }
  return data.current_weather;
}

