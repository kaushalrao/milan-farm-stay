"use client";

import { useState, useEffect } from "react";
import { Sunrise, Sunset } from "lucide-react";
import {
  fetchChikmagalurForecast,
  getWeatherDetails,
  type ChikmagalurForecast,
} from "@/utils/weather";

export default function WeatherWidget() {
  const [forecast, setForecast] = useState<ChikmagalurForecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchChikmagalurForecast(controller.signal)
      .then((data) => {
        if (data) setForecast(data);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const details = forecast
    ? getWeatherDetails(forecast.current.weathercode, forecast.current.is_day)
    : null;

  return (
    <div className="w-full max-w-full min-w-0 flex justify-center lg:justify-start mt-4 md:mt-6 mb-2 min-h-[82px] items-center">
      {loading ? (
        <div className="flex items-center gap-3 bg-warm-white/85 backdrop-blur-md px-5 py-2.5 rounded-full border border-border shadow-sm">
          <i className="ph ph-spinner-gap text-airbnb-coral text-xl animate-spin" aria-hidden="true"></i>
          <span className="text-[13px] font-medium text-text-secondary">Fetching local weather...</span>
        </div>
      ) : forecast && details ? (
        <div className="flex flex-col items-center lg:items-start gap-2 w-full max-w-full sm:max-w-[480px] lg:max-w-[520px] min-w-0">
          {/* Interactive Primary Weather & Daylight Pill */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Hide Chikmagalur hourly forecast" : "Show Chikmagalur hourly forecast"}
            className="group max-w-full inline-flex items-center gap-2 sm:gap-3.5 bg-warm-white/95 backdrop-blur-md px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-full shadow-sm border border-border hover:border-border-strong hover:shadow-md transition-all cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
          >
            <i
              className={`ph-fill ${details.icon} text-[20px] sm:text-2xl text-airbnb-coral shrink-0`}
              aria-hidden="true"
            ></i>

            <div className="flex flex-col text-left shrink-0">
              <span className="text-[13.5px] sm:text-[15px] font-bold text-dark leading-none">
                {Math.round(forecast.current.temperature)}°C
              </span>
              <span className="text-[8.5px] sm:text-[10px] uppercase tracking-wider font-bold text-text-muted mt-0.5 whitespace-nowrap">
                {details.label}
              </span>
            </div>

            <div className="w-[1px] h-6 bg-border shrink-0" aria-hidden="true"></div>

            <div className="flex flex-col text-left min-w-0">
              <span className="text-[11.5px] sm:text-[13px] font-bold text-dark leading-none truncate">
                Chikmagalur
              </span>
              <span className="text-[9.5px] sm:text-[10.5px] text-text-muted mt-0.5 font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-1" title="Sunrise">
                  <Sunrise className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-warning shrink-0" aria-hidden="true" />
                  <span>{forecast.sunriseLabel}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1" title="Sunset">
                  <Sunset className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-airbnb-coral shrink-0" aria-hidden="true" />
                  <span>{forecast.sunsetLabel}</span>
                </span>
              </span>
            </div>

            <span className="ml-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full bg-soft-beige border border-border text-text-muted group-hover:text-dark transition-colors shrink-0">
              <i
                className={`ph-bold ph-caret-down text-[11px] transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              ></i>
            </span>
          </button>

          {/* Expandable 12-Hour Forecast Card */}
          {isExpanded && (
            <div className="w-full max-w-full min-w-0 overflow-hidden bg-warm-white/95 backdrop-blur-md border border-border rounded-2xl p-3 sm:p-3.5 shadow-sm text-left">
              <div className="flex items-center justify-between gap-2 mb-2.5 px-0.5">
                <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-text-secondary truncate">
                  Next 12 Hours • Chikmagalur
                </span>
                {forecast.uvIndexMax !== null && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-soft-beige border border-border text-[10px] sm:text-[10.5px] font-semibold text-text-muted tabular-nums shrink-0">
                    <i className="ph-fill ph-sun text-warning text-[11px]" aria-hidden="true"></i>
                    Max UV {forecast.uvIndexMax}
                  </span>
                )}
              </div>

              <div className="flex sm:grid sm:grid-cols-7 gap-1.5 overflow-x-auto no-scrollbar pb-0.5 snap-x">
                {forecast.hourly.map((slot, idx) => {
                  const slotDetails = getWeatherDetails(slot.weathercode, slot.isDay);
                  const highRain = slot.precipProb >= 35;
                  return (
                    <div
                      key={slot.timeIso}
                      className={`shrink-0 w-[56px] sm:w-auto snap-start flex flex-col items-center justify-between rounded-xl px-1.5 py-2 border text-center tabular-nums ${
                        idx === 0
                          ? "bg-soft-beige border-border-strong"
                          : "bg-soft-beige/45 border-border/70"
                      }`}
                    >
                      <span className="text-[10px] font-semibold text-text-muted whitespace-nowrap">
                        {idx === 0 ? "Now" : slot.hourLabel}
                      </span>
                      <i
                        className={`ph-fill ${slotDetails.icon} text-[17px] my-1 ${
                          slot.weathercode >= 50 ? "text-info" : "text-warning"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[12px] font-bold text-dark leading-none">
                        {slot.temperature}°
                      </span>
                      <span
                        className={`mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                          highRain ? "text-info" : "text-text-muted"
                        }`}
                      >
                        <i className="ph-fill ph-drop text-[9px]" aria-hidden="true" />
                        {slot.precipProb}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Packing Tip Pill (Wraps cleanly on narrow mobile without overflow) */}
          <div className="max-w-full text-[11px] sm:text-xs font-medium text-text-secondary bg-soft-beige px-3.5 py-1.5 sm:px-4 rounded-2xl sm:rounded-full border border-border flex items-start sm:items-center gap-2 shadow-sm text-left leading-snug">
            <i className="ph-fill ph-backpack text-airbnb-coral text-[13px] sm:text-[14px] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true"></i>
            <span>{details.tips}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
