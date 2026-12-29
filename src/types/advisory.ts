export type AdvisorySeverity = "closed" | "warning" | "info";

export type AdvisoryCategory = "roads" | "trek-safari" | "weather";

export type AdvisoryFeedStatus = "alerts" | "clear" | "unavailable";

export type AdvisoryLang = "en" | "kn";

export type AdvisoryCorridorId =
  | "day1-approach"
  | "day2-hills"
  | "day3-mudigere"
  | "day4-kalasa"
  | "day5-treks"
  | "wildlife-safari"
  | "ghat-roads"
  | "district-wide";

export interface TravelAdvisory {
  id: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  lang: AdvisoryLang;
  severity: AdvisorySeverity;
  category: AdvisoryCategory;
  affectedDays: number[];
  corridorId: AdvisoryCorridorId;
  corridorLabelKey: string;
  /** Normalized stop keywords or titles matched for per-stop badges. */
  matchedStops?: string[];
  isOverride?: boolean;
}

export interface AdvisoryResponse {
  status: AdvisoryFeedStatus;
  advisories: TravelAdvisory[];
  fetchedAt: string;
  isStale?: boolean;
}

export interface AdvisoryOverrideEntry {
  id: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl?: string;
  publishedAt: string;
  /** ISO timestamp after which this manual host override auto-expires. */
  validUntil: string;
  lang: AdvisoryLang;
  severity: AdvisorySeverity;
  category?: AdvisoryCategory;
  affectedDays: number[];
  corridorId: AdvisoryCorridorId;
  corridorLabelKey: string;
  matchedStops?: string[];
}
