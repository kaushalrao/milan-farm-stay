"use client";

import { useEffect, useState } from "react";
import { Mountain } from "lucide-react";
import { fetchRouteElevations, type ElevationPoint } from "@/utils/weather";

interface ElevationProfileProps {
  points: ReadonlyArray<{ label: string; lat: number; lng: number }>;
  isOpen: boolean;
}

export function useRouteElevations(
  points: ReadonlyArray<{ label: string; lat: number; lng: number }>,
  enabled: boolean
) {
  const [data, setData] = useState<ElevationPoint[] | null>(null);

  useEffect(() => {
    if (!enabled || points.length === 0) return;
    const controller = new AbortController();
    fetchRouteElevations(points, controller.signal)
      .then((res) => {
        if (res) setData(res);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, points]);

  return data;
}

export default function ElevationProfile({ points, isOpen }: ElevationProfileProps) {
  const data = useRouteElevations(points, isOpen);

  if (!isOpen) return null;

  if (!data || data.length < 2) {
    return (
      <div className="mt-2.5 pt-2.5 border-t border-border/70 flex items-center gap-2 text-[11px] font-medium text-text-muted">
        <Mountain className="w-3.5 h-3.5 text-airbnb-coral animate-pulse" aria-hidden="true" />
        <span>Loading elevation profile...</span>
      </div>
    );
  }

  const elevations = data.map((d) => d.elevationMeters);
  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);
  const span = Math.max(100, maxElev - minElev);

  const width = 320;
  const height = 76;
  const padX = 16;
  const padTop = 14;
  const padBottom = 18;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = data.map((d, idx) => {
    const x = padX + (idx / (data.length - 1)) * usableW;
    const y = padTop + usableH - ((d.elevationMeters - minElev) / span) * usableH;
    return { x, y, ...d };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    height - padBottom
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`;

  return (
    <div className="mt-2.5 pt-2.5 border-t border-border/70 w-full">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary inline-flex items-center gap-1.5">
          <Mountain className="w-3.5 h-3.5 text-airbnb-coral" aria-hidden="true" />
          Elevation Profile
        </span>
        <span className="text-[10.5px] font-semibold text-text-muted tabular-nums">
          {minElev}m – {maxElev}m
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[76px] overflow-visible"
        role="img"
        aria-label={`Elevation profile ranging from ${minElev} meters to ${maxElev} meters`}
      >
        <defs>
          <linearGradient id="milan-elev-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--app-accent-rgb))" stopOpacity="0.26" />
            <stop offset="100%" stopColor="rgb(var(--app-accent-rgb))" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#milan-elev-fill)" />
        <path
          d={linePath}
          fill="none"
          stroke="rgb(var(--app-accent-rgb))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((c, idx) => {
          const isPeak = c.elevationMeters === maxElev;
          return (
            <g key={`${c.label}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={isPeak ? 3.5 : 2.5}
                className={isPeak ? "fill-airbnb-coral stroke-warm-white" : "fill-warm-white stroke-airbnb-coral"}
                strokeWidth="1.5"
              />
              {(isPeak || idx === 0 || idx === coords.length - 1) && (
                <text
                  x={c.x}
                  y={c.y - 6}
                  textAnchor={idx === 0 ? "start" : idx === coords.length - 1 ? "end" : "middle"}
                  className="fill-text-secondary text-[8.5px] font-bold tabular-nums"
                >
                  {c.elevationMeters}m
                </text>
              )}
              <title>{`${c.label}: ${c.elevationMeters}m`}</title>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-text-muted mt-0.5">
        <span className="truncate max-w-[45%]">{data[0].label}</span>
        <span className="truncate max-w-[45%] text-right">{data[data.length - 1].label}</span>
      </div>
    </div>
  );
}

