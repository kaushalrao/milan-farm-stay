import { ADVISORY_CONFIG, STORAGE_KEYS } from "@/config/site";
import {
  CLOSED_KEYWORDS,
  CONSTRUCTION_OR_BAN_KEYWORDS,
  CORRIDOR_RULES,
  DC_BAN_OVERRIDE_KEYWORDS,
  EXCLUSION_KEYWORDS,
  INFO_KEYWORDS,
  STOP_KEYWORD_MAP,
  TREK_SAFARI_KEYWORDS,
  UNRELATED_TALUK_KEYWORDS,
  WARNING_KEYWORDS,
  WEATHER_ALERT_KEYWORDS,
} from "@/data/advisoryCorridors";
import { ADVISORY_OVERRIDES } from "@/data/advisoryOverrides";
import type {
  AdvisoryCategory,
  AdvisoryLang,
  AdvisoryResponse,
  AdvisorySeverity,
  TravelAdvisory,
} from "@/types/advisory";

export interface RawRssItem {
  title: string;
  link: string;
  pubDate: string;
  sourceName: string;
  summary: string;
  lang: AdvisoryLang;
}

const ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&rsquo;": "’",
  "&lsquo;": "‘",
  "&rdquo;": "”",
  "&ldquo;": "“",
};

/** Decode common HTML/XML entities and numeric character references without a DOM. */
export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo|#39);/gi, (m) => {
      return ENTITY_MAP[m.toLowerCase()] ?? m;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

function stripCdataAndTags(raw: string): string {
  const withoutCdata = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  // Two-pass decode handles double-encoded RSS entities like &amp;nbsp;
  const decoded = decodeHtmlEntities(decodeHtmlEntities(withoutCdata));
  // Strip any HTML tags from RSS descriptions
  return decoded.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function extractTagValue(block: string, tagName: string): string {
  const match = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i").exec(
    block
  );
  return match ? stripCdataAndTags(match[1]) : "";
}

/**
 * Lightweight, DOM-free RSS XML parser for Node/Edge route handlers.
 * Extracts `<item>` entries with title, link, pubDate, source, and plain-text summary.
 */
export function parseRssItems(xml: string, lang: AdvisoryLang): RawRssItem[] {
  if (!xml) return [];
  const items: RawRssItem[] = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    let title = extractTagValue(block, "title");
    const link = extractTagValue(block, "link");
    const pubDate = extractTagValue(block, "pubDate");
    let sourceName = extractTagValue(block, "source");
    const rawDesc = extractTagValue(block, "description");

    if (!title || !link) continue;

    // Google News RSS titles often end with " - Source Name"
    if (!sourceName) {
      const dashIdx = title.lastIndexOf(" - ");
      if (dashIdx > 15) {
        sourceName = title.slice(dashIdx + 3).trim();
        title = title.slice(0, dashIdx).trim();
      } else {
        sourceName = "Local News";
      }
    } else {
      const suffix = ` - ${sourceName}`;
      if (title.endsWith(suffix)) {
        title = title.slice(0, -suffix.length).trim();
      }
    }

    // Avoid repeating the headline (+ trailing source name) as a redundant summary
    const normTitle = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const normDesc = rawDesc.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const normSource = sourceName.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    const isRedundantDesc =
      !rawDesc ||
      normDesc === normTitle ||
      normDesc === `${normTitle}${normSource}` ||
      (normDesc.startsWith(normTitle) && normDesc.length <= normTitle.length + normSource.length + 10);

    const summary = isRedundantDesc ? "" : rawDesc.slice(0, 220);

    items.push({
      title,
      link,
      pubDate,
      sourceName,
      summary,
      lang,
    });
  }

  return items;
}

const ASCII_KEYWORD_REGEX_CACHE = new Map<string, RegExp>();

function matchesAnyKeyword(haystack: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => {
    const trimmed = kw.trim();
    if (!trimmed) return false;
    // Use word-boundary matching for ASCII words so "urs" never matches "hours" or "tours"
    if (/^[a-z0-9\s.-]+$/i.test(trimmed)) {
      let regex = ASCII_KEYWORD_REGEX_CACHE.get(trimmed);
      if (!regex) {
        const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
        ASCII_KEYWORD_REGEX_CACHE.set(trimmed, regex);
      }
      return regex.test(haystack);
    }
    return haystack.includes(trimmed);
  });
}

function classifySeverity(haystack: string): AdvisorySeverity | null {
  if (matchesAnyKeyword(haystack, CLOSED_KEYWORDS)) return "closed";
  if (matchesAnyKeyword(haystack, WARNING_KEYWORDS)) return "warning";
  if (matchesAnyKeyword(haystack, INFO_KEYWORDS)) return "info";
  return null;
}

