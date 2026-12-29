import { WEATHER_CONFIG } from "@/config/site";
import type { StargazingQuality } from "@/utils/astronomy";

export interface CurrentWeather {
  temperature: number;
  weathercode: number;
  is_day: number;
}

export type WeatherConditionKey =
  | "clearSky"
  | "partlyCloudy"
  | "foggy"
  | "drizzle"
  | "rainy"
  | "snow"
  | "heavyRain"
  | "thunderstorm";

export interface WeatherDetails {
  labelKey: `condition_${WeatherConditionKey}`;
  icon: string;
  tipsKey: `weatherTip_${WeatherConditionKey}`;
}

export interface HourlyForecastPoint {
  timeIso: string;
  hourLabel: string;
  minutesFromMidnight: number;
  temperature: number;
  precipProb: number;
  weathercode: number;
  isDay: number;
}

export interface DailyForecastPoint {
  dateIso: string;
  weathercode: number;
  tempMax: number;
  tempMin: number;
  precipProbMax: number;
}

export type VisibilityLevel = "clear" | "misty" | "low";

export interface VisibilityStatus {
  level: VisibilityLevel;
  visibilityKm: number | null;
  cloudCover: number | null;
  humidity: number | null;
}

export interface ChikmagalurForecast {
  current: CurrentWeather;
  sunriseLabel: string;
  sunsetLabel: string;
  sunriseMinutes: number;
  sunsetMinutes: number;
  uvIndexMax: number | null;
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
  currentVisibility: VisibilityStatus | null;
}

export function getWeatherDetails(code: number, isDay: number): WeatherDetails {
  if (code === 0) {
    return {
      labelKey: "condition_clearSky",
      icon: isDay ? "ph-sun" : "ph-moon",
      tipsKey: "weatherTip_clearSky",
    };
  }
  if (code <= 3) {
    return {
      labelKey: "condition_partlyCloudy",
      icon: isDay ? "ph-cloud-sun" : "ph-cloud-moon",
      tipsKey: "weatherTip_partlyCloudy",
    };
  }
  if (code <= 48) {
    return {
      labelKey: "condition_foggy",
      icon: "ph-cloud-fog",
      tipsKey: "weatherTip_foggy",
    };
  }
  if (code <= 57) {
    return {
      labelKey: "condition_drizzle",
      icon: "ph-cloud-rain",
      tipsKey: "weatherTip_drizzle",
    };
  }
  if (code <= 67) {
    return {
      labelKey: "condition_rainy",
      icon: "ph-cloud-rain",
      tipsKey: "weatherTip_rainy",
    };
  }
  if (code <= 77) {
    return {
      labelKey: "condition_snow",
      icon: "ph-snowflake",
      tipsKey: "weatherTip_snow",
    };
  }
  if (code <= 82) {
    return {
      labelKey: "condition_heavyRain",
      icon: "ph-cloud-lightning",
      tipsKey: "weatherTip_heavyRain",
    };
  }
  return {
    labelKey: "condition_thunderstorm",
    icon: "ph-cloud-lightning",
    tipsKey: "weatherTip_thunderstorm",
  };
}

export type ConciergeTipKey =
  | "storm"
  | "heavyRain"
  | "rain"
  | "snow"
  | "drizzle"
  | "aqiHighRain"
  | "aqiHigh"
  | "fogLowVis"
  | "rainSoon"
  | "mistyDay"
  | "mistyNight"
  | "nightChillyStargazing"
  | "nightChilly"
  | "nightMildStargazing"
  | "nightMild"
  | "highUv"
  | "aqiModerate"
  | "dayCool"
  | "dayWarm"
  | "daySunny"
  | "dayPleasant";

export type ConciergeTipKind = "info" | "tip" | "stars";

export interface EstateConciergeTip {
  key: ConciergeTipKey;
  kind: ConciergeTipKind;
  values?: { aqi?: number; uv?: number; temp?: number };
}

/**
 * Builds up to 3 prioritized, non-contradictory estate concierge tips
 * for flashcard rotation based on live weather, AQI, visibility, UV,
 * time of day, and stargazing conditions.
 */
