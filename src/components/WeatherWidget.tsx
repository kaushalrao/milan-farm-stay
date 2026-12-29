"use client";

import { useState, useEffect, useMemo } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sunrise,
  Sunset,
  Wind,
  Droplets,
  Binoculars,
  CloudFog,
  EyeOff,
  Sun,
  MoonStar,
  Clock,
  Info,
  Lightbulb,
  Sparkles,
} from "lucide-react";

function MoonriseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5 7.5a5 5 0 1 0 6 7.5 4 4 0 0 1-6-7.5Z" />
      <path d="M18 4v9" />
      <path d="m15 7 3-3 3 3" />
      <path d="M3 21h18" />
    </svg>
  );
}

function MoonsetIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5 7.5a5 5 0 1 0 6 7.5 4 4 0 0 1-6-7.5Z" />
      <path d="M18 13V4" />
      <path d="m15 10 3 3 3-3" />
      <path d="M3 21h18" />
    </svg>
  );
}
import { useTranslations } from "next-intl";
import {
  fetchChikmagalurForecast,
  fetchChikmagalurAqi,
  fetch7TimerStargazing,
  deriveStargazingConditions,
  getEstateConciergeTips,
  getWeatherDetails,
  type ChikmagalurForecast,
  type AirQualityStatus,
  type SevenTimerAstroData,
} from "@/utils/weather";
import { getEstateMoonStatus, getEstateSunWindows } from "@/utils/astronomy";