function classifyCategory(
  haystack: string,
  corridorId: TravelAdvisory["corridorId"]
): AdvisoryCategory {
  if (
    corridorId === "day5-treks" ||
    corridorId === "wildlife-safari" ||
    matchesAnyKeyword(haystack, TREK_SAFARI_KEYWORDS)
  ) {
    return "trek-safari";
  }
  if (matchesAnyKeyword(haystack, WEATHER_ALERT_KEYWORDS)) {
    return "weather";
  }
  return "roads";
}

function createStableId(title: string, link: string): string {
  const base = `${title.toLowerCase().replace(/[^a-z0-9\u0c80-\u0cff]/g, "")}:${link}`;
  let hash = 0;
  for (let i = 0; i < base.length; i++) {
    hash = (hash * 31 + base.charCodeAt(i)) | 0;
  }
  return `adv-${Math.abs(hash).toString(36)}`;
}

/**
 * 2-Gate Relevance Filter:
 * (Corridor Match) AND (Disruption Match) AND NOT (Exclusion Match),
 * plus auto-expiry (48h for weather/ghats, 7d for construction/DC bans).
 */
export function evaluateAdvisoryRelevance(
  item: RawRssItem,
  nowMs = Date.now()
): TravelAdvisory | null {
  const haystack = `${item.title} ${item.summary}`.toLowerCase();

  // Gate 3: Strict exclusion of politics, crime, sports, agri, and unrelated taluks
  if (matchesAnyKeyword(haystack, EXCLUSION_KEYWORDS)) {
    return null;
  }
  const hasDcBanOverride = matchesAnyKeyword(haystack, DC_BAN_OVERRIDE_KEYWORDS);
  if (matchesAnyKeyword(haystack, UNRELATED_TALUK_KEYWORDS) && !hasDcBanOverride) {
    return null;
  }

  // Gate 2: Disruption / travel-impact classification
  const severity = classifySeverity(haystack);
  if (!severity) return null;

  // Gate 1: Corridor & itinerary stop matching (prefer specific corridors over district-wide)
  const matchedCorridors = CORRIDOR_RULES.filter((rule) =>
    matchesAnyKeyword(haystack, rule.keywords)
  );
  if (matchedCorridors.length === 0) return null;

  const specificCorridors = matchedCorridors.filter((c) => c.id !== "district-wide");
  const primaryCorridor = specificCorridors[0] ?? matchedCorridors[0];

  // If only "district-wide" matched, require explicit tourist/road/DC ban or IMD weather alert context
  const isWeatherAlert = matchesAnyKeyword(haystack, WEATHER_ALERT_KEYWORDS);
  if (specificCorridors.length === 0 && !hasDcBanOverride && !isWeatherAlert && severity === "info") {
    return null;
  }

  // Freshness & expiry check
  const parsedDateMs = item.pubDate ? Date.parse(item.pubDate) : nowMs;
  const publishedMs = Number.isFinite(parsedDateMs) ? parsedDateMs : nowMs;
  const isLongLived = matchesAnyKeyword(haystack, CONSTRUCTION_OR_BAN_KEYWORDS);
  const maxAgeMs = isLongLived
    ? ADVISORY_CONFIG.constructionExpiryMs
    : ADVISORY_CONFIG.weatherExpiryMs;

  if (nowMs - publishedMs > maxAgeMs) {
    return null;
  }

  const affectedDaysSet = new Set<number>();
  const targetCorridors = specificCorridors.length > 0 ? specificCorridors : [primaryCorridor];
  for (const corridor of targetCorridors) {
    for (const day of corridor.affectedDays) {
      affectedDaysSet.add(day);
    }
  }

  const matchedStops = new Set<string>();
  for (const entry of STOP_KEYWORD_MAP) {
    if (matchesAnyKeyword(haystack, entry.advisoryKeywords)) {
      for (const p of entry.stopPatterns) {
        matchedStops.add(p);
      }
    }
  }

  const category = classifyCategory(haystack, primaryCorridor.id);

  return {
    id: createStableId(item.title, item.link),
    title: item.title,
    summary: item.summary,
    sourceName: item.sourceName,
    sourceUrl: item.link,
    publishedAt: new Date(publishedMs).toISOString(),
    lang: item.lang,
    severity,
    category,
    affectedDays: Array.from(affectedDaysSet).sort((a, b) => a - b),
    corridorId: primaryCorridor.id,
    corridorLabelKey: primaryCorridor.corridorLabelKey,
    matchedStops: matchedStops.size > 0 ? Array.from(matchedStops) : undefined,
  };
}