export function getEstateConciergeTips({
  forecast,
  aqi,
  stargazing,
}: {
  forecast: ChikmagalurForecast;
  aqi: AirQualityStatus | null;
  stargazing: StargazingQuality;
}): EstateConciergeTip[] {
  const { weathercode, is_day: isDay, temperature } = forecast.current;
  const temp = Math.round(temperature);
  const maxUpcomingPrecip = Math.max(
    0,
    ...forecast.hourly.slice(1, 4).map((h) => h.precipProb)
  );
  const tips: EstateConciergeTip[] = [];

  // 1. Active wet/severe weather or visibility/upcoming rain
  if (weathercode >= 50) {
    if (weathercode > 82) tips.push({ key: "storm", kind: "info" });
    else if (weathercode >= 80) tips.push({ key: "heavyRain", kind: "info" });
    else if (weathercode >= 68 && weathercode <= 77) tips.push({ key: "snow", kind: "info" });
    else if (weathercode >= 58) tips.push({ key: "rain", kind: "info" });
    else tips.push({ key: "drizzle", kind: "tip" });
  } else if (
    (weathercode > 3 && weathercode <= 48) ||
    forecast.currentVisibility?.level === "low"
  ) {
    tips.push({ key: "fogLowVis", kind: "info" });
  } else if (maxUpcomingPrecip >= 40) {
    tips.push({ key: "rainSoon", kind: "tip" });
  } else if (forecast.currentVisibility?.level === "misty") {
    tips.push({ key: isDay === 1 ? "mistyDay" : "mistyNight", kind: "tip" });
  }

  // 2. Air Quality advisory
  if (aqi && aqi.aqi > 100) {
    tips.push({ key: "aqiHigh", kind: "info", values: { aqi: aqi.aqi } });
  } else if (aqi && aqi.aqi > 50) {
    tips.push({ key: "aqiModerate", kind: "info", values: { aqi: aqi.aqi } });
  }

  // 3. High UV daytime advisory (skip during active rain/storms)
  if (isDay === 1 && weathercode < 50 && forecast.uvIndexMax !== null && forecast.uvIndexMax >= 7) {
    tips.push({
      key: "highUv",
      kind: "tip",
      values: { uv: Math.round(forecast.uvIndexMax) },
    });
  }

  // 4. Nighttime / Stargazing or Daytime comfort
  if (isDay === 0) {
    if (temp <= 17) {
      tips.push(
        stargazing === "great"
          ? { key: "nightChillyStargazing", kind: "stars", values: { temp } }
          : { key: "nightChilly", kind: "tip", values: { temp } }
      );
    } else {
      tips.push({
        key: stargazing === "great" ? "nightMildStargazing" : "nightMild",
        kind: stargazing === "great" ? "stars" : "tip",
      });
    }
  } else if (tips.length < 3 && weathercode <= 3 && maxUpcomingPrecip < 40) {
    if (temp <= 19) tips.push({ key: "dayCool", kind: "tip", values: { temp } });
    else if (temp >= 28) tips.push({ key: "dayWarm", kind: "tip" });
    else if (weathercode === 0) tips.push({ key: "daySunny", kind: "stars" });
    else tips.push({ key: "dayPleasant", kind: "stars" });
  }

  if (tips.length === 0) {
    tips.push({ key: "dayPleasant", kind: "stars" });
  }

  return tips.slice(0, 3);
}

/**
 * Selects the highest-priority estate concierge tip based on live weather,
 * air quality, visibility, UV, time of day, and stargazing conditions.
 */
export function getEstateConciergeTip(params: {
  forecast: ChikmagalurForecast;
  aqi: AirQualityStatus | null;
  stargazing: StargazingQuality;
}): EstateConciergeTip {
  return getEstateConciergeTips(params)[0];
}

function parseIsoClock(isoString?: string): { label: string; minutes: number } {
  if (!isoString) return { label: "--:--", minutes: 0 };
  const timePart = isoString.split("T")[1];
  if (!timePart) return { label: "--:--", minutes: 0 };
  const [hStr, mStr] = timePart.split(":");
  const h24 = Number(hStr);
  const mins = Number(mStr);
  if (!Number.isFinite(h24) || !Number.isFinite(mins)) {
    return { label: "--:--", minutes: 0 };
  }
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    label: `${h12}:${mins.toString().padStart(2, "0")} ${period}`,
    minutes: h24 * 60 + mins,
  };
}

function formatHourShort(isoString: string): { hourLabel: string; minutes: number } {
  const timePart = isoString.split("T")[1] || "";
  const [hStr] = timePart.split(":");
  const h24 = Number(hStr);
  if (!Number.isFinite(h24)) return { hourLabel: "--", minutes: 0 };
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hourLabel: `${h12} ${period}`,
    minutes: h24 * 60,
  };
}

