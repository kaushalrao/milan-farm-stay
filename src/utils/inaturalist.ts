import { INATURALIST_CONFIG, MAP_CONFIG, STORAGE_KEYS } from "@/config/site";
import { safeLocalStorageGet, safeLocalStorageSet } from "@/utils/browser";

export type BiodiversityGroup = "Birds" | "Insects" | "Flora" | "Wildlife";
export type BiodiversityFilter = "All" | BiodiversityGroup;

export interface BiodiversityObservation {
  id: number;
  taxonId: number;
  commonName: string;
  scientificName: string;
  iconicTaxonName: string;
  taxonGroup: BiodiversityGroup;
  photoUrl: string;
  photoAttribution: string | null;
  observedOn: string;
  placeGuess: string | null;
  observationUrl: string;
}

export type BiodiversityDataSource =
  | "memory"
  | "cache"
  | "network"
  | "offline-empty"
  | "error-empty";

export interface BiodiversityFetchResult {
  observations: BiodiversityObservation[];
  source: BiodiversityDataSource;
  cachedAt: number | null;
  refreshFailed?: boolean;
}

export interface FetchNearbyBiodiversityOptions {
  signal?: AbortSignal;
  forceRefresh?: boolean;
  fetchImpl?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
}

interface BiodiversityCacheEnvelope {
  ts: number;
  data: BiodiversityObservation[];
}

interface RawINaturalistPhoto {
  url?: unknown;
  medium_url?: unknown;
  attribution?: unknown;
}

interface RawINaturalistTaxon {
  id?: unknown;
  name?: unknown;
  preferred_common_name?: unknown;
  iconic_taxon_name?: unknown;
  default_photo?: RawINaturalistPhoto | null;
}

interface RawINaturalistObservation {
  id?: unknown;
  uri?: unknown;
  observed_on?: unknown;
  place_guess?: unknown;
  taxon?: RawINaturalistTaxon | null;
  photos?: RawINaturalistPhoto[];
}

let memoryCache: BiodiversityCacheEnvelope | null = null;

export function clearBiodiversityMemoryCache(): void {
  memoryCache = null;
}

export function buildINaturalistObservationsUrl(iconicTaxa?: string): string {
  const url = new URL(INATURALIST_CONFIG.observationsApiUrl);
  url.searchParams.set("lat", String(MAP_CONFIG.stayCoords[0]));
  url.searchParams.set("lng", String(MAP_CONFIG.stayCoords[1]));
  url.searchParams.set(
    "radius",
    String(iconicTaxa === "Aves" ? INATURALIST_CONFIG.birdsRadiusKm : INATURALIST_CONFIG.radiusKm)
  );
  url.searchParams.set("quality_grade", "research");
  url.searchParams.set("photos", "true");
  url.searchParams.set("per_page", String(INATURALIST_CONFIG.perPage));
  url.searchParams.set("order_by", "observed_on");
  if (iconicTaxa) {
    url.searchParams.set("iconic_taxa", iconicTaxa);
  }
  return url.toString();
}

export function mapIconicTaxonToGroup(iconicTaxonName?: string | null): BiodiversityGroup {
  switch (iconicTaxonName) {
    case "Aves":
      return "Birds";
    case "Insecta":
    case "Arachnida":
      return "Insects";
    case "Plantae":
    case "Fungi":
      return "Flora";
    default:
      return "Wildlife";
  }
}

