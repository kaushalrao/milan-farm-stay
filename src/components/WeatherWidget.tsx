"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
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

  const renderNightSkyBlock = (nightThemed = false) => (
    <div className="flex flex-col gap-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 text-[13px] font-bold tabular-nums leading-snug min-w-0 truncate ${
            nightThemed ? "text-[#F8F6F0]" : "text-dark"
          }`}
        >
          <MoonStar
            className={`w-3.5 h-3.5 shrink-0 ${
              nightThemed ? "text-[#FCD34D]" : "text-forest-text"
            }`}
            aria-hidden="true"
          />
          <span className="truncate">
            {moonPhaseLabel} · {moonStatus.illuminationPct}%
          </span>
        </span>

        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full leading-tight shrink-0 ${
            nightThemed
              ? activeStargazing === "great"
                ? "bg-emerald-400/20 text-emerald-200 border border-emerald-300/30"
                : activeStargazing === "fair"
                  ? "bg-white/12 text-[#E2E8F0] border border-white/20"
                  : "bg-amber-400/20 text-amber-200 border border-amber-300/30"
              : activeStargazing === "great"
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
        <div
          className={`inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium tabular-nums leading-snug ${
            nightThemed ? "text-[#CBD5E1]" : "text-text-muted"
          }`}
        >
          {moonStatus.moonriseLabel && (
            <span className="inline-flex items-center gap-1" title={t("moonrise")}>
              <MoonriseIcon
                className={`w-3.5 h-3.5 shrink-0 ${
                  nightThemed ? "text-[#FCD34D]" : "text-forest-text"
                }`}
              />
              <span>{moonStatus.moonriseLabel}</span>
            </span>
          )}
          {moonStatus.moonriseLabel && moonStatus.moonsetLabel && (
            <span
              aria-hidden="true"
              className={nightThemed ? "text-white/30" : "text-border-strong"}
            >
              ·
            </span>
          )}
          {moonStatus.moonsetLabel && (
            <span className="inline-flex items-center gap-1" title={t("moonset")}>
              <MoonsetIcon
                className={`w-3.5 h-3.5 shrink-0 ${
                  nightThemed ? "text-[#94A3B8]" : "text-text-secondary"
                }`}
              />
              <span>{moonStatus.moonsetLabel}</span>
            </span>
          )}
        </div>
      )}

      {stargazingConditions && (
        <div
          className={`grid grid-cols-3 divide-x rounded-xl py-2 text-center tabular-nums ${
            nightThemed
              ? "divide-white/15 bg-[#0B1021]/55 backdrop-blur-md border border-white/15"
              : "divide-border/60 bg-soft-beige/65 border border-border/60"
          }`}
        >
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span
              className={`text-[11px] font-semibold truncate ${
                nightThemed ? "text-[#F8F6F0]" : "text-dark"
              }`}
            >
              {t("cloudCoverLabel", { pct: stargazingConditions.cloudCoverPct })}
            </span>
          </div>
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span
              className={`text-[11px] font-semibold truncate ${
                nightThemed ? "text-[#F8F6F0]" : "text-dark"
              }`}
            >
              {t(stargazingConditions.seeingKey)}
            </span>
          </div>
          <div className="flex items-center justify-center min-w-0 px-1.5">
            <span
              className={`text-[11px] font-semibold truncate ${
                nightThemed ? "text-[#F8F6F0]" : "text-dark"
              }`}
            >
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
      {renderNightSkyBlock(false)}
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
            {isExpanded && (() => {
              const isNightSkyTheme = activeTab === "sky";
              const tabs = [
                { id: "forecast" as const, label: t("tabForecast"), icon: Clock },
                { id: "mist" as const, label: t("tabMorningMist"), icon: Sunrise },
                { id: "sky" as const, label: t("tabNightSky"), icon: MoonStar },
              ];
              const resolvedTab = activeTab;

              return (
                <m.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
                  className={`relative w-full max-w-full min-w-0 overflow-hidden backdrop-blur-md border rounded-2xl p-3.5 sm:p-4 text-left transition-colors duration-300 ${
                    isNightSkyTheme
                      ? "bg-[#0B1021] border-[#2B3759]/80 shadow-lg text-[#F4F2EC]"
                      : "bg-warm-white/95 border-border shadow-sm"
                  }`}
                >
                  {/* Stargazing Background Image & Starfield Overlay */}
                  <AnimatePresence initial={false}>
                    {isNightSkyTheme && (
                      <m.div
                        key="night-sky-backdrop"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: "easeOut" }}
                        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
                        aria-hidden="true"
                      >
                        <Image
                          src="/images/night-sky-stargazing.jpg"
                          alt=""
                          fill
                          sizes="(max-width: 640px) 100vw, 520px"
                          className="object-cover object-center brightness-125 contrast-115"
                        />
                        {/* Lighter gradient scrim so Milky Way & stars shine through */}
                        <div className="absolute inset-0 bg-gradient-to-b from-[#060914]/45 via-[#080D1E]/20 to-[#060914]/55" />

                        {/* Crisp vector starfield & subtle constellation */}
                        <svg
                          viewBox="0 0 400 200"
                          preserveAspectRatio="xMidYMid slice"
                          className="absolute inset-0 w-full h-full opacity-90"
                        >
                          {/* Subtle constellation lines */}
                          <path
                            d="M275 48 L302 62 L334 52 L352 74 M302 62 L292 88"
                            stroke="rgba(199, 210, 254, 0.22)"
                            strokeWidth="0.7"
                            fill="none"
                          />
                          {/* Crisp stars across the sky */}
                          <circle cx="28" cy="24" r="1.1" fill="#FFFFFF" fillOpacity="0.85" />
                          <circle cx="64" cy="42" r="0.8" fill="#E2E8F0" fillOpacity="0.7" />
                          <circle cx="92" cy="18" r="1.3" fill="#FDE68A" fillOpacity="0.9" />
                          <circle cx="118" cy="54" r="0.7" fill="#FFFFFF" fillOpacity="0.65" />
                          <circle cx="146" cy="28" r="1" fill="#C7D2FE" fillOpacity="0.85" />
                          <circle cx="178" cy="16" r="1.2" fill="#FFFFFF" fillOpacity="0.8" />
                          <circle cx="205" cy="44" r="0.8" fill="#FDE68A" fillOpacity="0.75" />
                          <circle cx="236" cy="22" r="1.4" fill="#FFFFFF" fillOpacity="0.95" />
                          <circle cx="258" cy="64" r="0.9" fill="#C7D2FE" fillOpacity="0.8" />
                          <circle cx="275" cy="48" r="1.5" fill="#FDE68A" fillOpacity="0.95" />
                          <circle cx="302" cy="62" r="1.3" fill="#FFFFFF" fillOpacity="0.95" />
                          <circle cx="334" cy="52" r="1.2" fill="#C7D2FE" fillOpacity="0.9" />
                          <circle cx="352" cy="74" r="1.4" fill="#FFFFFF" fillOpacity="0.9" />
                          <circle cx="292" cy="88" r="1.1" fill="#FDE68A" fillOpacity="0.85" />
                          <circle cx="376" cy="28" r="1.1" fill="#FFFFFF" fillOpacity="0.85" />
                          <circle cx="384" cy="96" r="0.9" fill="#E2E8F0" fillOpacity="0.75" />
                          <circle cx="44" cy="98" r="1.2" fill="#C7D2FE" fillOpacity="0.85" />
                          <circle cx="78" cy="118" r="0.8" fill="#FFFFFF" fillOpacity="0.7" />
                          <circle cx="132" cy="92" r="1" fill="#FFFFFF" fillOpacity="0.8" />
                          <circle cx="168" cy="114" r="1.3" fill="#FDE68A" fillOpacity="0.85" />
                          <circle cx="218" cy="96" r="0.9" fill="#FFFFFF" fillOpacity="0.75" />
                          <circle cx="248" cy="122" r="1.2" fill="#C7D2FE" fillOpacity="0.85" />
                          <circle cx="322" cy="116" r="1" fill="#FFFFFF" fillOpacity="0.8" />
                          <circle cx="364" cy="134" r="0.8" fill="#FDE68A" fillOpacity="0.7" />
                          <circle cx="22" cy="142" r="0.9" fill="#FFFFFF" fillOpacity="0.75" />
                          <circle cx="105" cy="146" r="1.1" fill="#C7D2FE" fillOpacity="0.8" />
                          <circle cx="195" cy="148" r="0.8" fill="#FFFFFF" fillOpacity="0.65" />
                          <circle cx="272" cy="144" r="1.1" fill="#FFFFFF" fillOpacity="0.8" />

                          {/* 4-point starlight sparkles */}
                          <path
                            d="M236 16 L237.4 20.6 L242 22 L237.4 23.4 L236 28 L234.6 23.4 L230 22 L234.6 20.6 Z"
                            fill="#FFFFFF"
                            fillOpacity="0.9"
                            className={shouldReduceMotion ? undefined : "animate-pulse"}
                          />
                          <path
                            d="M352 68 L353.2 72.8 L358 74 L353.2 75.2 L352 80 L350.8 75.2 L346 74 L350.8 72.8 Z"
                            fill="#FDE68A"
                            fillOpacity="0.85"
                            className={shouldReduceMotion ? undefined : "animate-pulse"}
                            style={shouldReduceMotion ? undefined : { animationDelay: "900ms" }}
                          />
                          <path
                            d="M44 92 L45.1 96.9 L50 98 L45.1 99.1 L44 104 L42.9 99.1 L38 98 L42.9 96.9 Z"
                            fill="#C7D2FE"
                            fillOpacity="0.85"
                            className={shouldReduceMotion ? undefined : "animate-pulse"}
                            style={shouldReduceMotion ? undefined : { animationDelay: "1500ms" }}
                          />
                        </svg>
                      </m.div>
                    )}
                  </AnimatePresence>

                  {/* Segmented Tab Switcher & Active Panel */}
                  <div className="relative z-10 flex flex-col gap-3 min-w-0">
                    <div
                      role="tablist"
                      aria-label={t("forecast12HrShort")}
                      className={`grid grid-cols-3 gap-1 rounded-xl p-1 border transition-colors duration-300 ${
                        isNightSkyTheme
                          ? "bg-white/10 backdrop-blur-md border-white/15"
                          : "bg-soft-beige/85 border-border/60"
                      }`}
                    >
                      {tabs.map((tab) => {
                        const selected = resolvedTab === tab.id;
                        const TabIcon = tab.icon;
                        const activeIconTone = isNightSkyTheme
                          ? "text-[#FCD34D]"
                          : tab.id === "forecast"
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
                              isNightSkyTheme
                                ? selected
                                  ? "text-[#F8F6F0]"
                                  : "text-[#CBD5E1] hover:text-[#F8F6F0]"
                                : selected
                                  ? "text-dark"
                                  : "text-text-muted hover:text-dark"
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
                                className={`absolute inset-0 rounded-lg shadow-xs border ${
                                  isNightSkyTheme
                                    ? "bg-white/18 backdrop-blur-md border-white/25"
                                    : "bg-warm-white border-border/70"
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            <TabIcon
                              className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                                selected
                                  ? activeIconTone
                                  : isNightSkyTheme
                                    ? "text-[#CBD5E1]"
                                    : "text-text-muted"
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
                        {resolvedTab === "sky" && renderNightSkyBlock(true)}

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
                  </div>
                </m.div>
              );
            })()}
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