interface RawOpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    is_day?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    weather_code?: number[];
    is_day?: number[];
    visibility?: number[];
    cloud_cover?: number[];
    relative_humidity_2m?: number[];
  };
  daily?: {
    time?: string[];
    sunrise?: string[];
    sunset?: string[];
    uv_index_max?: number[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
}

function deriveVisibilityStatus(
  visibilityMeters?: number,
  cloudCover?: number,
  humidity?: number
): VisibilityStatus | null {
  const hasVis = typeof visibilityMeters === "number" && Number.isFinite(visibilityMeters);
  const hasCloud = typeof cloudCover === "number" && Number.isFinite(cloudCover);
  const hasHum = typeof humidity === "number" && Number.isFinite(humidity);

  if (!hasVis && !hasCloud && !hasHum) return null;

  const visM = hasVis ? visibilityMeters : null;
  const cloud = hasCloud ? Math.round(cloudCover) : null;
  const hum = hasHum ? Math.round(humidity) : null;

  let level: VisibilityLevel = "clear";
  if ((visM !== null && visM < 2000) || (hum !== null && hum >= 92 && cloud !== null && cloud >= 80)) {
    level = "low";
  } else if (
    (visM !== null && visM < 8000) ||
    (hum !== null && hum >= 82 && cloud !== null && cloud >= 65)
  ) {
    level = "misty";
  }

  return {
    level,
    visibilityKm: visM !== null ? Math.round((visM / 1000) * 10) / 10 : null,
    cloudCover: cloud,
    humidity: hum,
  };
}

function buildChikmagalurForecast(raw: RawOpenMeteoResponse): ChikmagalurForecast {
  const current: CurrentWeather = {
    temperature: raw.current?.temperature_2m ?? 22,
    weathercode: raw.current?.weather_code ?? 1,
    is_day: raw.current?.is_day ?? 1,
  };

  const sunriseParsed = parseIsoClock(raw.daily?.sunrise?.[0]);
  const sunsetParsed = parseIsoClock(raw.daily?.sunset?.[0]);
  const uvIndexMax =
    typeof raw.daily?.uv_index_max?.[0] === "number"
      ? Math.round(raw.daily.uv_index_max[0])
      : null;

  const times = raw.hourly?.time ?? [];
  const temps = raw.hourly?.temperature_2m ?? [];
  const precips = raw.hourly?.precipitation_probability ?? [];
  const codes = raw.hourly?.weather_code ?? [];
  const isDays = raw.hourly?.is_day ?? [];
  const visibilities = raw.hourly?.visibility ?? [];
  const cloudCovers = raw.hourly?.cloud_cover ?? [];
  const humidities = raw.hourly?.relative_humidity_2m ?? [];

  const now = new Date();
  const currentHourKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:00`;

  let startIndex = times.findIndex((t) => t >= currentHourKey);
  if (startIndex < 0) startIndex = 0;

  const currentVisibility = deriveVisibilityStatus(
    visibilities[startIndex],
    cloudCovers[startIndex],
    humidities[startIndex]
  );

  const hourly: HourlyForecastPoint[] = [];
  for (let i = startIndex; i < times.length && hourly.length < 7; i += 2) {
    const timeIso = times[i];
    const { hourLabel, minutes } = formatHourShort(timeIso);
    hourly.push({
      timeIso,
      hourLabel,
      minutesFromMidnight: minutes,
      temperature: Math.round(temps[i] ?? current.temperature),
      precipProb: Math.round(precips[i] ?? 0),
      weathercode: codes[i] ?? current.weathercode,
      isDay: isDays[i] ?? current.is_day,
    });
  }

  const dailyTimes = raw.daily?.time ?? [];
  const dailyCodes = raw.daily?.weather_code ?? [];
  const dailyMax = raw.daily?.temperature_2m_max ?? [];
  const dailyMin = raw.daily?.temperature_2m_min ?? [];
  const dailyPrecip = raw.daily?.precipitation_probability_max ?? [];

  const daily: DailyForecastPoint[] = dailyTimes.map((dateIso, idx) => ({
    dateIso,
    weathercode: dailyCodes[idx] ?? current.weathercode,
    tempMax: Math.round(dailyMax[idx] ?? current.temperature),
    tempMin: Math.round(dailyMin[idx] ?? current.temperature - 5),
    precipProbMax: Math.round(dailyPrecip[idx] ?? 0),
  }));

  return {
    current,
    sunriseLabel: sunriseParsed.label,
    sunsetLabel: sunsetParsed.label,
    sunriseMinutes: sunriseParsed.minutes,
    sunsetMinutes: sunsetParsed.minutes,
    uvIndexMax,
    hourly,
    daily,
    currentVisibility,
  };
}

export function readCachedForecast(): ChikmagalurForecast | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WEATHER_CONFIG.forecastCacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: ChikmagalurForecast };
    if (Date.now() - parsed.ts < WEATHER_CONFIG.cacheTtlMs && parsed.data?.current) {
      return parsed.data;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

let forecastInFlightPromise: Promise<ChikmagalurForecast | null> | null = null;

export async function fetchChikmagalurForecast(
  signal?: AbortSignal
): Promise<ChikmagalurForecast | null> {
  if (signal?.aborted) return null;
  const cached = readCachedForecast();
  if (cached) return cached;

  if (forecastInFlightPromise) {
    return forecastInFlightPromise;
  }

  forecastInFlightPromise = (async () => {
    const res = await fetch(WEATHER_CONFIG.forecastApiUrl);
    if (!res.ok) return null;
    const rawJson = (await res.json()) as RawOpenMeteoResponse;
    if (!rawJson?.current) return null;

    const payload = buildChikmagalurForecast(rawJson);

    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          WEATHER_CONFIG.forecastCacheKey,
          JSON.stringify({ ts: Date.now(), data: payload })
        );
      } catch {
        // Ignore storage errors
      }
    }
    return payload;
  })().finally(() => {
    forecastInFlightPromise = null;
  });

  return forecastInFlightPromise;
}

export function readCachedWeather(): CurrentWeather | null {
  const forecast = readCachedForecast();
  if (forecast) return forecast.current;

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
  const forecast = await fetchChikmagalurForecast(signal).catch(() => null);
  if (forecast) return forecast.current;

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

export interface AirQualityStatus {
  aqi: number;
  label: string;
  tone: "success" | "warning" | "danger";
}

function classifyUsAqi(aqi: number): AirQualityStatus {
  const rounded = Math.round(aqi);
  if (rounded <= 50) return { aqi: rounded, label: "Pure Air", tone: "success" };
  if (rounded <= 100) return { aqi: rounded, label: "Moderate", tone: "warning" };
  return { aqi: rounded, label: "Unhealthy", tone: "danger" };
}

let aqiInFlightPromise: Promise<AirQualityStatus | null> | null = null;

export async function fetchChikmagalurAqi(
  signal?: AbortSignal
): Promise<AirQualityStatus | null> {
  if (signal?.aborted) return null;
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(WEATHER_CONFIG.airQualityCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { ts: number; data: AirQualityStatus };
        if (Date.now() - parsed.ts < WEATHER_CONFIG.cacheTtlMs && parsed.data) {
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (aqiInFlightPromise) {
    return aqiInFlightPromise;
  }

  aqiInFlightPromise = (async () => {
    const res = await fetch(WEATHER_CONFIG.airQualityApiUrl);
    if (!res.ok) return null;
    const json = (await res.json()) as { current?: { us_aqi?: number } };
    const rawAqi = json?.current?.us_aqi;
    if (typeof rawAqi !== "number" || !Number.isFinite(rawAqi)) return null;

    const status = classifyUsAqi(rawAqi);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          WEATHER_CONFIG.airQualityCacheKey,
          JSON.stringify({ ts: Date.now(), data: status })
        );
      } catch {
        // Ignore storage errors
      }
    }
    return status;
  })().finally(() => {
    aqiInFlightPromise = null;
  });

  return aqiInFlightPromise;
}

export interface ElevationPoint {
  label: string;
  elevationMeters: number;
}

export async function fetchRouteElevations(
  points: ReadonlyArray<{ label: string; lat: number; lng: number }>,
  signal?: AbortSignal
): Promise<ElevationPoint[] | null> {
  if (points.length === 0) return null;
  const key = points.map((p) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join("|");

  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(WEATHER_CONFIG.elevationCacheKey);
      if (raw) {
        const cache = JSON.parse(raw) as Record<string, ElevationPoint[]>;
        if (Array.isArray(cache[key])) return cache[key];
      }
    } catch {
      // Ignore storage errors
    }
  }

  const lats = points.map((p) => p.lat.toFixed(4)).join(",");
  const lngs = points.map((p) => p.lng.toFixed(4)).join(",");
  const url = `${WEATHER_CONFIG.elevationApiUrl}?latitude=${lats}&longitude=${lngs}`;

  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const json = (await res.json()) as { elevation?: number[] };
  if (!Array.isArray(json?.elevation) || json.elevation.length !== points.length) {
    return null;
  }

  const result: ElevationPoint[] = points.map((p, idx) => ({
    label: p.label,
    elevationMeters: Math.round(json.elevation![idx] ?? 0),
  }));

  if (typeof window !== "undefined") {
    try {
      const existingRaw = window.sessionStorage.getItem(WEATHER_CONFIG.elevationCacheKey);
      const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, ElevationPoint[]>) : {};
      existing[key] = result;
      window.sessionStorage.setItem(WEATHER_CONFIG.elevationCacheKey, JSON.stringify(existing));
    } catch {
      // Ignore storage errors
    }
  }

  return result;
}
