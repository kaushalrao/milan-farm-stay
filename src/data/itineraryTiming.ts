export interface StopTimingSpec {
  /** Google Maps estimated driving time (minutes) from the previous stop or stay base. */
  driveMinutes: number;
  /** Estimated sightseeing / activity duration (minutes) at this stop. */
  visitMinutes: number;
  /** Practical buffer (minutes) for parking, walking, queues, photos, or hill-road traffic. */
  bufferMinutes: number;
  /** Optional recommended latest arrival hour (24h, e.g. 11 for morning/sunrise spots). */
  idealBeforeHour?: number;
}

export interface CalculatedStopSchedule {
  driveStartMin: number;
  arrivalMin: number;
  visitEndMin: number;
  departureMin: number;
  returnToStayMin?: number;
  driveMinutes: number;
  visitMinutes: number;
  bufferMinutes: number;
  isPastIdealWindow: boolean;
  isSkipped?: boolean;
}

export interface CalculatedDaySchedule {
  stops: CalculatedStopSchedule[];
  dayFinishMin: number;
  totalDriveMinutes: number;
  totalVisitMinutes: number;
  totalBufferMinutes: number;
  isStandaloneMode: boolean;
}

/** Default departure times (minutes from midnight) tuned for each day's itinerary. */
export const DEFAULT_DEPARTURE_MINUTES: Record<number, number> = {
  1: 6 * 60, // 6:00 AM from Bangalore
  2: 7 * 60, // 7:00 AM from Milan Farm Stay
  3: 8 * 60, // 8:00 AM from Milan Farm Stay
  4: 8 * 60, // 8:00 AM from Milan Farm Stay
  5: 6 * 60, // 6:00 AM for Western Ghats treks
};

/**
 * Per-day stop timing profiles aligned with Google Maps drive estimates
 * plus realistic stopover buffers (parking, jeep transfers, walking, breaks).
 */
export const ITINERARY_TIMING: Record<number, StopTimingSpec[]> = {
  // Day 1: Bangalore -> NH75 -> Doddagaddavalli -> Halebidu -> Yagachi -> Belur -> Mudigere -> Stay
  1: [
    { driveMinutes: 0, visitMinutes: 0, bufferMinutes: 15 }, // Departure from Bangalore (city exit & prep buffer)
    { driveMinutes: 210, visitMinutes: 45, bufferMinutes: 15 }, // Shree Doddagaddavalli Temple (~195 km, 3.5 hrs via NH75)
    { driveMinutes: 25, visitMinutes: 90, bufferMinutes: 15 }, // Hoysaleswara Temple, Halebidu (~16 km)
    { driveMinutes: 25, visitMinutes: 60, bufferMinutes: 15 }, // Yagachi Water Adventure (~19 km)
    { driveMinutes: 10, visitMinutes: 90, bufferMinutes: 15 }, // Belur Chennakeshava Temple (~3 km)
    { driveMinutes: 60, visitMinutes: 0, bufferMinutes: 15 }, // Mudigere town tea/pitstop (~36 km)
    { driveMinutes: 15, visitMinutes: 0, bufferMinutes: 0 }, // Arrival at Milan Farm Stay (~6 km)
  ],
  // Day 2: Chikmagalur circuit from Milan Farm Stay
  2: [
    { driveMinutes: 80, visitMinutes: 120, bufferMinutes: 20, idealBeforeHour: 11 }, // Mullayanagiri Base (~48 km, 1h20m)
    { driveMinutes: 30, visitMinutes: 90, bufferMinutes: 20 }, // Jhari Waterfalls (~12 km + 4x4 jeep transfer)
    { driveMinutes: 30, visitMinutes: 60, bufferMinutes: 15 }, // Datta Peeta / Baba Budangiri (~11 km)
    { driveMinutes: 20, visitMinutes: 45, bufferMinutes: 15 }, // Manikyadhara Falls (~7 km)
    { driveMinutes: 60, visitMinutes: 60, bufferMinutes: 10 }, // Hirekolale Lake (~26 km descent)
    { driveMinutes: 20, visitMinutes: 60, bufferMinutes: 10 }, // Freedom Park, Chikmagalur (~10 km)
  ],
  // Day 3: Mudigere local circuit from Milan Farm Stay
  3: [
    { driveMinutes: 35, visitMinutes: 90, bufferMinutes: 15, idealBeforeHour: 11 }, // Devaramane View Point (~23 km)
    { driveMinutes: 10, visitMinutes: 60, bufferMinutes: 10 }, // Bettada Bhairaveshwara Temple (~3 km)
    { driveMinutes: 35, visitMinutes: 120, bufferMinutes: 15 }, // Majagadahalli Waterfalls (~14 km)
  ],
  // Day 4: Kalasa & Kelagur circuit from Milan Farm Stay
  4: [
    { driveMinutes: 50, visitMinutes: 90, bufferMinutes: 15 }, // Kelagur Tea Estate (~31 km)
    { driveMinutes: 25, visitMinutes: 45, bufferMinutes: 15 }, // Ranijhari Viewpoint (~8 km)
    { driveMinutes: 20, visitMinutes: 90, bufferMinutes: 15 }, // Kodige Falls (~6 km)
    { driveMinutes: 25, visitMinutes: 60, bufferMinutes: 10 }, // Maidadi View Point (~10 km)
    { driveMinutes: 35, visitMinutes: 120, bufferMinutes: 20 }, // Hornadu Annapoorneshwari Temple (~18 km)
  ],
  // Day 5: Independent full-day trek options from Milan Farm Stay
  5: [
    { driveMinutes: 60, visitMinutes: 330, bufferMinutes: 30, idealBeforeHour: 9 }, // Netravati Peak (~35 km)
    { driveMinutes: 55, visitMinutes: 390, bufferMinutes: 30, idealBeforeHour: 9 }, // Bandaje Falls (~30 km)
    { driveMinutes: 45, visitMinutes: 180, bufferMinutes: 20, idealBeforeHour: 10 }, // Ettina Bhuja (~25 km)
  ],
};

