import { NextResponse } from "next/server";
import { WEATHER_CONFIG } from "@/config/site";

export const revalidate = 1800;

interface SevenTimerSlot {
  timepoint?: number;
  cloudcover?: number;
  seeing?: number;
  transparency?: number;
}

interface SevenTimerResponse {
  dataseries?: SevenTimerSlot[];
}

export interface StargazingApiPayload {
  available: boolean;
  source: "7timer" | "none";
  cloudCoverPct?: number;
  seeing?: number;
  transparency?: number;
  fetchedAt: string;
}

function mapCloudCoverIndexToPct(index: number): number {
  const clamped = Math.min(9, Math.max(1, index));
  return Math.round(((clamped - 1) / 8) * 100);
}

export async function GET() {
  const fetchedAt = new Date().toISOString();

  try {
    const response = await fetch(WEATHER_CONFIG.stargazingApiUrl, {
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 1800 },
      headers: {
        "User-Agent": "MilanFarmStaysConcierge/1.0 (+https://milan-farm-stay.vercel.app)",
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      return NextResponse.json<StargazingApiPayload>({
        available: false,
        source: "none",
        fetchedAt,
      });
    }

    const data = (await response.json()) as SevenTimerResponse;
    const slots = (data?.dataseries ?? []).slice(0, 4);
    if (slots.length === 0) {
      return NextResponse.json<StargazingApiPayload>({
        available: false,
        source: "none",
        fetchedAt,
      });
    }

    const validCloud = slots
      .map((s) => s.cloudcover)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const validSeeing = slots
      .map((s) => s.seeing)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const validTransp = slots
      .map((s) => s.transparency)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

    if (validCloud.length === 0 || validSeeing.length === 0 || validTransp.length === 0) {
      return NextResponse.json<StargazingApiPayload>({
        available: false,
        source: "none",
        fetchedAt,
      });
    }

    const avg = (arr: number[]) => arr.reduce((sum, v) => sum + v, 0) / arr.length;

    const payload: StargazingApiPayload = {
      available: true,
      source: "7timer",
      cloudCoverPct: mapCloudCoverIndexToPct(avg(validCloud)),
      seeing: Math.round(avg(validSeeing)),
      transparency: Math.round(avg(validTransp)),
      fetchedAt,
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json<StargazingApiPayload>({
      available: false,
      source: "none",
      fetchedAt,
    });
  }
}
