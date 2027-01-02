import { NextResponse } from "next/server";
import { STAYS_DATA } from "@/data/staysData";

export const dynamic = "force-dynamic";

export interface BookedRange {
  start: string; // YYYY-MM-DD (inclusive check-in)
  end: string;   // YYYY-MM-DD (exclusive check-out)
}

/**
 * Parses VEVENT DTSTART / DTEND blocks from an Airbnb iCal (.ics) feed.
 * Modeled on guest-greeter's calendar parser, but resolves the iCal URL
 * strictly server-side from STAYS_DATA by stayId to prevent SSRF.
 */
function parseIcalEvents(icsText: string): BookedRange[] {
  const events: BookedRange[] = [];
  const blocks = icsText.split("BEGIN:VEVENT");

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const dtStartMatch = block.match(/DTSTART(?:;[^:\r\n]+)*:(\d{8})/);
    const dtEndMatch = block.match(/DTEND(?:;[^:\r\n]+)*:(\d{8})/);

    if (!dtStartMatch || !dtEndMatch) continue;

    const s = dtStartMatch[1];
    const e = dtEndMatch[1];
    const start = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    const end = `${e.slice(0, 4)}-${e.slice(4, 6)}-${e.slice(6, 8)}`;

    if (end > start) {
      events.push({ start, end });
    }
  }

  return events;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const stayId = searchParams.get("stayId");

  if (!stayId) {
    return NextResponse.json({ error: "stayId is required" }, { status: 400 });
  }

  const stay = STAYS_DATA.find((item) => item.id === stayId);
  if (!stay) {
    return NextResponse.json({ error: "Stay not found" }, { status: 404 });
  }

  if (!stay.icalUrl) {
    return NextResponse.json({
      stayId: stay.id,
      configured: false,
      events: [] as BookedRange[],
    });
  }

const HALF_DAY_SECONDS = 12 * 60 * 60; // 43200s (12 hours)

  try {
    const response = await fetch(stay.icalUrl, {
      next: { revalidate: HALF_DAY_SECONDS },
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; MilanFarmStayConcierge/1.0; +https://milanfarmstay.com)",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Airbnb iCal responded with ${response.status}`);
    }

    const icsText = await response.text();
    const events = parseIcalEvents(icsText);

    return NextResponse.json(
      {
        stayId: stay.id,
        configured: true,
        events,
      },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${HALF_DAY_SECONDS}, stale-while-revalidate=3600`,
        },
      }
    );
  } catch (error) {
    console.error("Stay availability iCal fetch error:", error);
    return NextResponse.json(
      {
        stayId: stay.id,
        configured: true,
        events: [] as BookedRange[],
        error: "Unable to sync live calendar right now",
      },
      { status: 502 }
    );
  }
}