/** Format minutes from midnight into localized-friendly 12-hour clock text (e.g. "7:30 AM"). */
export function formatClockTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins.toString().padStart(2, "0")} ${period}`;
}

/** Convert minutes from midnight to HH:MM string for `<input type="time">`. */
export function minutesToTimeInputValue(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
}

/** Parse `<input type="time">` value ("HH:MM") into minutes from midnight. */
export function timeInputValueToMinutes(value: string, fallbackMinutes: number): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return fallbackMinutes;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return fallbackMinutes;
  return hours * 60 + mins;
}

/** Format duration in minutes into concise text (e.g. "1h 20m" or "35m"). */
export function formatDurationCompact(minutes: number): string {
  if (minutes <= 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Compute per-stop ETAs and buffers for a day given a departure time (minutes from midnight).
 * Day 5 treks are calculated independently from startMinutes since travelers pick one trek per day.
 */
export function calculateDaySchedule(
  dayNum: number,
  startMinutes: number,
  stopsCount: number,
  extraBufferMinutes = 0,
  selectedStandaloneIndex = 0,
  skippedIndices?: ReadonlySet<number>,
  stopCoords?: ReadonlyArray<{ lat?: number; lng?: number }>
): CalculatedDaySchedule {
  const specs = ITINERARY_TIMING[dayNum] || [];
  const isStandaloneMode = dayNum === 5;
  const stops: CalculatedStopSchedule[] = [];

  let cursor = startMinutes;
  let totalDriveMinutes = 0;
  let totalVisitMinutes = 0;
  let totalBufferMinutes = 0;
  let lastIncludedIndex = -1;
  let lastIncludedDeparture = startMinutes;

  for (let i = 0; i < stopsCount; i++) {
    const spec = specs[i] || { driveMinutes: 30, visitMinutes: 60, bufferMinutes: 10 };
    const isSkipped = !isStandaloneMode && Boolean(skippedIndices?.has(i));

    if (isSkipped) {
      stops.push({
        driveStartMin: cursor,
        arrivalMin: cursor,
        visitEndMin: cursor,
        departureMin: cursor,
        driveMinutes: 0,
        visitMinutes: 0,
        bufferMinutes: 0,
        isPastIdealWindow: false,
        isSkipped: true,
      });
      continue;
    }

    // If an intermediate stop was skipped, estimate direct drive time between last included stop and i
    let effectiveDriveMinutes = spec.driveMinutes;
    if (
      !isStandaloneMode &&
      lastIncludedIndex !== -1 &&
      lastIncludedIndex !== i - 1 &&
      stopCoords
    ) {
      const prevCoord = stopCoords[lastIncludedIndex];
      const currCoord = stopCoords[i];
      if (
        prevCoord &&
        currCoord &&
        typeof prevCoord.lat === "number" &&
        typeof prevCoord.lng === "number" &&
        typeof currCoord.lat === "number" &&
        typeof currCoord.lng === "number"
      ) {
        // Road tortuosity factor ~1.35x over hill terrain at ~35 km/h
        const roadKm = haversineKm(
          { lat: prevCoord.lat, lng: prevCoord.lng },
          { lat: currCoord.lat, lng: currCoord.lng }
        ) * 1.35;
        effectiveDriveMinutes = Math.max(5, Math.round((roadKm / 35) * 60));
      }
    }

    const bufferMinutes = spec.bufferMinutes > 0 ? spec.bufferMinutes + extraBufferMinutes : 0;
    const driveStartMin = isStandaloneMode ? startMinutes : cursor;
    const arrivalMin = driveStartMin + effectiveDriveMinutes;
    const visitEndMin = arrivalMin + spec.visitMinutes;
    const departureMin = visitEndMin + bufferMinutes;
    const returnToStayMin = isStandaloneMode ? departureMin + effectiveDriveMinutes : undefined;

    const isPastIdealWindow =
      typeof spec.idealBeforeHour === "number" &&
      arrivalMin >= spec.idealBeforeHour * 60;

    stops.push({
      driveStartMin,
      arrivalMin,
      visitEndMin,
      departureMin,
      returnToStayMin,
      driveMinutes: effectiveDriveMinutes,
      visitMinutes: spec.visitMinutes,
      bufferMinutes,
      isPastIdealWindow,
      isSkipped: false,
    });

    if (!isStandaloneMode) {
      cursor = departureMin;
      totalDriveMinutes += effectiveDriveMinutes;
      totalVisitMinutes += spec.visitMinutes;
      totalBufferMinutes += bufferMinutes;
      lastIncludedIndex = i;
      lastIncludedDeparture = departureMin;
    }
  }

  const activeStandaloneStop = stops[selectedStandaloneIndex] || stops[0];
  const dayFinishMin = isStandaloneMode
    ? (activeStandaloneStop?.returnToStayMin ?? startMinutes)
    : lastIncludedIndex >= 0
      ? lastIncludedDeparture
      : startMinutes;

  return {
    stops,
    dayFinishMin,
    totalDriveMinutes,
    totalVisitMinutes,
    totalBufferMinutes,
    isStandaloneMode,
  };
}

