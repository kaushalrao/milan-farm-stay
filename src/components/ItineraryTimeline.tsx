"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { m, AnimatePresence, LayoutGroup, useReducedMotion } from "framer-motion";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Binoculars,
  Car,
  CheckCircle2,
  Clock,
  CloudFog,
  EyeOff,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  WifiOff,
  X,
} from "lucide-react";
import GoogleMapsIcon from "./GoogleMapsIcon";
import AppLogoLoader from "./ui/AppLogoLoader";
import ElevationProfile from "./ElevationProfile";
import ItineraryShareBanner from "./ItineraryShareBanner";
import type { MapStop } from "./MapView";
import type { TimelineStop, RestaurantStop, DaySummaryEntry } from "@/types/itinerary";
import type { AdvisoryFeedStatus, TravelAdvisory } from "@/types/advisory";
import { CONTACTS, EXTERNAL_LINKS, MAP_CONFIG, STORAGE_KEYS } from "@/config/site";
import { useTravelAdvisories } from "@/hooks/useTravelAdvisories";
import { doesAdvisoryMatchStop, formatRelativeAge } from "@/utils/advisories";
import {
  slugify,
  copyToClipboard,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from "@/utils/browser";
import {
  fetchChikmagalurForecast,
  getWeatherDetails,
  type ChikmagalurForecast,
} from "@/utils/weather";
import {
  fetchOsrmRoute,
  formatDistanceKm,
  formatDurationShort,
  toWaypointKey,
  type OsrmLegMetrics,
  type OsrmRouteResult,
} from "@/utils/routing";
import {
  DEFAULT_DEPARTURE_MINUTES,
  calculateDaySchedule,
  formatClockTime,
  type CalculatedStopSchedule,
} from "@/data/itineraryTiming";

const START_TIME_PRESETS = [360, 420, 480, 540]; // 6:00 AM - 9:00 AM

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-soft-beige rounded-2xl flex items-center justify-center">
      <AppLogoLoader size="md" label="Loading Map..." />
    </div>
  ),
});

const TravelAdvisorySheet = dynamic(() => import("./TravelAdvisorySheet"), {
  ssr: false,
});

type CategoryFilter = "all" | "sightseeing" | "food";

const DAY_IDS = ["1", "2", "3", "4", "5"] as const;

