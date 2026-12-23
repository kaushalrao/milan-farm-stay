import { getMoonIllumination, getMoonTimes, getTimes } from "suncalc";
import { MAP_CONFIG } from "@/config/site";

export type MoonPhaseKey =
  | "newMoon"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "fullMoon"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

export type StargazingQuality = "great" | "fair" | "bright";

export interface EstateSunWindows {
  sunriseLabel: string;
  sunsetLabel: string;
  morningGoldenWindow: string;
  eveningGoldenWindow: string;
  eveningBlueWindow: string;
}

export interface EstateMoonStatus {
  illuminationPct: number;
  phaseKey: MoonPhaseKey;
  moonriseLabel: string | null;
  moonsetLabel: string | null;
  stargazing: StargazingQuality;
}

const istTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatIstTime(date?: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  return istTimeFormatter.format(date).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

function formatWindow(start?: Date | null, end?: Date | null): string {
  const s = formatIstTime(start);
  const e = formatIstTime(end);
  if (!s || !e) return "--";
  return `${s} – ${e}`;
}

function resolveMoonPhaseKey(phase: number): MoonPhaseKey {
  if (phase < 0.0625 || phase >= 0.9375) return "newMoon";
  if (phase < 0.1875) return "waxingCrescent";
  if (phase < 0.3125) return "firstQuarter";
  if (phase < 0.4375) return "waxingGibbous";
  if (phase < 0.5625) return "fullMoon";
  if (phase < 0.6875) return "waningGibbous";
  if (phase < 0.8125) return "lastQuarter";
  return "waningCrescent";
}

function deriveStargazingQuality(
  illuminationPct: number,
  cloudCoverPct?: number | null
): StargazingQuality {
  const hasCloud = typeof cloudCoverPct === "number" && Number.isFinite(cloudCoverPct);
  if (hasCloud && cloudCoverPct >= 65) return "bright";
  if (illuminationPct <= 35 && (!hasCloud || cloudCoverPct <= 35)) return "great";
  if (illuminationPct <= 65 && (!hasCloud || cloudCoverPct < 65)) return "fair";
  return "bright";
}

/**
 * Computes offline sunrise, sunset, golden hour, and blue hour windows
 * for Milan Farm Stays in Asia/Kolkata time.
 */
export function getEstateSunWindows(date: Date = new Date()): EstateSunWindows {
  const [lat, lng] = MAP_CONFIG.stayCoords;
  const times = getTimes(date, lat, lng);

  return {
    sunriseLabel: formatIstTime(times.sunrise) ?? "--",
    sunsetLabel: formatIstTime(times.sunset) ?? "--",
    morningGoldenWindow: formatWindow(times.sunrise, times.goldenHourEnd),
    eveningGoldenWindow: formatWindow(times.goldenHour, times.sunset),
    eveningBlueWindow: formatWindow(times.sunset, times.dusk),
  };
}

/**
 * Computes offline moon illumination, phase, rise/set times, and stargazing quality
 * (optionally refined with Open-Meteo cloud cover when online).
 */
export function getEstateMoonStatus(
  date: Date = new Date(),
  cloudCoverPct?: number | null
): EstateMoonStatus {
  const [lat, lng] = MAP_CONFIG.stayCoords;
  const illum = getMoonIllumination(date);
  const moonTimes = getMoonTimes(date, lat, lng);

  const illuminationPct = Math.round(illum.fraction * 100);
  const phaseKey = resolveMoonPhaseKey(illum.phase);

  return {
    illuminationPct,
    phaseKey,
    moonriseLabel: moonTimes.alwaysUp || moonTimes.alwaysDown ? null : formatIstTime(moonTimes.rise),
    moonsetLabel: moonTimes.alwaysUp || moonTimes.alwaysDown ? null : formatIstTime(moonTimes.set),
    stargazing: deriveStargazingQuality(illuminationPct, cloudCoverPct),
  };
}