export default function WeatherWidget() {
  const [forecast, setForecast] = useState<ChikmagalurForecast | null>(null);
  const [aqi, setAqi] = useState<AirQualityStatus | null>(null);
  const [sevenTimer, setSevenTimer] = useState<SevenTimerAstroData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"forecast" | "sky" | "mist">("forecast");
  const [tipIndex, setTipIndex] = useState(0);
  const [isTipPaused, setIsTipPaused] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchChikmagalurForecast(controller.signal).catch(() => null),
      fetchChikmagalurAqi(controller.signal).catch(() => null),
      fetch7TimerStargazing(controller.signal).catch(() => null),
    ]).then(([forecastData, aqiData, astroData]) => {
      if (forecastData) setForecast(forecastData);
      if (aqiData) setAqi(aqiData);
      if (astroData) setSevenTimer(astroData);
      setLoading(false);
    });

    return () => controller.abort();
  }, []);

  const t = useTranslations("WeatherWidget");
  const details = forecast
    ? getWeatherDetails(forecast.current.weathercode, forecast.current.is_day)
    : null;

  const sunWindows = useMemo(() => getEstateSunWindows(), []);
  const moonStatus = useMemo(
    () => getEstateMoonStatus(new Date(), forecast?.currentVisibility?.cloudCover),
    [forecast?.currentVisibility?.cloudCover]
  );

  const stargazingConditions = useMemo(
    () =>
      forecast
        ? deriveStargazingConditions(moonStatus.illuminationPct, forecast, sevenTimer)
        : null,
    [moonStatus.illuminationPct, forecast, sevenTimer]
  );

  const activeStargazing = stargazingConditions?.quality ?? moonStatus.stargazing;
  const stargazingLabel =
    activeStargazing === "great"
      ? t("stargazingGreat")
      : activeStargazing === "fair"
        ? t("stargazingFair")
        : t("stargazingBright");
  const moonPhaseLabel = t(`phase_${moonStatus.phaseKey}`);
  const conciergeTips = useMemo(
    () =>
      forecast
        ? getEstateConciergeTips({
            forecast,
            aqi,
            stargazing: activeStargazing,
          })
        : [],
    [forecast, aqi, activeStargazing]
  );

  useEffect(() => {
    if (conciergeTips.length <= 1 || isTipPaused || shouldReduceMotion) return;
    const timer = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % conciergeTips.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [conciergeTips.length, isTipPaused, shouldReduceMotion]);

  const activeTipIndex =
    conciergeTips.length > 0 ? tipIndex % conciergeTips.length : 0;
  const activeTip = conciergeTips[activeTipIndex] ?? null;

  const goldenHourBlock = (
    <div className="flex flex-col gap-2.5 min-w-0">
      <div className="flex items-center gap-1.5 min-w-0">
        <Sun className="w-3.5 h-3.5 text-warning shrink-0" aria-hidden="true" />
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted truncate">
          {t("goldenHour")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 tabular-nums">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="inline-flex items-center gap-1 text-[10.5px] text-text-muted font-medium">
            <Sunrise className="w-3 h-3 text-warning shrink-0" aria-hidden="true" />
            <span>{t("morningLabel")}</span>
          </span>
          <span className="text-[12px] sm:text-[12.5px] font-semibold text-dark whitespace-nowrap">
            {sunWindows.morningGoldenWindow}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="inline-flex items-center gap-1 text-[10.5px] text-text-muted font-medium">
            <Sunset className="w-3 h-3 text-airbnb-coral shrink-0" aria-hidden="true" />
            <span>{t("eveningLabel")}</span>
          </span>
          <span className="text-[12px] sm:text-[12.5px] font-semibold text-dark whitespace-nowrap">
            {sunWindows.eveningGoldenWindow}
          </span>
        </div>
      </div>
    </div>
  );

  const nightSkyBlock = (
    <div className="flex flex-col gap-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-dark tabular-nums leading-snug min-w-0 truncate">
          <MoonStar className="w-3.5 h-3.5 text-forest-text shrink-0" aria-hidden="true" />
          <span className="truncate">
            {moonPhaseLabel} · {moonStatus.illuminationPct}%
          </span>
        </span>

        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full leading-tight shrink-0 ${
            activeStargazing === "great"
              ? "bg-success-soft/80 text-success"
              : activeStargazing === "fair"
                ? "bg-soft-beige text-text-secondary"
                : "bg-warning-soft/80 text-warning"
          }`}
        >
          {stargazingLabel}
        </span>
      </div>

      {(moonStatus.moonriseLabel || moonStatus.moonsetLabel) && (
        <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-text-muted tabular-nums leading-snug">
          {moonStatus.moonriseLabel && (
            <span className="inline-flex items-center gap-1" title={t("moonrise")}>
              <MoonriseIcon className="w-3.5 h-3.5 text-forest-text shrink-0" />
              <span>{moonStatus.moonriseLabel}</span>
            </span>
          )}
          {moonStatus.moonriseLabel && moonStatus.moonsetLabel && (
            <span aria-hidden="true" className="text-border-strong">·</span>
          )}
          {moonStatus.moonsetLabel && (
            <span className="inline-flex items-center gap-1" title={t("moonset")}>
              <MoonsetIcon className="w-3.5 h-3.5 text-text-secondary shrink-0" />
              <span>{moonStatus.moonsetLabel}</span>
            </span>
          )}
        </div>
      )}

      {stargazingConditions && (
        <div className="grid grid-cols-3 divide-x divide-border/60 rounded-xl bg-soft-beige/65 border border-border/60 py-2 text-center tabular-nums">
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span className="text-[11px] font-semibold text-dark truncate">
              {t("cloudCoverLabel", { pct: stargazingConditions.cloudCoverPct })}
            </span>
          </div>
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span className="text-[11px] font-semibold text-dark truncate">
              {t(stargazingConditions.seeingKey)}
            </span>
          </div>
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span className="text-[11px] font-semibold text-dark truncate">
              {t(stargazingConditions.transparencyKey)}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  const astronomySection = (
    <div className="flex flex-col gap-3.5 min-w-0">
      {goldenHourBlock}
      <div className="h-px bg-border/70" aria-hidden="true" />
      {nightSkyBlock}
    </div>
  );

  const isRainy = (code: number) => code >= 50;

  return (
    <div className="w-full max-w-full min-w-0 flex justify-center lg:justify-start mt-4 md:mt-6 mb-2 min-h-[82px] items-center">
      {loading ? (
        <div className="flex items-center gap-3 bg-warm-white/85 backdrop-blur-md px-5 py-2.5 rounded-full border border-border shadow-sm">
          <i className="ph ph-spinner-gap text-airbnb-coral text-xl animate-spin" aria-hidden="true"></i>
          <span className="text-[13px] font-medium text-text-secondary">{t("fetchingWeather")}</span>
        </div>
      ) : forecast && details ? (
        <div className="flex flex-col items-center lg:items-start gap-2.5 w-full max-w-full sm:max-w-[480px] lg:max-w-[520px] min-w-0">
          {/* Interactive Primary Weather & Daylight Pill */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t("hideHourlyForecastAria") : t("showHourlyForecastAria")}
            className="group max-w-full inline-flex items-center gap-2.5 sm:gap-3.5 bg-warm-white/95 backdrop-blur-md pl-2.5 pr-2.5 py-2 sm:pl-3 sm:pr-3 sm:py-2 rounded-full shadow-sm border border-border hover:border-border-strong hover:shadow-md transition-all cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
          >
            {/* Condition Icon Badge (Consistent Amber/Info palette) */}
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-soft-beige border border-border/80 flex items-center justify-center shrink-0">
              <i
                className={`ph-fill ${details.icon} text-[20px] sm:text-[22px] ${
                  isRainy(forecast.current.weathercode) ? "text-info" : "text-warning"
                }`}
                aria-hidden="true"
              ></i>
            </span>

            {/* Temp & Condition */}
            <div className="flex flex-col text-left shrink-0">
              <span className="text-[14px] sm:text-[15.5px] font-bold text-dark leading-none">
                {Math.round(forecast.current.temperature)}°C
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-text-muted mt-1 whitespace-nowrap">
                {t(details.labelKey)}
              </span>
            </div>

            <div className="w-[1px] h-6 bg-border shrink-0" aria-hidden="true"></div>

            {/* Location & Sunrise/Sunset */}
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[12px] sm:text-[13px] font-bold text-dark leading-none truncate">
                {t("locationName")}
              </span>
              <span className="text-[9.5px] sm:text-[10.5px] text-text-muted mt-1 font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-1" title={t("sunrise")}>
                  <Sunrise className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-warning shrink-0" aria-hidden="true" />
                  <span>{forecast.sunriseLabel}</span>
                </span>
                <span aria-hidden="true" className="text-border-strong">·</span>
                <span className="inline-flex items-center gap-1" title={t("sunset")}>
                  <Sunset className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-airbnb-coral shrink-0" aria-hidden="true" />
                  <span>{forecast.sunsetLabel}</span>
                </span>
              </span>
            </div>

            {/* Expand Caret */}
            <span className="ml-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full bg-soft-beige group-hover:bg-muted border border-border text-text-muted group-hover:text-dark transition-colors shrink-0">
              <i
                className={`ph-bold ph-caret-down text-[11px] transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              ></i>
            </span>
          </button>

          {/* Expandable 12-Hour Forecast Card */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <m.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
                className="w-full max-w-full min-w-0 overflow-hidden bg-warm-white/95 backdrop-blur-md border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm text-left flex flex-col gap-3"
              >
                {/* Segmented Tab Switcher */}
                {(() => {
                  const tabs = [
                    { id: "forecast" as const, label: t("tabForecast"), icon: Clock },
                    { id: "mist" as const, label: t("tabMorningMist"), icon: Sunrise },
                    { id: "sky" as const, label: t("tabNightSky"), icon: MoonStar },
                  ];
                  const resolvedTab = activeTab;

                  return (
                    <>
                      <div
                        role="tablist"
                        aria-label={t("forecast12HrShort")}
                        className="grid grid-cols-3 gap-1 rounded-xl bg-soft-beige/85 p-1 border border-border/60"
                      >
                        {tabs.map((tab) => {
                          const selected = resolvedTab === tab.id;
                          const TabIcon = tab.icon;
                          const activeIconTone =
                            tab.id === "forecast"
                              ? "text-airbnb-coral"
                              : tab.id === "mist"
                                ? "text-warning"
                                : "text-forest-text";
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              aria-selected={selected}
                              onClick={() => setActiveTab(tab.id)}
                              className={`relative flex items-center justify-center gap-1.5 min-h-[34px] px-2 py-1.5 rounded-lg text-[11px] sm:text-[11.5px] font-semibold transition-colors active:scale-[0.98] cursor-pointer truncate focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-1 ${
                                selected ? "text-dark" : "text-text-muted hover:text-dark"
                              }`}
                            >
                              {selected && (
                                <m.span
                                  layoutId="weather-widget-tab-pill"
                                  transition={
                                    shouldReduceMotion
                                      ? { duration: 0 }
                                      : { type: "spring", duration: 0.28, bounce: 0.15 }
                                  }
                                  className="absolute inset-0 rounded-lg bg-warm-white shadow-xs border border-border/70"
                                  aria-hidden="true"
                                />
                              )}
                              <TabIcon
                                className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                                  selected ? activeIconTone : "text-text-muted"
                                }`}
                                aria-hidden="true"
                              />
                              <span className="relative z-10 truncate">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence mode="wait" initial={false}>
                        <m.div
                          key={resolvedTab}
                          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.16,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          className="min-w-0"
                        >
                          {/* Tab 1: 12-Hr Forecast Section */}
                          {resolvedTab === "forecast" && (
                            <div className="flex flex-col gap-2.5 min-w-0">
                              {/* Header: Title + Quiet Inline Conditions Summary */}
                              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted truncate">
                                  <span className="sm:hidden">{t("forecast12HrShort")}</span>
                                  <span className="hidden sm:inline">{t("forecast12HrFull")}</span>
                                </span>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-semibold tabular-nums text-text-secondary">
                                  {aqi && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        aqi.tone === "success"
                                          ? "text-success"
                                          : aqi.tone === "warning"
                                            ? "text-warning"
                                            : "text-danger"
                                      }`}
                                      title={`US Air Quality Index: ${aqi.aqi} (${aqi.label})`}
                                    >
                                      <Wind className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      <span>AQI {aqi.aqi}</span>
                                    </span>
                                  )}
                                  {forecast.currentVisibility && (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        forecast.currentVisibility.level === "clear"
                                          ? "text-success"
                                          : forecast.currentVisibility.level === "misty"
                                            ? "text-warning"
                                            : "text-danger"
                                      }`}
                                      title={
                                        forecast.currentVisibility.visibilityKm !== null
                                          ? `Visibility ${forecast.currentVisibility.visibilityKm} km`
                                          : "Hillside visibility"
                                      }
                                    >
                                      {forecast.currentVisibility.level === "clear" ? (
                                        <Binoculars className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      ) : forecast.currentVisibility.level === "misty" ? (
                                        <CloudFog className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      ) : (
                                        <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      )}
                                      <span>
                                        {forecast.currentVisibility.level === "clear"
                                          ? t("visibilityClearShort")
                                          : forecast.currentVisibility.level === "misty"
                                            ? t("visibilityMistyShort")
                                            : t("visibilityLowShort")}
                                      </span>
                                    </span>
                                  )}
                                  {forecast.uvIndexMax !== null && (
                                    <span className="inline-flex items-center gap-1 text-text-muted">
                                      <i className="ph-fill ph-sun text-warning text-[11px]" aria-hidden="true"></i>
                                      <span>UV {forecast.uvIndexMax}</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* 7-Slot Minimalist Forecast Strip */}
                              <div className="flex sm:grid sm:grid-cols-7 gap-1 overflow-x-auto no-scrollbar snap-x">
                                {forecast.hourly.map((slot, idx) => {
                                  const slotDetails = getWeatherDetails(slot.weathercode, slot.isDay);
                                  const hasRain = slot.precipProb > 0;
                                  const highRain = slot.precipProb >= 30;
                                  const isNow = idx === 0;
                                  return (
                                    <div
                                      key={slot.timeIso}
                                      className={`shrink-0 w-[56px] sm:w-auto snap-start flex flex-col items-center justify-between rounded-xl px-1.5 py-2 border text-center tabular-nums transition-colors ${
                                        isNow
                                          ? "bg-accent-soft/75 border-airbnb-coral/35"
                                          : "bg-transparent border-transparent"
                                      }`}
                                    >
                                      <span
                                        className={`text-[10px] font-semibold whitespace-nowrap ${
                                          isNow ? "text-airbnb-coral font-bold" : "text-text-muted"
                                        }`}
                                      >
                                        {isNow ? t("nowLabel") : slot.hourLabel}
                                      </span>
                                      <i
                                        className={`ph-fill ${slotDetails.icon} text-[17px] my-1.5 ${
                                          isRainy(slot.weathercode) ? "text-info" : "text-warning"
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <span className="text-[12.5px] font-bold text-dark leading-none">
                                        {slot.temperature}°
                                      </span>
                                      <span
                                        className={`mt-1.5 inline-flex items-center gap-0.5 text-[10px] ${
                                          highRain
                                            ? "text-info font-bold"
                                            : hasRain
                                              ? "text-info/85 font-medium"
                                              : "text-text-muted/50 font-normal"
                                        }`}
                                      >
                                        {hasRain ? (
                                          <>
                                            <Droplets className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                            {slot.precipProb}%
                                          </>
                                        ) : (
                                          "—"
                                        )}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Tab 2: Night Sky (Moon & Stargazing only) */}
                          {resolvedTab === "sky" && nightSkyBlock}

                          {/* Tab 3: Morning Mist, Viewpoints & Golden Hour */}
                          {resolvedTab === "mist" && (
                            <div className="flex flex-col gap-3 min-w-0">
                              {forecast.morningMist && (
                                <>
                                  <div className="flex flex-col gap-2.5 min-w-0">
                                    <div className="flex items-center justify-between gap-2 min-w-0">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <CloudFog className="w-3.5 h-3.5 text-info shrink-0" aria-hidden="true" />
                                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted truncate">
                                          {t("morningMistTitle")}
                                        </span>
                                      </div>

                                      <span
                                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full leading-tight shrink-0 ${
                                          forecast.morningMist.outlook === "clearSunrise"
                                            ? "bg-success-soft/80 text-success"
                                            : forecast.morningMist.outlook === "cloudSea"
                                              ? "bg-info-soft text-info"
                                              : "bg-warning-soft/80 text-warning"
                                        }`}
                                      >
                                        {t(`mistOutlook_${forecast.morningMist.outlook}`)}
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-soft-beige/65 border border-border/60 px-3 py-2 text-[11.5px] font-semibold text-dark tabular-nums">
                                      <span>
                                        {forecast.morningMist.windowLabel} · {forecast.morningMist.morningTemp}°C
                                      </span>
                                      <span className="text-right text-text-secondary">
                                        {t("mistChanceLabel", { pct: forecast.morningMist.mistChancePct })}
                                      </span>
                                    </div>

                                    <p className="text-[11.5px] text-text-secondary leading-relaxed">
                                      {t(`mistHint_${forecast.morningMist.outlook}`)}
                                    </p>
                                  </div>

                                  <div className="h-px bg-border/70" aria-hidden="true" />
                                </>
                              )}

                              {goldenHourBlock}
                            </div>
                          )}
                        </m.div>
                      </AnimatePresence>
                    </>
                  );
                })()}
              </m.div>
            )}
          </AnimatePresence>

          {/* Rotating Flashcard Tip Pill */}
          {activeTip && (
            <button
              type="button"
              onClick={() => {
                if (conciergeTips.length > 1) {
                  setTipIndex((prev) => (prev + 1) % conciergeTips.length);
                }
              }}
              onMouseEnter={() => setIsTipPaused(true)}
              onMouseLeave={() => setIsTipPaused(false)}
              onFocus={() => setIsTipPaused(true)}
              onBlur={() => setIsTipPaused(false)}
              aria-live="polite"
              aria-label={t(`tip_${activeTip.key}`, activeTip.values)}
              className="w-full max-w-full text-[11px] sm:text-xs font-medium text-text-secondary bg-soft-beige/90 hover:bg-soft-beige px-3.5 py-2 sm:px-4 rounded-2xl sm:rounded-full border border-border hover:border-border-strong flex items-center justify-between gap-2.5 shadow-xs text-left leading-snug transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
            >
              <span className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                {activeTip.kind === "stars" ? (
                  <Sparkles
                    className="w-3.5 h-3.5 text-forest-text shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                ) : activeTip.kind === "info" ? (
                  <Info
                    className="w-3.5 h-3.5 text-airbnb-coral shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Lightbulb
                    className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <m.span
                    key={activeTip.key}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
                    className="block min-w-0"
                  >
                    {t(`tip_${activeTip.key}`, activeTip.values)}
                  </m.span>
                </AnimatePresence>
              </span>

              {conciergeTips.length > 1 && (
                <span
                  className="inline-flex items-center gap-1 shrink-0 pl-1"
                  aria-hidden="true"
                >
                  {conciergeTips.map((tip, idx) => (
                    <span
                      key={tip.key}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        idx === activeTipIndex
                          ? "w-3 bg-airbnb-coral"
                          : "w-1.5 bg-border-strong"
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center lg:items-start gap-2.5 w-full max-w-full sm:max-w-[480px] lg:max-w-[520px] min-w-0">
          {/* Offline-First Golden Hour & Moon Pill */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={`${t("offlineLabel")} — ${t("offlineSummary")}`}
            className="group max-w-full inline-flex items-center gap-2.5 sm:gap-3 bg-warm-white/95 backdrop-blur-md pl-2.5 pr-2.5 py-2 sm:pl-3 sm:pr-3 rounded-full shadow-sm border border-border hover:border-border-strong hover:shadow-md transition-all cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
          >
            <span className="w-9 h-9 rounded-full bg-forest-soft border border-forest-border flex items-center justify-center shrink-0 text-forest-text">
              <MoonStar className="w-4 h-4" aria-hidden="true" />
            </span>

            <div className="flex flex-col text-left min-w-0">
              <span className="text-[12.5px] sm:text-[13.5px] font-bold text-dark leading-none truncate">
                {t("offlineLabel")} · {moonStatus.illuminationPct}%
              </span>
              <span className="text-[10px] sm:text-[10.5px] text-text-muted mt-1 font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-1">
                  <Sunrise className="w-3 h-3 text-warning shrink-0" aria-hidden="true" />
                  <span>{sunWindows.sunriseLabel}</span>
                </span>
                <span aria-hidden="true" className="text-border-strong">·</span>
                <span className="inline-flex items-center gap-1">
                  <Sunset className="w-3 h-3 text-airbnb-coral shrink-0" aria-hidden="true" />
                  <span>{sunWindows.sunsetLabel}</span>
                </span>
              </span>
            </div>

            <span className="ml-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full bg-soft-beige group-hover:bg-muted border border-border text-text-muted group-hover:text-dark transition-colors shrink-0">
              <i
                className={`ph-bold ph-caret-down text-[11px] transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              ></i>
            </span>
          </button>

          <AnimatePresence initial={false}>
            {isExpanded && (
              <m.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
                className="w-full max-w-full min-w-0 overflow-hidden bg-warm-white/95 backdrop-blur-md border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm text-left"
              >
                {astronomySection}
              </m.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