function FilterSlidersIcon({ className = "w-3.5 h-3.5 shrink-0" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 4h12M2 8h12M2 12h12" />
      <circle cx="5.5" cy="4" r="1.5" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.5" fill="currentColor" />
      <circle cx="6.5" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

/** Build a Google Maps multi-stop directions URL using landmark names for accurate place labels across all days. */
function buildCompleteRouteUrl(
  stops: TimelineStop[],
  activeTab: number,
  activeStopIndex?: number | null,
  skippedIndices?: ReadonlySet<number>
): string {
  if (!stops || stops.length === 0) return "https://maps.google.com";

  const stayPlace = "Milan Farm Stay, Mudigere, Karnataka";
  const cleanTitle = (title?: string) =>
    (title || "").replace("Departure from ", "").replace("Arrival at ", "").trim();

  const toPoint = (stop: TimelineStop): string => {
    const searchPrefix = "https://www.google.com/maps/search/";
    if (stop.mapsUrl && stop.mapsUrl.startsWith(searchPrefix)) {
      const rawQuery = stop.mapsUrl.slice(searchPrefix.length).split("?")[0];
      const decoded = decodeURIComponent(rawQuery.replace(/\+/g, " ")).trim();
      if (decoded) {
        return /karnataka|bangalore|bengaluru|mudigere|chikmagalur|halebidu|belur|kalasa/i.test(
          decoded
        )
          ? decoded
          : `${decoded}, Chikmagalur, Karnataka`;
      }
    }

    const title = cleanTitle(stop.title)
      .replace(/\s*\([^)]*\)\s*/g, " ")
      .trim();
    if (title) {
      return /karnataka|bangalore|bengaluru|chikmagalur/i.test(title)
        ? title
        : `${title}, Chikmagalur, Karnataka`;
    }

    if (
      typeof stop.lat === "number" &&
      Number.isFinite(stop.lat) &&
      typeof stop.lng === "number" &&
      Number.isFinite(stop.lng)
    ) {
      return `${stop.lat},${stop.lng}`;
    }

    return stayPlace;
  };

  // Day 5 treks are standalone full-day options from Stay
  if (activeTab === 5) {
    const target =
      activeStopIndex != null && stops[activeStopIndex] ? stops[activeStopIndex] : stops[0];
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      stayPlace
    )}&destination=${encodeURIComponent(toPoint(target))}&travelmode=driving`;
  }

  // Day 1 road trip: Bangalore -> NH75 (Kunigal -> Hassan) -> active middle stops -> Milan Farm Stay
  if (activeTab === 1) {
    const origin = toPoint(stops[0]);
    const destination = toPoint(stops[stops.length - 1]);
    const middleStops = stops
      .slice(1, -1)
      .filter((_, idx) => !skippedIndices?.has(idx + 1))
      .map(toPoint);
    const nh75Via = stops.length >= 2 ? ["Kunigal, Karnataka", "Hassan, Karnataka"] : [];
    const waypoints = [...nh75Via, ...middleStops].join("|");
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      origin
    )}&destination=${encodeURIComponent(destination)}${
      waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ""
    }&travelmode=driving`;
  }

  // Days 2-4 circuits start from Milan Farm Stay
  const activeStops = stops.filter((_, idx) => !skippedIndices?.has(idx));
  const routeStops = activeStops.length > 0 ? activeStops : stops;
  const destination = toPoint(routeStops[routeStops.length - 1]);
  const waypoints = routeStops.slice(0, -1).map(toPoint).join("|");
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    stayPlace
  )}&destination=${encodeURIComponent(destination)}${
    waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ""
  }&travelmode=driving`;
}

function CompactStopCard({
  stop,
  index,
  stepNumber,
  isActive,
  isSkipped = false,
  canSkip = false,
  disableSkip = false,
  expandSignal,
  schedule,
  liveLeg,
  stopAdvisory,
  onLocate,
  onToggleSkip,
  cardRef,
}: {
  stop: TimelineStop;
  index: number;
  stepNumber: number;
  isActive: boolean;
  isSkipped?: boolean;
  canSkip?: boolean;
  disableSkip?: boolean;
  expandSignal: number;
  schedule?: CalculatedStopSchedule;
  liveLeg?: OsrmLegMetrics;
  stopAdvisory?: TravelAdvisory;
  onLocate: () => void;
  onToggleSkip?: () => void;
  cardRef: (el: HTMLDivElement | null) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAdvisoryExpanded, setIsAdvisoryExpanded] = useState(false);
  const [cardHeight, setCardHeight] = useState<number | null>(null);
  const cardBodyRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("ItineraryTimeline");
  const tAdv = useTranslations("TravelAdvisory");
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const el = cardBodyRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      setCardHeight(el.offsetHeight);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const stopId = stop.title ? `stop-${slugify(stop.title)}` : `stop-${index}`;

  const detailItems = [
    stop.bestTime && {
      key: "bestTime",
      icon: "ph-clock",
      label: t("bestTime"),
      value: stop.bestTime,
    },
    stop.entryFee && {
      key: "entryFee",
      icon: "ph-ticket",
      label: t("entryFee"),
      value: stop.entryFee,
    },
    stop.parkingInfo && {
      key: "parking",
      icon: "ph-car-profile",
      label: t("parking"),
      value: stop.parkingInfo,
    },
    stop.tips && {
      key: "photoTip",
      icon: "ph-camera",
      label: t("photoTip"),
      value: stop.tips,
    },
    stop.localTips && {
      key: "localTip",
      icon: "ph-info",
      label: t("localTip"),
      value: stop.localTips,
    },
    stop.nearbyCafes && {
      key: "nearbyFood",
      icon: "ph-coffee",
      label: t("nearbyFood"),
      value: stop.nearbyCafes,
    },
  ].filter(Boolean) as { key: string; icon: string; label: string; value: string }[];

  const hasDetails = detailItems.length > 0;
  const toggleLabel = (isExpanded ? t("hideDetails") : t("viewDetails")).replace(/^[▼▲]\s*/, "");

  useEffect(() => {
    if (expandSignal > 0 && hasDetails) {
      setTimeout(() => setIsExpanded(true), 0);
    }
  }, [expandSignal, hasDetails]);

  const heroMediaContent = (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 via-black/15 to-transparent z-[5]"
        aria-hidden="true"
      />

      {/* Number Badge + Category Pill */}
      <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
        <span
          className={`w-6 h-6 rounded-full text-[11.5px] font-bold tabular-nums flex items-center justify-center shadow-sm ring-2 ring-white/90 dark:ring-black/50 transition-colors ${
            isSkipped
              ? "bg-text-muted text-white"
              : isActive
                ? "bg-accent-solid text-white"
                : "bg-inverted text-inverted-fg"
          }`}
        >
          {isSkipped ? "–" : stepNumber}
        </span>
        {stop.category && (
          <span className="bg-warm-white/95 border border-border backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase text-dark shadow-sm tracking-[0.06em]">
            {stop.category}
          </span>
        )}
      </div>

      {stop.img && (
        <Image
          src={stop.img}
          alt={stop.title || ""}
          fill
          sizes="(max-width: 768px) 92vw, 640px"
          loading="lazy"
          className="object-cover transition-transform duration-300 md:group-hover:scale-[1.03]"
        />
      )}
    </>
  );

  return (
    <div
      ref={cardRef}
      id={stopId}
      className="relative mb-4 group stop-card scroll-mt-40"
      data-stop-title={stop.title}
    >
      <article
        className={`relative @container rounded-2xl overflow-hidden transition-[box-shadow,border-color,background-color] duration-200 border ${
          isSkipped
            ? "bg-subtle/80 border-dashed border-border-strong shadow-none"
            : isActive
              ? "bg-warm-white border-airbnb-coral ring-2 ring-airbnb-coral/25 shadow-[0_6px_20px_-6px_rgba(var(--app-accent-rgb),0.25)]"
              : "bg-warm-white border-border shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-border-strong hover:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.09)]"
        }`}
      >
        {/* Monotonic ResizeObserver-driven height animation (60fps on Mac Chrome, iOS WebKit & Android) */}
        <m.div
          animate={cardHeight !== null && !shouldReduceMotion ? { height: cardHeight } : undefined}
          transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.23, 1, 0.32, 1] }}
          className="overflow-hidden"
        >
          <div ref={cardBodyRef}>
            {isSkipped ? (
              <div className="relative p-3 sm:p-3.5 pr-10 flex items-center gap-3">
                <div className="min-w-0 flex items-center gap-3">
                  {stop.img ? (
                    <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-border/80 bg-soft-beige">
                      <Image
                        src={stop.img}
                        alt={stop.title || ""}
                        fill
                        sizes="56px"
                        loading="lazy"
                        className="object-cover grayscale opacity-75"
                      />
                    </div>
                  ) : (
                    <span
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-soft-beige border border-border/80 text-text-muted flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <MapPin className="w-4 h-4" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <h4 className="font-serif text-[15px] sm:text-[16px] leading-snug font-bold line-through text-text-muted">
                      {stop.title}
                    </h4>
                    <p className="text-[11px] sm:text-[11.5px] font-medium text-text-muted mt-0.5 leading-snug">
                      {t("skippedBadge")}
                    </p>
                  </div>
                </div>

                {canSkip && onToggleSkip && (
                  <button
                    type="button"
                    onClick={onToggleSkip}
                    aria-pressed={true}
                    aria-label={t("includeStop")}
                    title={t("includeStopHint")}
                    className="absolute top-2.5 right-2.5 z-20 w-6 h-6 rounded-full bg-forest-solid hover:bg-forest-solid-hover text-white shadow-sm flex items-center justify-center transition-[transform,background-color] duration-150 active:scale-90 cursor-pointer touch-manipulation after:absolute after:-inset-2.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              <>
            <div className="relative h-[136px] sm:h-[152px] w-full overflow-hidden bg-soft-beige/40">
              {hasDetails ? (
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-expanded={isExpanded}
                  aria-label={`${stop.title || ""} — ${toggleLabel}`}
                  className="relative block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-[-2px]"
                >
                  {heroMediaContent}
                </button>
              ) : (
                heroMediaContent
              )}

              {canSkip && onToggleSkip && (
                <button
                  type="button"
                  onClick={onToggleSkip}
                  disabled={disableSkip}
                  aria-pressed={false}
                  aria-label={t("skipStop")}
                  title={disableSkip ? t("keepOneStopHint") : t("skipStopHint")}
                  className="absolute top-2.5 right-2.5 z-20 w-6 h-6 rounded-full bg-warm-white/95 hover:bg-warm-white border border-border backdrop-blur-md text-text-secondary hover:text-dark shadow-sm flex items-center justify-center transition-colors cursor-pointer touch-manipulation after:absolute after:-inset-2.5 after:content-[''] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                >
                  <X className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-serif text-[17.5px] sm:text-[19px] leading-snug tracking-[-0.01em] font-bold text-dark">
                  {stop.title}
                </h4>
              </div>

              {schedule ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-secondary tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-dark">
                <i className="ph-fill ph-clock-countdown text-[14px] text-forest-text shrink-0" aria-hidden="true"></i>
                <span>
                  {schedule.driveMinutes === 0 && schedule.visitMinutes === 0
                    ? `${t("departLabel")} ${formatClockTime(schedule.departureMin)}`
                    : schedule.visitMinutes === 0 && schedule.bufferMinutes === 0
                      ? `${t("arriveLabel")} ${formatClockTime(schedule.arrivalMin)}`
                      : `${formatClockTime(schedule.arrivalMin)} – ${formatClockTime(schedule.departureMin)}`}
                </span>
              </span>

              {((liveLeg && liveLeg.distanceMeters > 0 && liveLeg.durationSeconds > 0) ||
                stop.drivingTime) && (() => {
                const effectiveDurationSeconds =
                  liveLeg && liveLeg.durationSeconds > 0
                    ? schedule.driveMinutes > 0
                      ? Math.max(schedule.driveMinutes * 60, Math.round(liveLeg.durationSeconds * 1.35))
                      : liveLeg.durationSeconds
                    : 0;
                return (
                  <span
                    className="inline-flex items-center gap-1 font-medium whitespace-nowrap"
                    title={stop.drivingTime || t("liveDriveLabel")}
                  >
                    <i className="ph-bold ph-car text-[12px] text-text-muted shrink-0" aria-hidden="true"></i>
                    <span>
                      {liveLeg && liveLeg.distanceMeters > 0 && effectiveDurationSeconds > 0
                        ? `~${formatDistanceKm(liveLeg.distanceMeters)}, ${formatDurationShort(effectiveDurationSeconds)}`
                        : stop.drivingTime}
                    </span>
                  </span>
                );
              })()}

              {schedule.isPastIdealWindow && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-soft text-warning border border-warning-border text-[10.5px] font-semibold">
                  <i className="ph-fill ph-sun-horizon text-[11px]" aria-hidden="true"></i>
                  <span>{t("lateArrivalHint")}</span>
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-text-secondary text-[11.5px] font-semibold">
              {stop.drivingTime && (
                <span className="bg-soft-beige/70 border border-border px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                  <i className="ph-bold ph-car text-[12px] text-text-muted" aria-hidden="true"></i>
                  <span>{stop.drivingTime}</span>
                </span>
              )}
              {stop.duration && stop.duration !== "N/A" && (
                <span className="bg-soft-beige/70 border border-border px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                  <i className="ph-bold ph-clock text-[12px] text-text-muted" aria-hidden="true"></i>
                  <span>{stop.duration}</span>
                </span>
              )}
            </div>
          )}

          {stop.desc && (
            <p className="text-text-secondary text-[13px] leading-[1.45] line-clamp-2">
              {stop.desc}
            </p>
          )}

          {stopAdvisory && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setIsAdvisoryExpanded((prev) => !prev)}
                aria-expanded={isAdvisoryExpanded}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-opacity hover:opacity-90 cursor-pointer ${
                  stopAdvisory.severity === "closed"
                    ? "bg-danger-soft text-danger border-danger-border"
                    : stopAdvisory.severity === "warning"
                      ? "bg-warning-soft text-warning border-warning-border"
                      : "bg-info-soft text-info border-info-border"
                }`}
              >
                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>
                  {stopAdvisory.severity === "closed"
                    ? tAdv("severityClosed")
                    : stopAdvisory.severity === "warning"
                      ? tAdv("severityWarning")
                      : tAdv("severityInfo")}
                </span>
                <span className="opacity-75">· {isAdvisoryExpanded ? t("hideDetails").replace(/^[▼▲]\s*/, "") : tAdv("stopNoticeTap")}</span>
              </button>

              <AnimatePresence initial={false}>
                {isAdvisoryExpanded && (
                  <m.div
                    initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                    animate={shouldReduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.18, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-xl border border-border bg-subtle/80 p-3 space-y-2 text-[12px]">
                      <p lang={stopAdvisory.lang} className="font-semibold text-dark leading-snug">
                        {stopAdvisory.title}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {stopAdvisory.sourceName}
                        {formatRelativeAge(stopAdvisory.publishedAt)
                          ? ` · ${tAdv("ageAgo", { age: formatRelativeAge(stopAdvisory.publishedAt) })}`
                          : ""}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {canSkip && onToggleSkip && !disableSkip && (
                          <button
                            type="button"
                            onClick={onToggleSkip}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-control-border bg-control hover:bg-control-hover text-dark text-[11.5px] font-semibold transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t("skipStop")}</span>
                          </button>
                        )}
                        <a
                          href={`https://wa.me/${CONTACTS.hostAthula.whatsappNumber}?text=${encodeURIComponent(
                            tAdv("whatsappCheckMessage", {
                              title: stopAdvisory.title,
                              corridor: stop.title || tAdv(stopAdvisory.corridorLabelKey),
                            })
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-whatsapp hover:bg-whatsapp-hover text-white text-[11.5px] font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{tAdv("askHostWhatsApp")}</span>
                        </a>
                      </div>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Action Bar */}
          <footer className="pt-2.5 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center justify-between gap-2 flex-1 min-w-0">
              {hasDetails ? (
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-expanded={isExpanded}
                  className="text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-full border border-transparent bg-transparent text-text-secondary hover:bg-soft-beige hover:text-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 whitespace-nowrap"
                >
                  <i
                    className={`ph-bold ph-caret-down text-[12px] transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  ></i>
                  <span>{toggleLabel}</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center justify-end gap-2 shrink-0">
                {typeof stop.lat === "number" && typeof stop.lng === "number" && (
                  <button
                    type="button"
                    onClick={onLocate}
                    aria-label={t("locateOnMap")}
                    title={t("locateOnMap")}
                    className={`relative inline-flex items-center justify-center w-8 h-8 sm:w-auto sm:px-3 sm:min-h-[34px] after:absolute after:-inset-1.5 after:content-[''] sm:after:hidden border rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-colors gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 ${
                      isActive
                        ? "border-airbnb-coral bg-accent-soft text-airbnb-coral shadow-xs"
                        : "border-control-border bg-control text-dark hover:bg-control-hover hover:border-dark/40 shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                    }`}
                  >
                    <i className="ph-bold ph-crosshair text-[13px]" aria-hidden="true"></i>
                    <span className="hidden sm:inline">{t("locateOnMap")}</span>
                  </button>
                )}

                {stop.mapsUrl && (
                  <m.a
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                    href={stop.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="relative inline-flex items-center justify-center px-3 sm:px-3.5 min-h-[32px] sm:min-h-[34px] after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] sm:after:hidden rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-colors gap-1.5 whitespace-nowrap border border-control-border bg-control text-dark shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] hover:bg-control-hover hover:border-dark/40 focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                  >
                    <GoogleMapsIcon className="h-3 sm:h-3.5 w-auto shrink-0" />
                    <span>{t("maps")}</span>
                  </m.a>
                )}
              </div>
            </div>

            {stop.bookingLink && (
              <m.a
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                href={stop.bookingLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center w-full sm:w-auto shrink-0 px-3.5 min-h-[38px] sm:min-h-[36px] bg-accent-solid text-white rounded-full text-[12px] font-semibold shadow-xs transition-colors hover:bg-accent-solid-hover gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
              >
                <i className="ph-bold ph-ticket text-[13px]" aria-hidden="true"></i>
                <span>{t("bookEntry")}</span>
              </m.a>
            )}
          </footer>

          {/* Expandable Details */}
          <AnimatePresence initial={false}>
            {isExpanded && hasDetails && (
              <m.div
                initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="pt-3 border-t border-border grid grid-cols-1 @md:grid-cols-2 gap-2">
                  {detailItems.map((item) => (
                    <div
                      key={item.key}
                      className="bg-soft-beige/60 p-2.5 rounded-xl border border-border flex items-start gap-2.5"
                    >
                      <span className="w-7 h-7 rounded-lg bg-forest-soft text-forest-text flex items-center justify-center shrink-0 mt-0.5">
                        <i className={`ph-fill ${item.icon} text-[14px]`} aria-hidden="true"></i>
                      </span>
                      <div className="min-w-0">
                        <h5 className="font-semibold text-dark text-[11.5px] leading-tight mb-0.5">
                          {item.label}
                        </h5>
                        <p className="text-[11.5px] leading-snug text-text-secondary">
                          {item.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>
              </>
            )}
          </div>
        </m.div>
      </article>
    </div>
  );
}

function DaySummaryCard({
  dayNum,
  elevationPoints,
  routeSummary,
  activeStopsCount,
  totalStopsCount,
  customStartTimeLabel,
  onSelectDay,
  onOpenMapModal,
  completeRouteUrl,
  showDockedFilters,
  isFilterCustomized,
  onOpenFilters,
  advisoryStatus,
  advisoryCount = 0,
  hasClosedAdvisory = false,
  advisoryHasMounted = false,
  onOpenAdvisories,
}: {
  dayNum: number;
  elevationPoints?: ReadonlyArray<{ label: string; lat: number; lng: number }>;
  routeSummary?: { distanceMeters: number; durationSeconds: number } | null;
  activeStopsCount?: number;
  totalStopsCount?: number;
  customStartTimeLabel?: string;
  onSelectDay?: (day: string) => void;
  onOpenMapModal: () => void;
  completeRouteUrl: string;
  showDockedFilters?: boolean;
  isFilterCustomized?: boolean;
  onOpenFilters?: () => void;
  advisoryStatus?: AdvisoryFeedStatus;
  advisoryCount?: number;
  hasClosedAdvisory?: boolean;
  advisoryHasMounted?: boolean;
  onOpenAdvisories?: () => void;
}) {
  const data = useTranslations("Data");
  const daySummaries = data.raw("daySummaries") as Record<string, DaySummaryEntry>;
  const summary = daySummaries[String(dayNum)] || daySummaries["1"];
  const [copied, setCopied] = useState(false);
  const [showElevation, setShowElevation] = useState(false);
  const [forecast, setForecast] = useState<ChikmagalurForecast | null>(null);
  const hasElevationProfile = (dayNum === 2 || dayNum === 5) && (elevationPoints?.length ?? 0) >= 2;
  const t = useTranslations("ItineraryTimeline");
  const tAdv = useTranslations("TravelAdvisory");
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    fetchChikmagalurForecast(controller.signal)
      .then((res) => {
        if (res) setForecast(res);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const dayForecast = forecast?.daily?.[dayNum - 1];
  const weatherCode = dayForecast?.weathercode ?? forecast?.current.weathercode;
  const isDay = dayNum === 1 ? (forecast?.current.is_day ?? 1) : 1;
  const weatherIcon =
    typeof weatherCode === "number" ? getWeatherDetails(weatherCode, isDay).icon : null;
  const weatherLabel = dayForecast
    ? `${dayForecast.tempMax}°/${dayForecast.tempMin}°C`
    : forecast?.current
      ? `${Math.round(forecast.current.temperature)}°C`
      : null;

  const showVisibilityPill =
    (dayNum === 2 || dayNum === 3 || dayNum === 5) && forecast?.currentVisibility;
  const visibility = forecast?.currentVisibility;
  const visibilityText =
    visibility?.level === "clear"
      ? t("visibilityClear")
      : visibility?.level === "misty"
        ? t("visibilityMisty")
        : visibility?.level === "low"
          ? t("visibilityLow")
          : null;

  const driveSummaryText =
    routeSummary && routeSummary.distanceMeters > 0 && routeSummary.durationSeconds > 0
      ? `~${formatDistanceKm(routeSummary.distanceMeters)} · ${formatDurationShort(routeSummary.durationSeconds)}`
      : null;

  const handleShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}?day=${dayNum}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Day ${dayNum}: ${summary.title} - Milan Farm Stays`,
          text: `Check out Day ${dayNum} of the Milan Farm Stays itinerary!`,
          url,
        });
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.warn("Error sharing", err);
        }
      }
    } else {
      const ok = await copyToClipboard(url);
      if (ok) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const rawStopsText = (summary.stopsLabel || summary.text.split("•")[0]?.trim() || summary.text).replace(
    /^📍\s*/,
    ""
  );
  const stopsText =
    typeof activeStopsCount === "number" &&
    typeof totalStopsCount === "number" &&
    activeStopsCount !== totalStopsCount
      ? rawStopsText.replace(/\d+/, String(activeStopsCount))
      : rawStopsText;
  const noteText =
    customStartTimeLabel && summary.note
      ? summary.note.replace(/\d{1,2}:\d{2}\s*(?:AM|PM)?/i, customStartTimeLabel)
      : summary.note;
  const routePillText = driveSummaryText || summary.fallbackRoute || null;

  return (
    <>
      {/* Non-sticky Day Overview Header (scrolls naturally so cards get maximum screen room) */}
      <div className="mx-auto max-w-xl lg:max-w-7xl bg-warm-white border border-border rounded-2xl p-3.5 sm:px-5 sm:py-4 mb-2.5 shadow-xs">
        {/* Row 1: Title & Uniform 44px Actions */}
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif text-[18px] sm:text-[21px] font-bold text-dark leading-snug min-w-0">
            {summary.title}
          </h3>

          <div className="flex items-center gap-2 shrink-0">
            {hasElevationProfile && (
              <button
                type="button"
                onClick={() => setShowElevation((prev) => !prev)}
                aria-expanded={showElevation}
                aria-label={showElevation ? t("hideElevationLabel") : t("showElevationLabel")}
                className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 ${
                  showElevation
                    ? "bg-inverted text-inverted-fg border-transparent"
                    : "bg-soft-beige text-dark hover:bg-muted border-border"
                }`}
                title={t("elevationProfileTitle")}
              >
                <i className="ph-bold ph-mountains text-[16px]" aria-hidden="true"></i>
                <span className="hidden sm:inline">{t("elevationButton")}</span>
              </button>
            )}

            <m.button
              type="button"
              whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
              onClick={handleShare}
              aria-label={t("shareThisDay")}
              className="w-11 h-11 flex items-center justify-center bg-soft-beige rounded-xl text-dark hover:bg-muted transition-colors border border-border cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
              title={t("shareThisDay")}
            >
              <i
                className={`ph-bold ${copied ? "ph-check text-success" : "ph-share-network"} text-[16px]`}
                aria-hidden="true"
              ></i>
            </m.button>
          </div>
        </div>

        {/* Tier 1: Full-Width Quiet Inline Trip Summary */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary font-medium tabular-nums">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
            <span>{stopsText}</span>
          </span>

          {routePillText && (
            <span
              className="inline-flex items-center gap-1 text-dark font-semibold whitespace-nowrap"
              title={driveSummaryText ? t("liveDriveLabel") : undefined}
            >
              <Car className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
              <span>{routePillText}</span>
            </span>
          )}

          {noteText && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
              <span>{noteText}</span>
            </span>
          )}
        </div>

        {/* Tier 2: Compact Live Conditions & Advisory Bar */}
        {(weatherLabel || (showVisibilityPill && visibilityText) || (advisoryHasMounted && onOpenAdvisories)) && (
          <div className="mt-2.5 pt-2.5 border-t border-border/60 flex flex-wrap items-center gap-1.5 text-[11px] sm:text-[11.5px] font-medium">
            {weatherLabel && weatherIcon && (
              <span
                className="inline-flex items-center gap-1 min-h-[26px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-soft-beige/80 text-dark font-semibold border border-border/70 tabular-nums whitespace-nowrap"
                title="Chikmagalur Forecast"
              >
                <i
                  className={`ph-fill ${weatherIcon} text-warning text-[12px] sm:text-[13px] shrink-0`}
                  aria-hidden="true"
                ></i>
                <span>{weatherLabel}</span>
              </span>
            )}

            {showVisibilityPill && visibility && visibilityText && (
              <span
                className={`inline-flex items-center gap-1 min-h-[26px] px-2 sm:px-2.5 py-0.5 rounded-lg font-semibold border whitespace-nowrap ${
                  visibility.level === "clear"
                    ? "bg-success-soft/80 text-success border-success-border/80"
                    : visibility.level === "misty"
                      ? "bg-warning-soft/80 text-warning border-warning-border/80"
                      : "bg-danger-soft/80 text-danger border-danger-border/80"
                }`}
                title={
                  visibility.visibilityKm !== null
                    ? `Visibility ${visibility.visibilityKm} km`
                    : visibilityText
                }
              >
                {visibility.level === "clear" ? (
                  <Binoculars className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                ) : visibility.level === "misty" ? (
                  <CloudFog className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{visibilityText}</span>
              </span>
            )}

            {advisoryHasMounted && onOpenAdvisories && (
              <button
                type="button"
                onClick={onOpenAdvisories}
                className={`inline-flex items-center gap-1 min-h-[26px] px-2 sm:px-2.5 py-0.5 rounded-lg font-semibold border whitespace-nowrap transition-opacity hover:opacity-90 cursor-pointer sm:ml-auto ${
                  advisoryStatus === "alerts" && advisoryCount > 0
                    ? hasClosedAdvisory
                      ? "bg-danger-soft/80 text-danger border-danger-border/80"
                      : "bg-warning-soft/80 text-warning border-warning-border/80"
                    : advisoryStatus === "unavailable"
                      ? "bg-soft-beige/80 text-text-secondary border-border"
                      : "bg-success-soft/80 text-success border-success-border/80"
                }`}
              >
                {advisoryStatus === "alerts" && advisoryCount > 0 ? (
                  <>
                    <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tAdv("pillAlerts", { count: advisoryCount })}</span>
                  </>
                ) : advisoryStatus === "unavailable" ? (
                  <>
                    <WifiOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tAdv("pillOffline")}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tAdv("pillClear")}</span>
                  </>
                )}
                <i className="ph-bold ph-caret-right text-[10px] opacity-75" aria-hidden="true"></i>
              </button>
            )}
          </div>
        )}

        {hasElevationProfile && elevationPoints && (
          <AnimatePresence initial={false}>
            {showElevation && (
              <m.div
                key="elevation-profile-drawer"
                initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <ElevationProfile points={elevationPoints} isOpen={showElevation} />
              </m.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Slim Single-Row Sticky Action & Day Bar (~48px height keeps middle viewport open) */}
      <div className="sticky top-[62px] md:top-[68px] z-30 mb-3.5 mx-auto max-w-xl lg:max-w-7xl shadow-[0_6px_22px_-8px_rgba(0,0,0,0.12)] rounded-full lg:rounded-2xl">
        <div className="bg-warm-white/95 backdrop-blur-md border border-border rounded-full lg:rounded-2xl p-1 sm:p-1.5 lg:px-3 lg:py-2 flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          {/* Mobile: Compact Day Selector Dropdown Pill */}
          {onSelectDay ? (
            <>
              <div className="relative shrink-0 lg:hidden">
                <select
                  aria-label={t("switchDayLabel")}
                  value={String(dayNum)}
                  onChange={(e) => onSelectDay(e.target.value)}
                  className="appearance-none bg-inverted text-inverted-fg rounded-full pl-2.5 pr-6 sm:pl-3 sm:pr-7 min-h-[34px] text-[11px] sm:text-[11.5px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                >
                  {DAY_IDS.map((id) => (
                    <option key={id} value={id} className="bg-warm-white text-dark">
                      {daySummaries[id]?.day || `Day ${id}`}
                    </option>
                  ))}
                </select>
                <i
                  className="ph-bold ph-caret-down text-[10px] text-inverted-fg pointer-events-none absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                ></i>
              </div>

              {/* Desktop: Full Inline Day Pill Switcher */}
              <nav
                aria-label={t("switchDayLabel")}
                className="hidden lg:flex items-center gap-1.5 flex-1 min-w-0"
              >
                {DAY_IDS.map((id) => {
                  const isCurrent = String(dayNum) === id;
                  const label = daySummaries[id]?.day || `Day ${id}`;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectDay(id)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`px-3.5 min-h-[32px] rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 ${
                        isCurrent
                          ? "bg-inverted text-inverted-fg shadow-2xs"
                          : "bg-control text-text-secondary hover:text-dark hover:bg-control-hover border border-control-border shadow-[0_1px_2px_rgba(30,29,26,0.05)]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </nav>
            </>
          ) : (
            <span />
          )}

          {/* Actions: Docked Filters Pill (on scroll) + Outlined Full Route + Coral Map View */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
            {showDockedFilters && onOpenFilters && (
              <button
                type="button"
                onClick={onOpenFilters}
                aria-label={t("filtersButton")}
                title={t("tripOptionsTitle")}
                className="shrink-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
              >
                <m.span
                  layoutId="itinerary-filters-pill"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 280, damping: 26, mass: 0.7 }
                  }
                  className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 min-h-[34px] rounded-full bg-control hover:bg-control-hover hover:border-dark/40 border border-control-border text-[11px] sm:text-[11.5px] font-semibold text-dark shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-colors"
                >
                  <FilterSlidersIcon />
                  <span className="hidden sm:inline">{t("filtersButton")}</span>
                  {isFilterCustomized && (
                    <span className="w-1.5 h-1.5 rounded-full bg-airbnb-coral shrink-0" aria-hidden="true" />
                  )}
                </m.span>
              </button>
            )}

            <a
              href={completeRouteUrl}
              target="_blank"
              rel="noreferrer"
              title={t("openCompleteRoute")}
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 min-h-[34px] rounded-full bg-control hover:bg-control-hover hover:border-dark/40 border border-control-border text-dark lg:bg-accent-solid lg:hover:bg-accent-solid-hover lg:text-white lg:border-transparent text-[11px] sm:text-[11.5px] font-semibold shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] lg:shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
            >
              <span className="inline-flex items-center justify-center lg:w-4 lg:h-4 lg:rounded-full lg:bg-white shrink-0">
                <GoogleMapsIcon className="h-3 sm:h-3.5 lg:h-2.5 w-auto" />
              </span>
              <span className="whitespace-nowrap">{t("fullRoute")}</span>
            </a>

            <button
              type="button"
              onClick={onOpenMapModal}
              className="lg:hidden inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 min-h-[34px] rounded-full bg-accent-solid hover:bg-accent-solid-hover text-white text-[11px] sm:text-[11.5px] font-semibold shadow-xs shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
            >
              <i className="ph-bold ph-map-trifold text-[12px] sm:text-[13px] shrink-0" aria-hidden="true"></i>
              <span className="whitespace-nowrap">{t("mapView")}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function RestaurantCard({
  stop,
  isActive,
  onLocate,
  cardRef,
}: {
  stop: RestaurantStop;
  isActive: boolean;
  onLocate: () => void;
  cardRef: (el: HTMLDivElement | null) => void;
}) {
  const t = useTranslations("ItineraryTimeline");
  return (
    <article
      ref={cardRef}
      className={`bg-warm-white rounded-2xl overflow-hidden transition-[box-shadow,border-color] duration-200 border mb-3.5 flex scroll-mt-40 ${
        isActive
          ? "border-success ring-2 ring-success/25 shadow-[0_6px_20px_-6px_rgba(21,115,71,0.22)]"
          : "border-border shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-border-strong hover:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.09)]"
      }`}
    >
      <div className="w-[100px] h-[100px] sm:w-[112px] sm:h-[112px] shrink-0 p-2.5 self-start">
        <div className="relative w-full h-full overflow-hidden rounded-xl bg-soft-beige/60">
          <Image
            src={stop.img}
            alt={stop.title}
            fill
            sizes="112px"
            loading="lazy"
            className="object-cover"
          />
        </div>
      </div>
      <div className="py-3 pr-3.5 pl-1 flex-1 flex flex-col justify-between gap-2 min-w-0">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-serif text-[15.5px] sm:text-[16px] font-bold text-dark leading-snug line-clamp-2">
              {stop.title}
            </h4>
            <span className="bg-success-soft text-success border border-success-border px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider shrink-0 mt-0.5">
              {stop.category}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stop.tags.map((tag: string, i: number) => (
              <span
                key={i}
                className="text-[10.5px] font-medium text-text-secondary bg-soft-beige/75 border border-border px-2 py-0.5 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="text-[12px] text-text-secondary leading-snug line-clamp-2">
            {stop.desc}
          </p>
        </div>
        <footer className="flex justify-end items-center gap-2 pt-2 border-t border-border">
          {typeof stop.lat === "number" && typeof stop.lng === "number" && (
            <button
              type="button"
              onClick={onLocate}
              aria-label={t("locateOnMap")}
              title={t("locateOnMap")}
              className={`relative inline-flex items-center justify-center w-8 h-8 sm:w-auto sm:px-3 sm:min-h-[34px] after:absolute after:-inset-1.5 after:content-[''] sm:after:hidden rounded-full text-[11.5px] sm:text-[12px] font-semibold gap-1.5 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-success focus-visible:outline-offset-2 ${
                isActive
                  ? "border-success bg-success-soft text-success"
                  : "border-control-border bg-control text-dark hover:bg-control-hover hover:border-dark/40 shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
              }`}
            >
              <i className="ph-bold ph-crosshair text-[13px]" aria-hidden="true"></i>
              <span className="hidden sm:inline">{t("locateOnMap")}</span>
            </button>
          )}
          <a
            href={stop.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="relative inline-flex items-center justify-center px-3 sm:px-3.5 min-h-[32px] sm:min-h-[34px] after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] sm:after:hidden bg-control text-dark hover:bg-control-hover hover:border-dark/40 rounded-full text-[11.5px] sm:text-[12px] font-semibold gap-1.5 shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-colors border border-control-border focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
          >
            <GoogleMapsIcon className="h-3 sm:h-3.5 w-auto shrink-0" />
            <span>{t("maps")}</span>
          </a>
        </footer>
      </div>
    </article>
  );
}

export default function ItineraryTimeline({
  day,
  onSelectDay,
}: {
  day: string;
  onSelectDay?: (day: string) => void;
}) {
  const activeTab = parseInt(day, 10) || 1;
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [activeMapIndex, setActiveMapIndex] = useState<number | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [expandSignals, setExpandSignals] = useState<Record<number, number>>({});
  const [startTimesByDay, setStartTimesByDay] = useState<Record<number, number>>(
    DEFAULT_DEPARTURE_MINUTES
  );
  const [extraBufferMinutes, setExtraBufferMinutes] = useState(0);
  const [skippedByDay, setSkippedByDay] = useState<Record<number, number[]>>({});
  const [hasHydratedCustom, setHasHydratedCustom] = useState(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [isFilterDocked, setIsFilterDocked] = useState(false);
  const [filterTriggerNode, setFilterTriggerNode] = useState<HTMLDivElement | null>(null);
  const [isAdvisorySheetOpen, setIsAdvisorySheetOpen] = useState(false);

  const {
    status: advisoryStatus,
    advisories,
    fetchedAt: advisoryFetchedAt,
    isStale: advisoryIsStale,
    isLoading: advisoryIsLoading,
    hasMounted: advisoryHasMounted,
    refresh: refreshAdvisories,
  } = useTravelAdvisories();

  const dayAdvisories = useMemo(
    () => advisories.filter((item) => item.affectedDays.includes(activeTab)),
    [advisories, activeTab]
  );
  const hasClosedDayAdvisory = useMemo(
    () => dayAdvisories.some((item) => item.severity === "closed"),
    [dayAdvisories]
  );

  const timelineRef = useRef<HTMLDivElement>(null);
  const mapDialogRef = useRef<HTMLDialogElement>(null);
  const timeDialogRef = useRef<HTMLDialogElement>(null);
  const timeDialogPressedOutsideRef = useRef(false);
  const stopCardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const prevActiveTabRef = useRef<number>(activeTab);

  const data = useTranslations("Data");
  const t = useTranslations("ItineraryTimeline");
  const shouldReduceMotion = useReducedMotion();

  const daySummaries = data.raw("daySummaries") as Record<string, DaySummaryEntry>;
  const activeSummary = daySummaries[String(activeTab)] || daySummaries["1"];

  const currentStops = useMemo(() => {
    if (activeTab === 1) return (data.raw("roadTripStops") as TimelineStop[]) || [];
    if (activeTab === 2) return (data.raw("day2Stops") as TimelineStop[]) || [];
    if (activeTab === 3) return (data.raw("day3Stops") as TimelineStop[]) || [];
    if (activeTab === 4) return (data.raw("day4Stops") as TimelineStop[]) || [];
    if (activeTab === 5) return (data.raw("day5Stops") as TimelineStop[]) || [];
    return [];
  }, [activeTab, data]);

  const elevationPoints = useMemo(
    () =>
      currentStops
        .filter(
          (s): s is TimelineStop & { lat: number; lng: number } =>
            typeof s.lat === "number" &&
            Number.isFinite(s.lat) &&
            typeof s.lng === "number" &&
            Number.isFinite(s.lng)
        )
        .map((s) => ({ label: s.title || "Stop", lat: s.lat, lng: s.lng })),
    [currentStops]
  );

  const restaurants = useMemo(() => {
    if (activeTab === 1) return (data.raw("day1Restaurants") as RestaurantStop[]) || [];
    if (activeTab === 2) return (data.raw("day2Restaurants") as RestaurantStop[]) || [];
    return [];
  }, [activeTab, data]);

  const hasRestaurants = restaurants.length > 0;
  const effectiveFilter: CategoryFilter = hasRestaurants ? categoryFilter : "all";

  // Reset per-day selection & filter cleanly when active day changes
  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      setTimeout(() => {
        setCategoryFilter("all");
        setActiveMapIndex(null);
        setIsFilterDocked(false);
      }, 0);
      if (!isMapModalOpen && timelineRef.current) {
        const rect = timelineRef.current.getBoundingClientRect();
        if (rect.top < 80) {
          const offset = window.scrollY + rect.top - 96;
          window.scrollTo({ top: offset, behavior: "smooth" });
        }
      }
    }
  }, [activeTab, isMapModalOpen]);

  const openMapModal = () => {
    setIsMapModalOpen(true);
    const dialog = mapDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeMapModal = () => {
    const dialog = mapDialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setFocusTrigger(0);
    setIsMapModalOpen(false);
  };

  const openTimePicker = () => {
    setIsTimePickerOpen(true);
    const dialog = timeDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeTimePicker = () => {
    const dialog = timeDialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setIsTimePickerOpen(false);
  };

  const setDayStartTime = (minutes: number) => {
    const clamped = ((minutes % 1440) + 1440) % 1440;
    setStartTimesByDay((prev) => ({ ...prev, [activeTab]: clamped }));
  };

  // Hydrate per-day stop customizations (skipped, start time, buffer) from localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const raw = safeLocalStorageGet(STORAGE_KEYS.itineraryCustomization);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as {
            skippedByDay?: Record<string, number[]>;
            startTimesByDay?: Record<string, number>;
            extraBufferMinutes?: number;
          };
          if (parsed.skippedByDay) {
            const nextSkipped: Record<number, number[]> = {};
            for (const [k, v] of Object.entries(parsed.skippedByDay)) {
              if (Array.isArray(v)) nextSkipped[Number(k)] = v;
            }
            setSkippedByDay(nextSkipped);
          }
          if (parsed.startTimesByDay) {
            setStartTimesByDay((prev) => {
              const merged = { ...prev };
              for (const [k, v] of Object.entries(parsed.startTimesByDay!)) {
                if (typeof v === "number" && Number.isFinite(v)) merged[Number(k)] = v;
              }
              return merged;
            });
          }
          if (typeof parsed.extraBufferMinutes === "number" && Number.isFinite(parsed.extraBufferMinutes)) {
            setExtraBufferMinutes(parsed.extraBufferMinutes);
          }
        } catch {
          // ignore malformed JSON
        }
      }
      setHasHydratedCustom(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist customizations to localStorage after hydration
  useEffect(() => {
    if (!hasHydratedCustom) return;
    safeLocalStorageSet(
      STORAGE_KEYS.itineraryCustomization,
      JSON.stringify({
        skippedByDay,
        startTimesByDay,
        extraBufferMinutes,
      })
    );
  }, [hasHydratedCustom, skippedByDay, startTimesByDay, extraBufferMinutes]);

  const skippedSet = useMemo(
    () => new Set<number>(skippedByDay[activeTab] || []),
    [skippedByDay, activeTab]
  );

  const isStopSkippable = useCallback(
    (idx: number) => {
      if (activeTab === 5) return false;
      if (activeTab === 1 && (idx === 0 || idx === currentStops.length - 1)) return false;
      return true;
    },
    [activeTab, currentStops.length]
  );

  const skippableTotalCount = useMemo(
    () => currentStops.filter((_, idx) => isStopSkippable(idx)).length,
    [currentStops.length, activeTab]
  );
  const activeSkippableCount = useMemo(
    () => currentStops.filter((_, idx) => isStopSkippable(idx) && !skippedSet.has(idx)).length,
    [currentStops.length, activeTab, skippedSet]
  );

  const handleToggleSkip = (idx: number) => {
    if (!isStopSkippable(idx)) return;
    setSkippedByDay((prev) => {
      const current = new Set(prev[activeTab] || []);
      if (current.has(idx)) {
        current.delete(idx);
      } else {
        // Keep at least 1 active stop on Days 2-4
        if (activeTab !== 1 && activeSkippableCount <= 1) return prev;
        current.add(idx);
      }
      return { ...prev, [activeTab]: Array.from(current) };
    });
    setActiveMapIndex((prev) => (prev === idx ? null : prev));
  };

  const handleResetDay = () => {
    setSkippedByDay((prev) => {
      const next = { ...prev };
      delete next[activeTab];
      return next;
    });
    setStartTimesByDay((prev) => ({
      ...prev,
      [activeTab]: DEFAULT_DEPARTURE_MINUTES[activeTab] ?? 7 * 60,
    }));
    setExtraBufferMinutes(0);
    setCategoryFilter("all");
    setActiveMapIndex(null);
  };

  const startMinutes = startTimesByDay[activeTab] ?? DEFAULT_DEPARTURE_MINUTES[activeTab] ?? 7 * 60;
  const daySchedule = useMemo(
    () =>
      calculateDaySchedule(
        activeTab,
        startMinutes,
        currentStops.length,
        extraBufferMinutes,
        0,
        skippedSet,
        currentStops
      ),
    [activeTab, startMinutes, currentStops, extraBufferMinutes, skippedSet]
  );

  const showFilterBar = !daySchedule.isStandaloneMode || hasRestaurants;
  const defaultStartMinutes = DEFAULT_DEPARTURE_MINUTES[activeTab] ?? 7 * 60;
  const isDayCustomized =
    skippedSet.size > 0 ||
    (!daySchedule.isStandaloneMode &&
      (startMinutes !== defaultStartMinutes || extraBufferMinutes > 0)) ||
    (hasRestaurants && effectiveFilter !== "all");
  const isFilterCustomized =
    (!daySchedule.isStandaloneMode &&
      (startMinutes !== defaultStartMinutes || extraBufferMinutes > 0)) ||
    (hasRestaurants && effectiveFilter !== "all");
  const dockedFilters = showFilterBar && isFilterDocked;

  // Dock Filters pill into the sticky Day card once scrolled past the inline bar (tracks newly mounted day nodes after AnimatePresence)
  useEffect(() => {
    if (!filterTriggerNode || !showFilterBar) return;

    const updateDockState = () => {
      const rect = filterTriggerNode.getBoundingClientRect();
      setIsFilterDocked(rect.bottom <= 118);
    };

    const rafId = window.requestAnimationFrame(updateDockState);
    window.addEventListener("scroll", updateDockState, { passive: true });
    window.addEventListener("resize", updateDockState, { passive: true });

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(updateDockState, {
        rootMargin: "-118px 0px 0px 0px",
        threshold: 0,
      });
      observer.observe(filterTriggerNode);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateDockState);
      window.removeEventListener("resize", updateDockState);
      observer?.disconnect();
    };
  }, [filterTriggerNode, showFilterBar]);

  const activeMapIndexByStopIndex = useMemo(() => {
    const mapping = new Map<number, number>();
    let mapIdx = 0;
    currentStops.forEach((_, idx) => {
      if (!skippedSet.has(idx)) {
        mapping.set(idx, mapIdx++);
      }
    });
    return mapping;
  }, [currentStops, skippedSet]);

  // Build unified stop list passed to MapView so marker & carousel indices stay aligned with List View indices
  const mapStops: MapStop[] = useMemo(() => {
    const disableSkip =
      activeTab !== 1 && skippableTotalCount > 0 && activeSkippableCount <= 1;

    const sightseeingEntries: MapStop[] =
      effectiveFilter === "food"
        ? []
        : currentStops.map((stop, idx) => {
            const isSkipped = skippedSet.has(idx);
            const sched =
              !isSkipped && !daySchedule.isStandaloneMode ? daySchedule.stops[idx] : undefined;
            const etaWindow = sched
              ? sched.driveMinutes === 0 && sched.visitMinutes === 0
                ? `${t("departLabel")} ${formatClockTime(sched.departureMin)}`
                : sched.visitMinutes === 0 && sched.bufferMinutes === 0
                  ? `${t("arriveLabel")} ${formatClockTime(sched.arrivalMin)}`
                  : `${formatClockTime(sched.arrivalMin)} – ${formatClockTime(sched.departureMin)}`
              : undefined;

            return {
              title: stop.title,
              category: stop.category,
              img: stop.img,
              drivingTime: stop.drivingTime,
              duration: stop.duration,
              mapsUrl: stop.mapsUrl,
              lat: stop.lat,
              lng: stop.lng,
              isFood: false,
              stepNumber: isSkipped
                ? undefined
                : (activeMapIndexByStopIndex.get(idx) ?? idx) + 1,
              etaWindow,
              stopIndex: idx,
              isSkipped,
              canSkip: isStopSkippable(idx),
              disableSkip,
            };
          });

    const foodEntries: MapStop[] =
      effectiveFilter === "sightseeing"
        ? []
        : restaurants.map((rest) => ({
            title: rest.title,
            category: rest.category,
            img: rest.img,
            mapsUrl: rest.mapsUrl,
            lat: rest.lat,
            lng: rest.lng,
            isFood: true,
          }));

    return [...sightseeingEntries, ...foodEntries];
  }, [
    currentStops,
    restaurants,
    effectiveFilter,
    daySchedule,
    skippedSet,
    activeTab,
    skippableTotalCount,
    activeSkippableCount,
    activeMapIndexByStopIndex,
    isStopSkippable,
    t,
  ]);

  const activeRouteWaypoints = useMemo<[number, number][]>(() => {
    if (activeTab === 5) return [];
    const pts = currentStops
      .map((stop, idx) => ({ stop, idx }))
      .filter(
        ({ stop, idx }) =>
          !skippedSet.has(idx) &&
          typeof stop.lat === "number" &&
          Number.isFinite(stop.lat) &&
          typeof stop.lng === "number" &&
          Number.isFinite(stop.lng)
      )
      .map(({ stop }) => [stop.lat as number, stop.lng as number] as [number, number]);

    if (activeTab !== 1 && pts.length > 0) {
      return [MAP_CONFIG.stayCoords, ...pts];
    }
    return pts;
  }, [activeTab, currentStops, skippedSet]);

  const activeRouteKey = useMemo(
    () => toWaypointKey(activeRouteWaypoints),
    [activeRouteWaypoints]
  );

  const [osrmState, setOsrmState] = useState<{
    key: string;
    result: OsrmRouteResult;
  } | null>(null);

  useEffect(() => {
    if (activeRouteWaypoints.length < 2) return;

    const controller = new AbortController();
    fetchOsrmRoute(activeRouteWaypoints, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setOsrmState({ key: activeRouteKey, result: res });
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [activeRouteWaypoints, activeRouteKey]);

  const activeOsrmRoute = osrmState?.key === activeRouteKey ? osrmState.result : null;

  const completeRouteUrl = useMemo(
    () => buildCompleteRouteUrl(currentStops, activeTab, activeMapIndex, skippedSet),
    [currentStops, activeTab, activeMapIndex, skippedSet]
  );

  const handleSetNowStartTime = () => {
    const now = new Date();
    const rounded = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
    setStartTimesByDay((prev) => ({
      ...prev,
      [activeTab]: Math.min(rounded, 23 * 60 + 55),
    }));
  };

  const handleLocateStop = (mapIndex: number) => {
    setActiveMapIndex(mapIndex);
    setFocusTrigger((prev) => prev + 1);
    // On mobile (< lg), open the full-screen map modal focused on this stop
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      openMapModal();
    }
  };

  const handleSelectStopFromMap = (mapIndex: number) => {
    setActiveMapIndex(mapIndex);
    // On desktop inline map, scroll the matching card into view alongside the sticky map
    if (!isMapModalOpen && typeof window !== "undefined" && window.innerWidth >= 1024) {
      stopCardRefs.current[mapIndex]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleOpenDetailsFromMap = (mapIndex: number) => {
    setActiveMapIndex(mapIndex);
    setExpandSignals((prev) => ({ ...prev, [mapIndex]: (prev[mapIndex] || 0) + 1 }));
    closeMapModal();
    setTimeout(() => {
      stopCardRefs.current[mapIndex]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const sightseeingCountInMap = effectiveFilter === "food" ? 0 : currentStops.length;
  const showSightseeingList = effectiveFilter !== "food";
  const showFoodList = hasRestaurants && effectiveFilter !== "sightseeing";

  const filterOptions: { id: CategoryFilter; label: string; icon: string }[] = [
    { id: "all", label: t("filterAll"), icon: "ph-squares-four" },
    { id: "sightseeing", label: t("filterSightseeing"), icon: "ph-compass" },
    { id: "food", label: t("filterFood"), icon: "ph-fork-knife" },
  ];

  const mapLabels = {
    stops: t("legendStops"),
    food: t("legendFood"),
    stay: t("legendStay"),
    resetView: t("resetMapView"),
    details: t("viewDetails").replace(/^[▼▲]\s*/, ""),
    openInMaps: t("maps"),
    expandMap: t("expandMap"),
    layerStreet: t("mapLayerStreet"),
    layerTerrain: t("mapLayerTerrain"),
    layerSatellite: t("mapLayerSatellite"),
    myLocation: t("myLocation"),
    locationUnavailable: t("locationUnavailable"),
    focusStay: t("focusStay"),
    fullRoute: t("fullRoute"),
    skip: t("skipStop"),
    include: t("includeStop"),
    skipped: t("skippedBadge"),
    skipStopHint: t("skipStopHint"),
    keepOneStopHint: t("keepOneStopHint"),
    includeStopHint: t("includeStopHint"),
  };

  return (
    <div className="relative pb-8 px-4 max-w-xl lg:max-w-7xl mx-auto overflow-x-clip" ref={timelineRef}>
      <LayoutGroup>
        <DaySummaryCard
          dayNum={activeTab}
          elevationPoints={elevationPoints}
          activeStopsCount={currentStops.length - skippedSet.size}
          totalStopsCount={currentStops.length}
          customStartTimeLabel={
            !daySchedule.isStandaloneMode && startMinutes !== defaultStartMinutes
              ? formatClockTime(startMinutes)
              : undefined
          }
          routeSummary={
            activeOsrmRoute
              ? {
                  distanceMeters: activeOsrmRoute.totalDistanceMeters,
                  durationSeconds: Math.max(
                    daySchedule.totalDriveMinutes * 60,
                    Math.round(activeOsrmRoute.totalDurationSeconds * 1.35)
                  ),
                }
              : null
          }
          onSelectDay={onSelectDay}
          onOpenMapModal={() => {
            setFocusTrigger(0);
            setActiveMapIndex(null);
            openMapModal();
          }}
          completeRouteUrl={completeRouteUrl}
          showDockedFilters={dockedFilters}
          isFilterCustomized={isFilterCustomized}
          onOpenFilters={openTimePicker}
          advisoryStatus={
            advisoryStatus === "unavailable"
              ? "unavailable"
              : dayAdvisories.length > 0
                ? "alerts"
                : "clear"
          }
          advisoryCount={dayAdvisories.length}
          hasClosedAdvisory={hasClosedDayAdvisory}
          advisoryHasMounted={advisoryHasMounted}
          onOpenAdvisories={() => setIsAdvisorySheetOpen(true)}
        />

      {/* Timeline Container with Day Switching Animation */}
      <AnimatePresence mode="wait">
        <m.div
          key={activeTab}
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
          className="relative flex flex-col gap-2"
        >
          {(activeTab === 2 || activeTab === 5) && (
            <section
              key={`warning-${activeTab}`}
              aria-label={t("advanceBookingRequired")}
              className="bg-warm-white border border-warning-border rounded-2xl p-3.5 sm:p-4 mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 shadow-[0_2px_10px_-4px_rgba(180,83,9,0.12)]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="bg-warning-soft border border-warning-border text-warning w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <i className="ph-fill ph-warning-circle text-[18px]" aria-hidden="true"></i>
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13.5px] font-bold text-warning leading-snug mb-0.5">
                    {t("advanceBookingRequired")}
                  </h4>
                  <p className="text-[12px] text-text-secondary leading-relaxed">
                    {activeTab === 2 ? t("advanceBookingMsg2") : t("advanceBookingMsg5")}
                  </p>
                </div>
              </div>
              <a
                href={
                  activeTab === 2
                    ? EXTERNAL_LINKS.tourismBookingDay2
                    : EXTERNAL_LINKS.forestBookingDay5
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 bg-warning-solid hover:bg-warning-solid-hover active:scale-[0.98] text-white! text-[12px] font-semibold px-4.5 min-h-[38px] rounded-full transition-all shadow-xs hover:shadow-sm shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning"
              >
                <span>{t("bookEntrySlots")}</span>
                <i className="ph-bold ph-arrow-up-right text-[13px] shrink-0" aria-hidden="true"></i>
              </a>
            </section>
          )}

          {/* Unified Compact Summary, Reset & Filter Bar */}
          {(showFilterBar || isDayCustomized) && (
            <div
              ref={setFilterTriggerNode}
              className="mb-3 min-h-[52px] bg-warm-white border border-border hover:border-border-strong rounded-2xl px-3 sm:px-3.5 py-2 flex items-center justify-between gap-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors"
            >
              <button
                type="button"
                onClick={openTimePicker}
                aria-haspopup="dialog"
                aria-expanded={isTimePickerOpen}
                className="flex-1 min-w-0 flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 rounded-xl"
              >
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  {!daySchedule.isStandaloneMode && (
                    <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
                      {/* Start Time */}
                      <div className="flex flex-col leading-tight">
                        <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                          <i className="ph-fill ph-car text-[10px] text-forest-text" aria-hidden="true"></i>
                          <span>{t("startLabel")}</span>
                        </span>
                        <span className="text-[12px] sm:text-[12.5px] font-bold text-dark tabular-nums mt-0.5">
                          {formatClockTime(startMinutes)}
                        </span>
                      </div>

                      <i className="ph-bold ph-arrow-right text-[10px] text-text-muted shrink-0" aria-hidden="true"></i>

                      {/* Estimated Finish */}
                      <div className="flex flex-col leading-tight">
                        <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                          <i className="ph-fill ph-clock-countdown text-[10px] text-forest-text" aria-hidden="true"></i>
                          <span>{t("estFinishLabel")}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] sm:text-[12.5px] font-bold text-forest-text tabular-nums mt-0.5">
                          <span>{formatClockTime(daySchedule.dayFinishMin)}</span>
                          {daySchedule.dayFinishMin >= 18 * 60 + 30 && (
                            <i
                              className="ph-fill ph-moon-stars text-[11px] text-warning shrink-0"
                              title={t("sunsetWarning")}
                              aria-hidden="true"
                            ></i>
                          )}
                        </span>
                      </div>
                    </div>
                  )}

                  {!daySchedule.isStandaloneMode && extraBufferMinutes > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-soft-beige border border-border text-[10px] font-semibold text-text-secondary tabular-nums whitespace-nowrap">
                      +{extraBufferMinutes}m
                    </span>
                  )}

                  {skippedSet.size > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-soft-beige border border-border text-[10px] font-semibold text-text-secondary tabular-nums whitespace-nowrap">
                      {currentStops.length - skippedSet.size}/{currentStops.length}
                      <span className="hidden sm:inline"> stops</span>
                    </span>
                  )}

                  {hasRestaurants && effectiveFilter !== "all" && (
                    <span className="px-2 py-0.5 rounded-full bg-inverted text-inverted-fg text-[10px] font-semibold whitespace-nowrap">
                      {effectiveFilter === "sightseeing" ? t("filterSightseeing") : t("filterFood")}
                    </span>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {isDayCustomized && (
                  <button
                    type="button"
                    onClick={handleResetDay}
                    aria-label="Reset day itinerary customizations"
                    title="Reset day to default"
                    className="inline-flex items-center justify-center gap-1 min-h-[30px] px-2 sm:px-2.5 rounded-full bg-soft-beige border border-border hover:border-airbnb-coral/60 hover:text-airbnb-coral text-text-secondary text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}

                {!dockedFilters && showFilterBar && (
                  <m.button
                    type="button"
                    onClick={openTimePicker}
                    aria-haspopup="dialog"
                    aria-expanded={isTimePickerOpen}
                    layoutId="itinerary-filters-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 280, damping: 26, mass: 0.7 }
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[30px] rounded-full bg-control border border-control-border shadow-[0_1px_2px_rgba(30,29,26,0.07)] text-[11px] sm:text-[11.5px] font-semibold text-dark shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                  >
                    <FilterSlidersIcon />
                    <span>{t("filtersButton")}</span>
                    {isFilterCustomized && (
                      <span className="w-1.5 h-1.5 rounded-full bg-airbnb-coral shrink-0" aria-hidden="true" />
                    )}
                  </m.button>
                )}
              </div>
            </div>
          )}

          {/* Desktop & Mobile Layout wrapper */}
          <div className="lg:grid lg:grid-cols-[1fr_460px] xl:grid-cols-[1fr_560px] lg:gap-8 lg:items-start">
            {/* List View */}
            <div className="flex flex-col w-full">
              {showSightseeingList &&
                currentStops.map((stop, idx) => {
                  const mappedIdx = activeMapIndexByStopIndex.get(idx);
                  const canSkip = isStopSkippable(idx);
                  const disableSkip =
                    activeTab !== 1 && skippableTotalCount > 0 && activeSkippableCount <= 1;

                  const legIndex =
                    mappedIdx !== undefined
                      ? activeTab === 1
                        ? mappedIdx - 1
                        : mappedIdx
                      : -1;
                  const liveLeg =
                    activeOsrmRoute && legIndex >= 0 ? activeOsrmRoute.legs[legIndex] : undefined;
                  const stopAdvisory = dayAdvisories.find((adv) =>
                    doesAdvisoryMatchStop(adv, stop.title || "", activeTab)
                  );

                  return (
                    <CompactStopCard
                      key={stop.title || idx}
                      stop={stop}
                      index={idx}
                      stepNumber={mappedIdx !== undefined ? mappedIdx + 1 : idx + 1}
                      isActive={!skippedSet.has(idx) && activeMapIndex === idx}
                      isSkipped={skippedSet.has(idx)}
                      canSkip={canSkip}
                      disableSkip={disableSkip}
                      expandSignal={expandSignals[idx] || 0}
                      schedule={daySchedule.isStandaloneMode ? undefined : daySchedule.stops[idx]}
                      liveLeg={liveLeg}
                      stopAdvisory={stopAdvisory}
                      onLocate={() => {
                        if (!skippedSet.has(idx)) handleLocateStop(idx);
                      }}
                      onToggleSkip={() => handleToggleSkip(idx)}
                      cardRef={(el) => {
                        stopCardRefs.current[idx] = el;
                      }}
                    />
                  );
                })}

              {showFoodList && (
                <div
                  key={`restaurants-${activeTab}`}
                  className={showSightseeingList ? "mt-3 pt-5 border-t border-border" : ""}
                >
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-dark mb-3.5 text-center flex items-center justify-center gap-2">
                    <i className="ph-fill ph-fork-knife text-airbnb-coral" aria-hidden="true"></i>
                    <span>{t("recommendedRestaurants")}</span>
                  </h3>
                  {restaurants.map((rest, idx) => {
                    const mapIdx = sightseeingCountInMap + idx;
                    return (
                      <RestaurantCard
                        key={rest.title || idx}
                        stop={rest}
                        isActive={activeMapIndex === mapIdx}
                        onLocate={() => handleLocateStop(mapIdx)}
                        cardRef={(el) => {
                          stopCardRefs.current[mapIdx] = el;
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop Sticky Inline Map View (Hidden on mobile; mobile opens Full-Screen Modal) */}
            <div className="hidden lg:block w-full lg:sticky lg:top-[132px] lg:h-[calc(100vh-152px)] rounded-[24px] overflow-hidden shadow-sm border border-border/50">
              <MapView
                stops={mapStops}
                mode="inline"
                isTrekDay={activeTab === 5}
                startFromStay={activeTab !== 1}
                fullRouteUrl={completeRouteUrl}
                activeStopIndex={activeMapIndex}
                focusTrigger={focusTrigger}
                onSelectStop={handleSelectStopFromMap}
                onOpenDetails={handleOpenDetailsFromMap}
                onToggleSkip={handleToggleSkip}
                onResetView={() => setActiveMapIndex(null)}
                onExpandFullScreen={() => {
                  setFocusTrigger(0);
                  setActiveMapIndex(null);
                  openMapModal();
                }}
                labels={mapLabels}
              />
            </div>
          </div>

          <ItineraryShareBanner
            dayNum={activeTab}
            dayLabel={daySummaries[String(activeTab)]?.day || `Day ${activeTab}`}
            title={daySummaries[String(activeTab)]?.title || ""}
            metaSummary={(() => {
              const summary = daySummaries[String(activeTab)];
              const activeCount = currentStops.length - skippedSet.size;
              const rawStops = (summary?.stopsLabel || summary?.text.split("•")[0]?.trim() || "").replace(/^📍\s*/, "");
              const stopsPart =
                activeCount !== currentStops.length && rawStops
                  ? rawStops.replace(/\d+/, String(activeCount))
                  : rawStops;
              const routePart =
                activeOsrmRoute && activeOsrmRoute.totalDistanceMeters > 0 && activeOsrmRoute.totalDurationSeconds > 0
                  ? `~${formatDistanceKm(activeOsrmRoute.totalDistanceMeters)} · ${formatDurationShort(Math.max(daySchedule.totalDriveMinutes * 60, Math.round(activeOsrmRoute.totalDurationSeconds * 1.35)))}`
                  : summary?.fallbackRoute || "";
              return [stopsPart, routePart].filter(Boolean).join(" · ");
            })()}
            stopTitles={currentStops
              .filter((_, idx) => !skippedSet.has(idx))
              .map((stop) => stop.title || "")}
          />
        </m.div>
      </AnimatePresence>
      </LayoutGroup>

      {/* Unified Filters, Departure Time & Buffer Modal (<dialog>) */}
      <dialog
        ref={timeDialogRef}
        aria-labelledby="itinerary-time-picker-title"
        onClose={() => setIsTimePickerOpen(false)}
        {...({ closedby: "any" } as Record<string, string>)}
        onPointerDown={(e) => {
          const dialog = timeDialogRef.current;
          if (!dialog) return;
          const r = dialog.getBoundingClientRect();
          timeDialogPressedOutsideRef.current =
            e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        }}
        onPointerUp={(e) => {
          const dialog = timeDialogRef.current;
          if (!dialog || !timeDialogPressedOutsideRef.current) return;
          const r = dialog.getBoundingClientRect();
          const outside =
            e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (outside) closeTimePicker();
        }}
        className="mt-auto mb-0 w-full max-w-none max-h-[86dvh] overflow-hidden p-0 rounded-t-3xl sm:m-auto sm:max-w-md sm:rounded-3xl bg-warm-white border border-border shadow-2xl text-text-main"
      >
        {isTimePickerOpen && (() => {
          const currentHour24 = Math.floor(startMinutes / 60);
          const currentMinute = startMinutes % 60;
          const isPM = currentHour24 >= 12;
          const currentHour12 = currentHour24 % 12 === 0 ? 12 : currentHour24 % 12;
          const minuteOptions = Array.from(
            new Set([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, currentMinute])
          ).sort((a, b) => a - b);
          const defaultStartMinutes = DEFAULT_DEPARTURE_MINUTES[activeTab] ?? 7 * 60;
          const isCustomized =
            (!daySchedule.isStandaloneMode &&
              (startMinutes !== defaultStartMinutes || extraBufferMinutes > 0)) ||
            (hasRestaurants && effectiveFilter !== "all");

          const toHour24 = (hour12: number, pm: boolean) =>
            pm ? (hour12 === 12 ? 12 : hour12 + 12) : hour12 === 12 ? 0 : hour12;

          return (
            <div className="flex flex-col w-full max-h-[86dvh]">
              {/* Mobile Sheet Grabber */}
              <div className="w-10 h-1 rounded-full bg-border-strong mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />

              {/* Pinned Header (Never clips or scrolls off screen) */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-5 pt-2.5 sm:pt-4 pb-3 border-b border-border">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-forest-soft text-forest-text flex items-center justify-center shrink-0">
                    <FilterSlidersIcon className="w-4 h-4" />
                  </div>
                  <h1
                    id="itinerary-time-picker-title"
                    className="font-serif text-base font-bold text-dark truncate"
                  >
                    {t("tripOptionsTitle")}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={closeTimePicker}
                  aria-label={t("doneButton")}
                  className="w-8 h-8 rounded-full bg-soft-beige hover:bg-muted border border-border-strong flex items-center justify-center text-dark cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-airbnb-coral"
                >
                  <i className="ph-bold ph-x text-sm" aria-hidden="true"></i>
                </button>
              </div>

              {/* Scrollable Body (explicit max-height + flex-auto prevents iOS Safari flex-basis:0 collapse inside <dialog>) */}
              <div className="flex-auto min-h-0 max-h-[calc(86dvh-9.5rem)] overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 flex flex-col gap-4">
                {/* Section 1: Show Stops (Days 1 & 2) */}
                {hasRestaurants && (
                  <section className="pb-4 border-b border-border">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-text-muted mb-2.5">
                      {t("filterStopsLabel")}
                    </h2>
                    <div
                      className="grid grid-cols-3 gap-1 bg-soft-beige/70 p-1 rounded-full border border-border"
                      role="group"
                      aria-label={t("filterAll")}
                    >
                      {filterOptions.map((opt) => {
                        const active = effectiveFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setCategoryFilter(opt.id);
                              setActiveMapIndex(null);
                            }}
                            aria-pressed={active}
                            className={`min-h-[34px] px-2 rounded-full text-[11.5px] font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
                              active
                                ? "bg-inverted text-inverted-fg shadow-2xs"
                                : "text-text-secondary hover:text-dark"
                            }`}
                          >
                            <i className={`ph-bold ${opt.icon} text-[12px] shrink-0`} aria-hidden="true"></i>
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Section 2: Trip Schedule & ETA (Days 1-4) */}
                {!daySchedule.isStandaloneMode && (
                  <section className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                        {t("scheduleCardTitle")}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-soft-beige border border-border text-[11px] font-semibold text-dark tabular-nums">
                        <span>{t("estFinishLabel")}:</span>
                        <span className="text-forest-text font-bold">
                          {formatClockTime(daySchedule.dayFinishMin)}
                        </span>
                        {daySchedule.dayFinishMin >= 1440 && (
                          <span className="text-[10px] text-warning font-semibold">
                            {t("nextDaySuffix")}
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Unified Departure Time Card (Dropdowns + Now + 4 Quick Morning Picks) */}
                    <div className="bg-soft-beige/65 border border-border rounded-2xl p-3 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-secondary shrink-0">
                          <i className="ph-bold ph-clock text-[13px] text-text-muted" aria-hidden="true"></i>
                          <span>{t("startLabel")}</span>
                        </span>

                        <div className="flex items-center gap-1.5 ml-auto">
                          {/* Hour Dropdown */}
                          <div className="relative">
                            <select
                              aria-label="Hour"
                              value={currentHour12}
                              onChange={(e) => {
                                const h12 = parseInt(e.target.value, 10);
                                setDayStartTime(toHour24(h12, isPM) * 60 + currentMinute);
                              }}
                              className="appearance-none bg-warm-white border border-border-strong rounded-full pl-3 pr-6 min-h-[34px] text-[12px] font-bold text-dark tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                                <option key={h} value={h} className="bg-warm-white text-dark">
                                  {h}
                                </option>
                              ))}
                            </select>
                            <i
                              className="ph-bold ph-caret-down text-[9px] text-text-muted pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                              aria-hidden="true"
                            ></i>
                          </div>

                          <span className="font-bold text-text-muted text-xs" aria-hidden="true">:</span>

                          {/* Minute Dropdown */}
                          <div className="relative">
                            <select
                              aria-label="Minute"
                              value={currentMinute}
                              onChange={(e) => {
                                const min = parseInt(e.target.value, 10);
                                setDayStartTime(currentHour24 * 60 + min);
                              }}
                              className="appearance-none bg-warm-white border border-border-strong rounded-full pl-3 pr-6 min-h-[34px] text-[12px] font-bold text-dark tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                            >
                              {minuteOptions.map((m) => (
                                <option key={m} value={m} className="bg-warm-white text-dark">
                                  {m.toString().padStart(2, "0")}
                                </option>
                              ))}
                            </select>
                            <i
                              className="ph-bold ph-caret-down text-[9px] text-text-muted pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                              aria-hidden="true"
                            ></i>
                          </div>

                          {/* AM / PM Dropdown */}
                          <div className="relative">
                            <select
                              aria-label="AM or PM"
                              value={isPM ? "PM" : "AM"}
                              onChange={(e) => {
                                const nextPM = e.target.value === "PM";
                                setDayStartTime(toHour24(currentHour12, nextPM) * 60 + currentMinute);
                              }}
                              className="appearance-none bg-warm-white border border-border-strong rounded-full pl-3 pr-6 min-h-[34px] text-[12px] font-bold text-dark cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                            >
                              <option value="AM" className="bg-warm-white text-dark">
                                AM
                              </option>
                              <option value="PM" className="bg-warm-white text-dark">
                                PM
                              </option>
                            </select>
                            <i
                              className="ph-bold ph-caret-down text-[9px] text-text-muted pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                              aria-hidden="true"
                            ></i>
                          </div>

                          <button
                            type="button"
                            onClick={handleSetNowStartTime}
                            className="px-3 min-h-[34px] rounded-full bg-warm-white hover:bg-muted border border-border-strong text-[11px] font-semibold text-dark cursor-pointer transition-colors"
                          >
                            {t("useNow")}
                          </button>
                        </div>
                      </div>

                      {/* 4 Quick Morning Start Shortcuts */}
                      <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-border">
                        {START_TIME_PRESETS.map((presetMin) => {
                          const active = startMinutes === presetMin;
                          return (
                            <button
                              key={presetMin}
                              type="button"
                              onClick={() => setDayStartTime(presetMin)}
                              aria-pressed={active}
                              className={`min-h-[30px] px-1 rounded-full text-[11px] font-semibold tabular-nums transition-colors cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
                                active
                                  ? "bg-inverted text-inverted-fg border-inverted shadow-2xs"
                                  : "bg-warm-white text-dark border-border hover:bg-muted"
                              }`}
                            >
                              {formatClockTime(presetMin)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Stop Buffer Segmented Toggle */}
                    <div className="flex items-center justify-between gap-2 bg-soft-beige/65 border border-border rounded-2xl px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-text-secondary shrink-0">
                        <i className="ph-bold ph-hourglass-medium text-[13px] text-text-muted" aria-hidden="true"></i>
                        <span>{t("bufferSetting")}</span>
                      </span>

                      <div
                        className="inline-flex bg-warm-white p-0.5 rounded-full border border-border shadow-2xs"
                        role="group"
                        aria-label={t("bufferSetting")}
                      >
                        <button
                          type="button"
                          onClick={() => setExtraBufferMinutes(0)}
                          aria-pressed={extraBufferMinutes === 0}
                          className={`px-3 min-h-[30px] rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
                            extraBufferMinutes === 0
                              ? "bg-inverted text-inverted-fg shadow-2xs"
                              : "text-text-secondary hover:text-dark"
                          }`}
                        >
                          {t("standardBuffer")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExtraBufferMinutes(10)}
                          aria-pressed={extraBufferMinutes === 10}
                          className={`px-3 min-h-[30px] rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
                            extraBufferMinutes === 10
                              ? "bg-inverted text-inverted-fg shadow-2xs"
                              : "text-text-secondary hover:text-dark"
                          }`}
                        >
                          {t("relaxedBuffer")}
                        </button>
                      </div>
                    </div>

                    {/* Sunset Warning Notice (shown inside modal when finishing after 6:30 PM) */}
                    {daySchedule.dayFinishMin >= 18 * 60 + 30 && (
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-warning bg-warning-soft border border-warning-border rounded-xl px-3 py-2">
                        <i className="ph-fill ph-moon-stars text-xs shrink-0" aria-hidden="true"></i>
                        <span>{t("sunsetWarning")}</span>
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* Pinned Footer */}
              <div className="shrink-0 flex items-center gap-2 px-4 sm:px-5 py-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-border bg-warm-white">
                {isCustomized && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter("all");
                      setExtraBufferMinutes(0);
                      setStartTimesByDay((prev) => ({
                        ...prev,
                        [activeTab]: defaultStartMinutes,
                      }));
                    }}
                    className="px-4 min-h-[40px] rounded-full bg-soft-beige hover:bg-muted border border-border-strong text-xs font-semibold text-dark cursor-pointer transition-colors"
                  >
                    {t("resetStartTime")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeTimePicker}
                  autoFocus
                  className="flex-1 min-h-[40px] rounded-full bg-accent-solid hover:bg-accent-solid-hover text-white text-xs font-semibold shadow-sm cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                >
                  {t("doneButton")}
                </button>
              </div>
            </div>
          );
        })()}
      </dialog>

      {/* Native Full-Screen Interactive Map Modal (<dialog>) */}
      <dialog
        ref={mapDialogRef}
        aria-labelledby="itinerary-map-modal-title"
        onClose={() => setIsMapModalOpen(false)}
        className="fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none border-0 bg-cream text-text-main open:flex flex-col overflow-hidden"
      >
        {isMapModalOpen && (
          <>
            {/* Dedicated Modal Top Bar (Zero overlap with Leaflet zoom or popups) */}
            <header className="shrink-0 bg-warm-white border-b border-border px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1
                  id="itinerary-map-modal-title"
                  className="font-serif text-[15px] sm:text-base font-bold text-dark truncate leading-snug"
                >
                  {activeSummary.day} • {activeSummary.title}
                </h1>
                <p className="text-[11px] sm:text-xs font-medium text-text-secondary truncate">
                  {activeSummary.text}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={completeRouteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-accent-solid hover:bg-accent-solid-hover text-white text-[11.5px] font-semibold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                >
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white shrink-0">
                    <GoogleMapsIcon className="h-2.5 w-auto" />
                  </span>
                  <span>{t("fullRoute")}</span>
                </a>
                <button
                  type="button"
                  onClick={closeMapModal}
                  autoFocus
                  aria-label={t("closeMap")}
                  className="w-11 h-11 rounded-full bg-soft-beige hover:bg-muted border border-border-strong flex items-center justify-center text-dark cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                >
                  <i className="ph-bold ph-x text-base" aria-hidden="true"></i>
                </button>
              </div>
            </header>

            {/* Single-Row Day Selector (Compact Dropdown on Mobile, Pills on Desktop) + Optional Filter Strip */}
            {(onSelectDay || hasRestaurants) && (
              <div className="shrink-0 bg-warm-white/95 border-b border-border px-3.5 sm:px-5 py-2 flex items-center justify-between gap-2">
                {onSelectDay && (
                  <>
                    {/* Mobile/Tablet: Compact Day Selector Dropdown Pill */}
                    <div className="relative shrink-0 lg:hidden">
                      <select
                        aria-label={t("switchDayLabel")}
                        value={String(activeTab)}
                        onChange={(e) => onSelectDay(e.target.value)}
                        className="appearance-none bg-inverted text-inverted-fg rounded-full pl-3 pr-7 min-h-[30px] text-[11px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                      >
                        {DAY_IDS.map((id) => (
                          <option key={`modal-day-opt-${id}`} value={id} className="bg-warm-white text-dark">
                            {daySummaries[id]?.day || `Day ${id}`}
                          </option>
                        ))}
                      </select>
                      <i
                        className="ph-bold ph-caret-down text-[9.5px] text-inverted-fg pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      ></i>
                    </div>

                    {/* Desktop: Inline Day Pill Switcher */}
                    <nav
                      aria-label={t("switchDayLabel")}
                      className="hidden lg:flex items-center gap-1.5 min-w-0"
                    >
                      {DAY_IDS.map((id) => {
                        const isCurrent = String(activeTab) === id;
                        const label = daySummaries[id]?.day || `Day ${id}`;
                        return (
                          <button
                            key={`modal-day-${id}`}
                            type="button"
                            onClick={() => onSelectDay(id)}
                            aria-current={isCurrent ? "page" : undefined}
                            className={`px-3 min-h-[30px] rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 ${
                              isCurrent
                                ? "bg-inverted text-inverted-fg shadow-2xs"
                                : "bg-soft-beige/80 text-text-secondary hover:text-dark border border-border"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </nav>
                  </>
                )}

                {hasRestaurants && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 ml-auto">
                    {filterOptions.map((opt) => {
                      const active = effectiveFilter === opt.id;
                      return (
                        <button
                          key={`modal-filter-${opt.id}`}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(opt.id);
                            setActiveMapIndex(null);
                          }}
                          aria-pressed={active}
                          className={`px-3 min-h-[30px] rounded-full text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2 ${
                            active
                              ? "bg-inverted text-inverted-fg shadow-2xs"
                              : "bg-soft-beige/80 text-text-secondary hover:text-dark border border-border"
                          }`}
                        >
                          <i className={`ph-bold ${opt.icon} text-[11px] shrink-0`} aria-hidden="true"></i>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Full-Screen Map + Grounded Bottom Carousel */}
            <div className="flex-1 min-h-0 w-full">
              <MapView
                stops={mapStops}
                mode="modal"
                isTrekDay={activeTab === 5}
                startFromStay={activeTab !== 1}
                fullRouteUrl={completeRouteUrl}
                activeStopIndex={activeMapIndex}
                focusTrigger={focusTrigger}
                onSelectStop={handleSelectStopFromMap}
                onOpenDetails={handleOpenDetailsFromMap}
                onToggleSkip={handleToggleSkip}
                onResetView={() => setActiveMapIndex(null)}
                labels={mapLabels}
              />
            </div>
          </>
        )}
      </dialog>

      {isAdvisorySheetOpen && (
        <TravelAdvisorySheet
          isOpen={isAdvisorySheetOpen}
          onClose={() => setIsAdvisorySheetOpen(false)}
          status={advisoryStatus}
          advisories={advisories}
          fetchedAt={advisoryFetchedAt}
          isStale={advisoryIsStale}
          isLoading={advisoryIsLoading}
          activeDay={activeTab}
          onRefresh={refreshAdvisories}
        />
      )}
    </div>
  );
}