export function upgradeINaturalistPhotoUrl(url?: string | null): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
  } catch {
    return null;
  }

  const httpsUrl = trimmed.replace(/^http:\/\//i, "https://");
  return httpsUrl.replace(
    /([/_])square(\.[a-z0-9]+)?([?#].*)?$/i,
    (_match, sep: string, ext = "", suffix = "") => `${sep}medium${ext}${suffix}`
  );
}

function resolveObservationUrl(uri: unknown, observationId: number): string {
  const fallback = `https://www.inaturalist.org/observations/${observationId}`;
  if (typeof uri !== "string") return fallback;
  const trimmed = uri.trim();
  if (!/^https:\/\//i.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

export function normalizeINaturalistObservations(rawResults: unknown[]): BiodiversityObservation[] {
  if (!Array.isArray(rawResults)) return [];

  const normalized: BiodiversityObservation[] = [];
  const seenTaxonIds = new Set<number>();

  for (const item of rawResults) {
    if (!item || typeof item !== "object") continue;
    const obs = item as RawINaturalistObservation;

    if (typeof obs.id !== "number" || !Number.isFinite(obs.id)) continue;
    const taxon = obs.taxon;
    if (!taxon || typeof taxon !== "object") continue;
    if (typeof taxon.id !== "number" || !Number.isFinite(taxon.id)) continue;
    if (typeof taxon.name !== "string" || !taxon.name.trim()) continue;
    if (seenTaxonIds.has(taxon.id)) continue;

    const firstPhoto = Array.isArray(obs.photos) ? obs.photos[0] : undefined;
    const photoCandidates = [
      typeof firstPhoto?.url === "string" ? firstPhoto.url : null,
      typeof taxon.default_photo?.medium_url === "string" ? taxon.default_photo.medium_url : null,
      typeof taxon.default_photo?.url === "string" ? taxon.default_photo.url : null,
    ];

    let photoUrl: string | null = null;
    for (const candidate of photoCandidates) {
      const upgraded = upgradeINaturalistPhotoUrl(candidate);
      if (upgraded) {
        photoUrl = upgraded;
        break;
      }
    }

    if (!photoUrl) continue;

    seenTaxonIds.add(taxon.id);

    const scientificName = taxon.name.trim();
    const commonName =
      typeof taxon.preferred_common_name === "string" && taxon.preferred_common_name.trim()
        ? taxon.preferred_common_name.trim()
        : scientificName;
    const iconicTaxonName =
      typeof taxon.iconic_taxon_name === "string" ? taxon.iconic_taxon_name.trim() : "";

    normalized.push({
      id: obs.id,
      taxonId: taxon.id,
      commonName,
      scientificName,
      iconicTaxonName,
      taxonGroup: mapIconicTaxonToGroup(iconicTaxonName),
      photoUrl,
      photoAttribution:
        typeof firstPhoto?.attribution === "string" && firstPhoto.attribution.trim()
          ? firstPhoto.attribution.trim()
          : null,
      observedOn: typeof obs.observed_on === "string" ? obs.observed_on.trim() : "",
      placeGuess:
        typeof obs.place_guess === "string" && obs.place_guess.trim()
          ? obs.place_guess.trim()
          : null,
      observationUrl: resolveObservationUrl(obs.uri, obs.id),
    });
  }

  return normalized;
}

const VALID_BIODIVERSITY_GROUPS = new Set<BiodiversityGroup>([
  "Birds",
  "Insects",
  "Flora",
  "Wildlife",
]);

function isValidHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidBiodiversityObservation(item: unknown): item is BiodiversityObservation {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const obs = item as Record<string, unknown>;

  if (typeof obs.id !== "number" || !Number.isFinite(obs.id)) return false;
  if (typeof obs.taxonId !== "number" || !Number.isFinite(obs.taxonId)) return false;
  if (typeof obs.commonName !== "string" || !obs.commonName.trim()) return false;
  if (typeof obs.scientificName !== "string" || !obs.scientificName.trim()) return false;
  if (typeof obs.iconicTaxonName !== "string") return false;
  if (
    typeof obs.taxonGroup !== "string" ||
    !VALID_BIODIVERSITY_GROUPS.has(obs.taxonGroup as BiodiversityGroup)
  ) {
    return false;
  }
  if (!isValidHttpsUrl(obs.photoUrl)) return false;
  if (obs.photoAttribution !== null && typeof obs.photoAttribution !== "string") return false;
  if (typeof obs.observedOn !== "string") return false;
  if (obs.placeGuess !== null && typeof obs.placeGuess !== "string") return false;
  if (!isValidHttpsUrl(obs.observationUrl)) return false;

  return true;
}

export function readCachedBiodiversity(
  now: number = Date.now()
): { data: BiodiversityObservation[]; cachedAt: number } | null {
  const raw = safeLocalStorageGet(STORAGE_KEYS.biodiversityCache);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<BiodiversityCacheEnvelope>;
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      typeof parsed.ts === "number" &&
      Number.isFinite(parsed.ts) &&
      now - parsed.ts < INATURALIST_CONFIG.cacheTtlMs &&
      Array.isArray(parsed.data) &&
      parsed.data.length > 0
    ) {
      const validObservations = parsed.data.filter(isValidBiodiversityObservation);
      if (validObservations.length > 0) {
        return { data: validObservations, cachedAt: parsed.ts };
      }
    }
  } catch {
    // Ignore malformed cache entries
  }

  return null;
}

function writeCachedBiodiversity(observations: BiodiversityObservation[], ts: number): void {
  if (observations.length === 0) return;
  memoryCache = { ts, data: observations };
  safeLocalStorageSet(
    STORAGE_KEYS.biodiversityCache,
    JSON.stringify({ ts, data: observations } satisfies BiodiversityCacheEnvelope)
  );
}

function resolveValidCached(
  nowMs: number
): { data: BiodiversityObservation[]; cachedAt: number; from: "memory" | "cache" } | null {
  if (
    memoryCache &&
    nowMs - memoryCache.ts < INATURALIST_CONFIG.cacheTtlMs &&
    memoryCache.data.length > 0
  ) {
    return { data: memoryCache.data, cachedAt: memoryCache.ts, from: "memory" };
  }

  const lsCached = readCachedBiodiversity(nowMs);
  if (lsCached) {
    memoryCache = { ts: lsCached.cachedAt, data: lsCached.data };
    return { data: lsCached.data, cachedAt: lsCached.cachedAt, from: "cache" };
  }

  return null;
}

function createAbortError(signal?: AbortSignal): Error {
  if (signal?.reason instanceof Error && signal.reason.name === "AbortError") {
    return signal.reason;
  }
  return new DOMException("The operation was aborted.", "AbortError");
}

function fallbackOnRefreshFailure(nowMs: number): BiodiversityFetchResult {
  const existing = resolveValidCached(nowMs);
  if (existing) {
    return {
      observations: existing.data,
      source: existing.from,
      cachedAt: existing.cachedAt,
      refreshFailed: true,
    };
  }

  return {
    observations: [],
    source: "error-empty",
    cachedAt: null,
  };
}

export async function fetchNearbyBiodiversity(
  options: FetchNearbyBiodiversityOptions = {}
): Promise<BiodiversityFetchResult> {
  const {
    signal,
    forceRefresh = false,
    fetchImpl = fetch,
    now = Date.now,
    timeoutMs = INATURALIST_CONFIG.requestTimeoutMs,
  } = options;

  if (signal?.aborted) {
    throw createAbortError(signal);
  }

  const nowMs = now();

  if (!forceRefresh) {
    const existing = resolveValidCached(nowMs);
    if (existing) {
      return {
        observations: existing.data,
        source: existing.from,
        cachedAt: existing.cachedAt,
      };
    }
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (forceRefresh) {
      const existing = resolveValidCached(nowMs);
      if (existing) {
        return {
          observations: existing.data,
          source: existing.from,
          cachedAt: existing.cachedAt,
          refreshFailed: true,
        };
      }
    }

    return {
      observations: [],
      source: "offline-empty",
      cachedAt: null,
    };
  }

  const timeoutController = new AbortController();
  const combinedController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort();
    combinedController.abort();
  }, timeoutMs);

  const onCallerAbort = () => {
    combinedController.abort();
  };
  signal?.addEventListener("abort", onCallerAbort, { once: true });

  try {
    const [birdsSettled, generalSettled] = await Promise.allSettled([
      fetchImpl(buildINaturalistObservationsUrl("Aves"), { signal: combinedController.signal }),
      fetchImpl(buildINaturalistObservationsUrl(), { signal: combinedController.signal }),
    ]);

    if (signal?.aborted) {
      throw createAbortError(signal);
    }
    if (timeoutController.signal.aborted) {
      return forceRefresh
        ? fallbackOnRefreshFailure(now())
        : { observations: [], source: "error-empty", cachedAt: null };
    }

    const responses: Response[] = [];
    if (birdsSettled.status === "fulfilled" && birdsSettled.value.ok) {
      responses.push(birdsSettled.value);
    }
    if (generalSettled.status === "fulfilled" && generalSettled.value.ok) {
      responses.push(generalSettled.value);
    }

    if (responses.length === 0) {
      return forceRefresh
        ? fallbackOnRefreshFailure(now())
        : { observations: [], source: "error-empty", cachedAt: null };
    }

    const payloads = await Promise.all(
      responses.map((res) => res.json().catch(() => null) as Promise<{ results?: unknown } | null>)
    );

    if (signal?.aborted) {
      throw createAbortError(signal);
    }
    if (timeoutController.signal.aborted) {
      return forceRefresh
        ? fallbackOnRefreshFailure(now())
        : { observations: [], source: "error-empty", cachedAt: null };
    }

    const validResults = payloads.flatMap((json) =>
      json && Array.isArray(json.results) ? json.results : []
    );
    const hasAnyArray = payloads.some((json) => json && Array.isArray(json.results));

    if (!hasAnyArray) {
      return forceRefresh
        ? fallbackOnRefreshFailure(now())
        : { observations: [], source: "error-empty", cachedAt: null };
    }

    const observations = normalizeINaturalistObservations(validResults);
    if (observations.length > 0) {
      const fetchedAt = now();
      writeCachedBiodiversity(observations, fetchedAt);
      return {
        observations,
        source: "network",
        cachedAt: fetchedAt,
      };
    }

    return {
      observations: [],
      source: "network",
      cachedAt: null,
    };
  } catch {
    if (signal?.aborted) {
      throw createAbortError(signal);
    }

    return forceRefresh
      ? fallbackOnRefreshFailure(now())
      : { observations: [], source: "error-empty", cachedAt: null };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onCallerAbort);
  }
}