function tokenizeTitle(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u0c80-\u0cff\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function isSimilarTitle(a: string, b: string): boolean {
  const normA = a.toLowerCase().trim();
  const normB = b.toLowerCase().trim();
  if (normA === normB) return true;

  const tokensA = tokenizeTitle(normA);
  const tokensB = tokenizeTitle(normB);
  if (tokensA.size === 0 || tokensB.size === 0) return false;

  let intersection = 0;
  for (const tok of tokensA) {
    if (tokensB.has(tok)) intersection++;
  }
  const minSize = Math.min(tokensA.size, tokensB.size);
  return intersection / minSize >= 0.65;
}

const SEVERITY_RANK: Record<AdvisorySeverity, number> = {
  closed: 3,
  warning: 2,
  info: 1,
};

/**
 * Deduplicate similar headlines (preferring host overrides, higher severity, then newest)
 * and sort newest-first within severity tiers.
 */
export function dedupeAndSortAdvisories(items: TravelAdvisory[]): TravelAdvisory[] {
  const sorted = [...items].sort((a, b) => {
    if (Boolean(a.isOverride) !== Boolean(b.isOverride)) {
      return a.isOverride ? -1 : 1;
    }
    const sevDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (sevDiff !== 0) return sevDiff;
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });

  const unique: TravelAdvisory[] = [];
  for (const item of sorted) {
    const duplicate = unique.some((existing) => isSimilarTitle(existing.title, item.title));
    if (!duplicate) {
      unique.push(item);
    }
  }
  return unique;
}

/** Return active host-configured overrides that have not passed `validUntil`. */
export function getActiveOverrides(nowMs = Date.now()): TravelAdvisory[] {
  return ADVISORY_OVERRIDES.filter((entry) => {
    const validUntilMs = Date.parse(entry.validUntil);
    return Number.isFinite(validUntilMs) && validUntilMs > nowMs;
  }).map((entry) => ({
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    sourceName: entry.sourceName,
    sourceUrl: entry.sourceUrl || "",
    publishedAt: entry.publishedAt,
    lang: entry.lang,
    severity: entry.severity,
    category: entry.category ?? "roads",
    affectedDays: entry.affectedDays,
    corridorId: entry.corridorId,
    corridorLabelKey: entry.corridorLabelKey,
    matchedStops: entry.matchedStops,
    isOverride: true,
  }));
}

/** Check if an advisory applies to a specific itinerary stop card. */
export function doesAdvisoryMatchStop(
  advisory: TravelAdvisory,
  stopTitle: string,
  dayNum: number
): boolean {
  if (!advisory.affectedDays.includes(dayNum)) return false;
  if (!advisory.matchedStops || advisory.matchedStops.length === 0) {
    return advisory.corridorId !== "district-wide";
  }
  const normalizedTitle = stopTitle.toLowerCase();
  return advisory.matchedStops.some((pattern) => normalizedTitle.includes(pattern));
}

/** Read cached advisory response from localStorage (SSR-safe). */
export function readCachedAdvisories(): AdvisoryResponse | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.travelAdvisories);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdvisoryResponse;
    if (!parsed || typeof parsed.fetchedAt !== "string" || !Array.isArray(parsed.advisories)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Write advisory response to localStorage (SSR-safe). */
export function writeCachedAdvisories(response: AdvisoryResponse): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.travelAdvisories, JSON.stringify(response));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function isAdvisoryCacheStale(fetchedAt: string, nowMs = Date.now()): boolean {
  const fetchedMs = Date.parse(fetchedAt);
  if (!Number.isFinite(fetchedMs)) return true;
  return nowMs - fetchedMs > ADVISORY_CONFIG.staleThresholdMs;
}

export function isAdvisoryCacheFresh(fetchedAt: string, nowMs = Date.now()): boolean {
  const fetchedMs = Date.parse(fetchedAt);
  if (!Number.isFinite(fetchedMs)) return false;
  return nowMs - fetchedMs <= ADVISORY_CONFIG.cacheTtlMs;
}

export function formatRelativeAge(isoDate: string, nowMs = Date.now()): string {
  const ms = Date.parse(isoDate);
  if (!Number.isFinite(ms)) return "";
  const diffMin = Math.max(0, Math.floor((nowMs - ms) / 60_000));
  if (diffMin < 60) return `${Math.max(1, diffMin)}m`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d`;
}
