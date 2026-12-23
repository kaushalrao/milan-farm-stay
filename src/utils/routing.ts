export interface OsrmLegMetrics {
  distanceMeters: number;
  durationSeconds: number;
}

export interface OsrmRouteResult {
  coords: [number, number][];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  legs: OsrmLegMetrics[];
}

const osrmRouteCache = new Map<string, OsrmRouteResult>();

export function toWaypointKey(points: ReadonlyArray<readonly [number, number]>): string {
  return points.map(([lat, lng]) => `${lat.toFixed(4)},${lng.toFixed(4)}`).join(";");
}

export function getCachedOsrmRoute(
  points: ReadonlyArray<readonly [number, number]>
): OsrmRouteResult | null {
  return osrmRouteCache.get(toWaypointKey(points)) ?? null;
}

/**
 * Fetches a road-following driving route and per-leg distance/duration from OSRM.
 * Results are cached in memory by rounded waypoint coordinates.
 */
export async function fetchOsrmRoute(
  points: ReadonlyArray<readonly [number, number]>,
  signal?: AbortSignal
): Promise<OsrmRouteResult | null> {
  if (points.length < 2) return null;

  const key = toWaypointKey(points);
  const cached = osrmRouteCache.get(key);
  if (cached) return cached;

  const coordsParam = points.map(([lat, lng]) => `${lng},${lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;

  const data = await res.json();
  const route = data?.routes?.[0];
  const rawCoords = route?.geometry?.coordinates;
  if (!Array.isArray(rawCoords) || rawCoords.length <= 1) return null;

  const coords = rawCoords.map(
    ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
  );

  const legs: OsrmLegMetrics[] = Array.isArray(route?.legs)
    ? route.legs.map((leg: { distance?: unknown; duration?: unknown }) => ({
        distanceMeters: typeof leg?.distance === "number" ? leg.distance : 0,
        durationSeconds: typeof leg?.duration === "number" ? leg.duration : 0,
      }))
    : [];

  const result: OsrmRouteResult = {
    coords,
    totalDistanceMeters: typeof route?.distance === "number" ? route.distance : 0,
    totalDurationSeconds: typeof route?.duration === "number" ? route.duration : 0,
    legs,
  };

  osrmRouteCache.set(key, result);
  return result;
}

export function formatDistanceKm(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return "";
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function formatDurationShort(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

