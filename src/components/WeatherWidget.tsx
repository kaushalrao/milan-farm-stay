"use client";

import { useState, useEffect } from "react";
import {
  fetchCurrentWeather,
  getWeatherDetails,
  type CurrentWeather,
} from "@/utils/weather";

export default function WeatherWidget() {
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchCurrentWeather(controller.signal)
      .then((data) => {
        if (data) setWeather(data);
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const details = weather
    ? getWeatherDetails(weather.weathercode, weather.is_day)
    : null;

  return (
    <div className="flex justify-center lg:justify-start mt-4 md:mt-6 mb-2 min-h-[82px] items-center">
      {loading ? (
        <div className="flex items-center gap-3 bg-warm-white/85 backdrop-blur-md px-5 py-2.5 rounded-full border border-border shadow-sm">
          <i className="ph ph-spinner-gap text-airbnb-coral text-xl animate-spin" aria-hidden="true"></i>
          <span className="text-[13px] font-medium text-text-secondary">Fetching local weather...</span>
        </div>
      ) : weather && details ? (
        <div className="flex flex-col items-center lg:items-start gap-2">
          <div className="inline-flex items-center gap-3 bg-warm-white/95 backdrop-blur-md px-4 py-2 md:px-5 md:py-2.5 rounded-full shadow-sm border border-border hover:shadow-md transition-all cursor-default">
            <i className={`ph-fill ${details.icon} text-[22px] md:text-2xl text-airbnb-coral`} aria-hidden="true"></i>
            <div className="flex flex-col text-left">
              <span className="text-[14px] md:text-[15px] font-bold text-dark leading-none">
                {Math.round(weather.temperature)}°C
              </span>
              <span className="text-[9px] md:text-[10px] uppercase tracking-wider font-bold text-text-muted mt-0.5">
                {details.label}
              </span>
            </div>
            <div className="w-[1px] h-6 bg-border mx-1"></div>
            <div className="flex flex-col text-left">
              <span className="text-[12px] md:text-[13px] font-bold text-dark leading-none">Chikmagalur</span>
              <span className="text-[9px] md:text-[10px] text-text-muted mt-0.5 font-medium">Current Weather</span>
            </div>
          </div>

          <div className="text-[10px] md:text-xs font-medium text-text-secondary bg-soft-beige px-3 py-1.5 md:px-4 rounded-full border border-border flex items-center gap-1.5 shadow-sm max-w-[90vw] text-center lg:text-left">
            <i className="ph-fill ph-backpack text-airbnb-coral text-[12px] md:text-[14px] shrink-0" aria-hidden="true"></i>
            <span className="truncate">{details.tips}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
