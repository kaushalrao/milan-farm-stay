"use client";

import { useState, useEffect } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { Sunrise, Sunset, Wind, Droplets, Eye } from "lucide-react";
import {
  fetchChikmagalurForecast,
  fetchChikmagalurAqi,
  getWeatherDetails,
  type ChikmagalurForecast,
  type AirQualityStatus,
} from "@/utils/weather";

export default function WeatherWidget() {
  const [forecast, setForecast] = useState<ChikmagalurForecast | null>(null);
  const [aqi, setAqi] = useState<AirQualityStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchChikmagalurForecast(controller.signal).catch(() => null),
      fetchChikmagalurAqi(controller.signal).catch(() => null),
    ]).then(([forecastData, aqiData]) => {
      if (forecastData) setForecast(forecastData);
      if (aqiData) setAqi(aqiData);
      setLoading(false);
    });

    return () => controller.abort();
  }, []);

  const details = forecast
    ? getWeatherDetails(forecast.current.weathercode, forecast.current.is_day)
    : null;

  const isRainy = (code: number) => code >= 50;

  return (
    <div className="w-full max-w-full min-w-0 flex justify-center lg:justify-start mt-4 md:mt-6 mb-2 min-h-[82px] items-center">
      {loading ? (
        <div className="flex items-center gap-3 bg-warm-white/85 backdrop-blur-md px-5 py-2.5 rounded-full border border-border shadow-sm">
          <i className="ph ph-spinner-gap text-airbnb-coral text-xl animate-spin" aria-hidden="true"></i>
          <span className="text-[13px] font-medium text-text-secondary">Fetching local weather...</span>
        </div>
      ) : forecast && details ? (
        <div className="flex flex-col items-center lg:items-start gap-2.5 w-full max-w-full sm:max-w-[480px] lg:max-w-[520px] min-w-0">
          {/* Interactive Primary Weather & Daylight Pill */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Hide Chikmagalur hourly forecast" : "Show Chikmagalur hourly forecast"}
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
                {details.label}
              </span>
            </div>

            <div className="w-[1px] h-6 bg-border shrink-0" aria-hidden="true"></div>

            {/* Location & Sunrise/Sunset */}
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[12px] sm:text-[13px] font-bold text-dark leading-none truncate">
                Chikmagalur
              </span>
              <span className="text-[9.5px] sm:text-[10.5px] text-text-muted mt-1 font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-1" title="Sunrise">
                  <Sunrise className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-warning shrink-0" aria-hidden="true" />
                  <span>{forecast.sunriseLabel}</span>
                </span>
                <span aria-hidden="true" className="text-border-strong">·</span>
                <span className="inline-flex items-center gap-1" title="Sunset">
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
                className="w-full max-w-full min-w-0 overflow-hidden bg-warm-white/95 backdrop-blur-md border border-border rounded-2xl p-3 sm:p-3.5 shadow-sm text-left"
              >
                {/* Header: Title + AQI + Visibility + UV */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-0.5">
                  <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-text-secondary truncate">
                    <span className="sm:hidden">12-Hr Forecast</span>
                    <span className="hidden sm:inline">Next 12 Hours • Chikmagalur</span>
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                    {aqi && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] sm:text-[10.5px] font-semibold tabular-nums ${
                          aqi.tone === "success"
                            ? "bg-success-soft text-success border-success-border"
                            : aqi.tone === "warning"
                              ? "bg-warning-soft text-warning border-warning-border"
                              : "bg-danger-soft text-danger border-danger-border"
                        }`}
                        title={`US Air Quality Index: ${aqi.aqi}`}
                      >
                        <Wind className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{aqi.label} · {aqi.aqi}</span>
                      </span>
                    )}
                    {forecast.currentVisibility && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] sm:text-[10.5px] font-semibold tabular-nums ${
                          forecast.currentVisibility.level === "clear"
                            ? "bg-success-soft text-success border-success-border"
                            : forecast.currentVisibility.level === "misty"
                              ? "bg-warning-soft text-warning border-warning-border"
                              : "bg-danger-soft text-danger border-danger-border"
                        }`}
                        title={
                          forecast.currentVisibility.visibilityKm !== null
                            ? `Visibility ${forecast.currentVisibility.visibilityKm} km`
                            : "Hillside visibility"
                        }
                      >
                        <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          {forecast.currentVisibility.level === "clear"
                            ? "Clear"
                            : forecast.currentVisibility.level === "misty"
                              ? "Misty"
                              : "Low Vis"}
                        </span>
                      </span>
                    )}
                    {forecast.uvIndexMax !== null && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-soft-beige border border-border text-[10px] sm:text-[10.5px] font-semibold text-text-muted tabular-nums">
                        <i className="ph-fill ph-sun text-warning text-[11px]" aria-hidden="true"></i>
                        <span>UV {forecast.uvIndexMax}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* 7-Slot Forecast Strip */}
                <div className="flex sm:grid sm:grid-cols-7 gap-1.5 overflow-x-auto no-scrollbar pb-0.5 snap-x">
                  {forecast.hourly.map((slot, idx) => {
                    const slotDetails = getWeatherDetails(slot.weathercode, slot.isDay);
                    const highRain = slot.precipProb >= 30;
                    const isNow = idx === 0;
                    return (
                      <div
                        key={slot.timeIso}
                        className={`shrink-0 w-[56px] sm:w-auto snap-start flex flex-col items-center justify-between rounded-xl px-1.5 py-2 border text-center tabular-nums transition-colors ${
                          isNow
                            ? "bg-soft-beige border-airbnb-coral/40 shadow-2xs"
                            : "bg-soft-beige/45 border-border/70"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-semibold whitespace-nowrap ${
                            isNow ? "text-airbnb-coral font-bold" : "text-text-muted"
                          }`}
                        >
                          {isNow ? "Now" : slot.hourLabel}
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
                              : "text-text-muted/75 font-medium"
                          }`}
                        >
                          <Droplets className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          {slot.precipProb}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </m.div>
            )}
          </AnimatePresence>

          {/* Packing Tip Pill */}
          <div className="max-w-full text-[11px] sm:text-xs font-medium text-text-secondary bg-soft-beige/90 px-3.5 py-2 sm:px-4 rounded-2xl sm:rounded-full border border-border flex items-start sm:items-center gap-2 shadow-xs text-left leading-snug">
            <i className="ph-fill ph-backpack text-airbnb-coral text-[13px] sm:text-[14px] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true"></i>
            <span>{details.tips}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
