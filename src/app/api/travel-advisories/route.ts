import { NextResponse } from "next/server";
import { ADVISORY_CONFIG } from "@/config/site";
import {
  dedupeAndSortAdvisories,
  evaluateAdvisoryRelevance,
  getActiveOverrides,
  parseRssItems,
} from "@/utils/advisories";
import type { AdvisoryResponse, TravelAdvisory } from "@/types/advisory";

export const revalidate = 900;

export async function GET() {
  const nowMs = Date.now();
  const fetchedAt = new Date(nowMs).toISOString();

  const results = await Promise.allSettled(
    ADVISORY_CONFIG.rssFeeds.map(async (feed) => {
      const response = await fetch(feed.url, {
        signal: AbortSignal.timeout(ADVISORY_CONFIG.requestTimeoutMs),
        next: { revalidate: 900 },
        headers: {
          "User-Agent": "MilanFarmStaysConcierge/1.0 (+https://milan-farm-stay.vercel.app)",
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
      });
      if (!response.ok) {
        throw new Error(`RSS fetch failed (${response.status}) for ${feed.id}`);
      }
      const xml = await response.text();
      return parseRssItems(xml, feed.lang);
    })
  );

  let succeededFeeds = 0;
  const filteredItems: TravelAdvisory[] = [];

  for (const result of results) {
    if (result.status === "fulfilled") {
      succeededFeeds++;
      for (const rawItem of result.value) {
        const evaluated = evaluateAdvisoryRelevance(rawItem, nowMs);
        if (evaluated) {
          filteredItems.push(evaluated);
        }
      }
    }
  }

  const overrides = getActiveOverrides(nowMs);
  const advisories = dedupeAndSortAdvisories([...overrides, ...filteredItems]);

  if (succeededFeeds === 0 && advisories.length === 0) {
    const unavailablePayload: AdvisoryResponse = {
      status: "unavailable",
      advisories: [],
      fetchedAt,
    };
    return NextResponse.json(unavailablePayload, { status: 502 });
  }

  const payload: AdvisoryResponse = {
    status: advisories.length > 0 ? "alerts" : "clear",
    advisories,
    fetchedAt,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
    },
  });
}
