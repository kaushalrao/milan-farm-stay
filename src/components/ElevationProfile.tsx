"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Mountain, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { fetchRouteElevations, type ElevationPoint } from "@/utils/weather";

interface ElevationProfileProps {
  points: ReadonlyArray<{ label: string; lat: number; lng: number }>;
  isOpen: boolean;
}

export type ElevationLoadStatus = "idle" | "loading" | "ready" | "error";

interface ElevationFetchState {
  key: string;
  data: ElevationPoint[] | null;
  status: "ready" | "error";
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

/**
 * Builds a smooth Catmull-Rom cubic Bezier SVG path passing through every stop node,
 * clamping control-point Y coordinates so the curve never overshoots the chart bounds.
 */
function buildSmoothPath(
  coords: ReadonlyArray<{ x: number; y: number }>,
  minY: number,
  maxY: number
): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;

  const segments: string[] = [`M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`];

  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] ?? coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] ?? coords[i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6, minY, maxY);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6, minY, maxY);

    segments.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    );
  }

  return segments.join(" ");
}

export function useRouteElevations(
  points: ReadonlyArray<{ label: string; lat: number; lng: number }>,
  enabled: boolean
): { data: ElevationPoint[] | null; status: ElevationLoadStatus; retry: () => void } {
  const [retryCount, setRetryCount] = useState(0);
  const [fetchState, setFetchState] = useState<ElevationFetchState | null>(null);

  const pointsKey = useMemo(
    () => points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join("|"),
    [points]
  );
  const requestKey = `${pointsKey}#${retryCount}`;

  useEffect(() => {
    if (!enabled || points.length === 0) return;

    const controller = new AbortController();
    fetchRouteElevations(points, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res && res.length >= 2) {
          setFetchState({ key: requestKey, data: res, status: "ready" });
        } else {
          setFetchState({ key: requestKey, data: null, status: "error" });
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFetchState({ key: requestKey, data: null, status: "error" });
      });

    return () => controller.abort();
  }, [enabled, points, requestKey]);

  const retry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  if (!enabled || points.length === 0) {
    return { data: null, status: "idle", retry };
  }

  if (fetchState && fetchState.key === requestKey) {
    return { data: fetchState.data, status: fetchState.status, retry };
  }

  return { data: null, status: "loading", retry };
}

export default function ElevationProfile({ points, isOpen }: ElevationProfileProps) {
  const t = useTranslations("ItineraryTimeline");
  const { data, status, retry } = useRouteElevations(points, isOpen);
  const [selection, setSelection] = useState<{ dataKey: string; idx: number } | null>(null);

  const dataKey = useMemo(
    () => (data ? data.map((d) => `${d.label}:${d.elevationMeters}`).join("|") : ""),
    [data]
  );

  if (!isOpen) return null;

  if (status === "loading" || status === "idle") {
    return (
      <div
        className="mt-2.5 pt-2.5 border-t border-border/70 w-full"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary inline-flex items-center gap-1.5">
            <Mountain className="w-3.5 h-3.5 text-airbnb-coral animate-pulse" aria-hidden="true" />
            {t("elevationLoading")}
          </span>
          <span className="h-3 w-16 rounded-full bg-soft-beige animate-pulse" aria-hidden="true" />
        </div>
        <div className="h-[80px] w-full rounded-xl bg-soft-beige/80 border border-border/50 animate-pulse" />
        <div className="h-9 w-full rounded-xl bg-soft-beige/80 border border-border/50 mt-2 animate-pulse" />
      </div>
    );
  }

  if (status === "error" || !data || data.length < 2) {
    return (
      <div className="mt-2.5 pt-2.5 border-t border-border/70 w-full flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-text-muted">
          <Mountain className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
          <span>{t("elevationUnavailable")}</span>
        </span>
        <button
          type="button"
          onClick={retry}
          className="inline-flex items-center gap-1.5 px-3 min-h-[32px] rounded-full text-[11px] font-semibold bg-soft-beige text-dark hover:bg-muted border border-border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
        >
          <RotateCw className="w-3 h-3" aria-hidden="true" />
          <span>{t("elevationRetry")}</span>
        </button>
      </div>
    );
  }

  const elevations = data.map((d) => d.elevationMeters);
  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);
  const span = Math.max(100, maxElev - minElev);
  const peakIdx = elevations.indexOf(maxElev);

  const width = 320;
  const height = 80;
  const padX = 16;
  const padTop = 22;
  const padBottom = 8;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;
  const baselineY = height - padBottom;

  const coords = data.map((d, idx) => {
    const x = padX + (idx / (data.length - 1)) * usableW;
    const y = padTop + usableH - ((d.elevationMeters - minElev) / span) * usableH;
    return { x, y, ...d };
  });

  const activeIdx =
    selection && selection.dataKey === dataKey && selection.idx >= 0 && selection.idx < coords.length
      ? selection.idx
      : peakIdx;

  const activeCoord = coords[activeIdx];
  const firstElev = coords[0].elevationMeters;
  const deltaElev = activeCoord.elevationMeters - firstElev;
  const deltaText = deltaElev > 0 ? `+${deltaElev}m` : `${deltaElev}m`;
  const activeLabel = activeCoord.label.trim() || t("fallbackStopLabel");

  const linePath = buildSmoothPath(coords, padTop, baselineY);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(
    1
  )} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

  const activeTextAnchor =
    activeIdx === 0 ? "start" : activeIdx === coords.length - 1 ? "end" : "middle";
  const activeLabelY = Math.max(10, activeCoord.y - 11);

  return (
    <div className="mt-2.5 pt-2.5 border-t border-border/70 w-full">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-1.5">
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary inline-flex items-center gap-1.5">
          <Mountain className="w-3.5 h-3.5 text-airbnb-coral shrink-0" aria-hidden="true" />
          {t("elevationProfileTitle")}
        </span>
        <span className="text-[10.5px] font-semibold text-text-muted tabular-nums shrink-0">
          {minElev}m – {maxElev}m
        </span>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[80px] overflow-visible block"
          role="img"
          aria-label={t("elevationAriaLabel", { min: minElev, max: maxElev })}
        >
          <defs>
            <linearGradient id="milan-elev-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--app-accent-rgb))" stopOpacity="0.26" />
              <stop offset="100%" stopColor="rgb(var(--app-accent-rgb))" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal min/max reference lines */}
          <line
            x1={padX}
            x2={width - padX}
            y1={padTop}
            y2={padTop}
            stroke="var(--app-border-subtle)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1={padX}
            x2={width - padX}
            y1={baselineY}
            y2={baselineY}
            stroke="var(--app-border-subtle)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          <path d={areaPath} fill="url(#milan-elev-fill)" />
          <path
            d={linePath}
            fill="none"
            stroke="rgb(var(--app-accent-rgb))"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vertical dashed guide from active stop down to baseline */}
          <line
            x1={activeCoord.x}
            x2={activeCoord.x}
            y1={activeCoord.y}
            y2={baselineY}
            stroke="var(--app-border-strong)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {coords.map((c, idx) => {
            const isPeak = idx === peakIdx;
            const isActive = idx === activeIdx;
            return (
              <g key={`${c.label}-${idx}`}>
                {isActive && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={8}
                    fill="rgb(var(--app-accent-rgb))"
                    fillOpacity={0.18}
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isActive ? 4.5 : isPeak ? 3.5 : 2.5}
                  fill={
                    isActive || isPeak
                      ? "rgb(var(--app-accent-rgb))"
                      : "var(--app-bg-surface)"
                  }
                  stroke={
                    isActive || isPeak
                      ? "var(--app-bg-surface)"
                      : "rgb(var(--app-accent-rgb))"
                  }
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* De-cluttered inline elevation label for active stop only */}
          <text
            x={activeCoord.x}
            y={activeLabelY}
            textAnchor={activeTextAnchor}
            className="fill-dark text-[9px] font-bold tabular-nums"
          >
            {activeCoord.elevationMeters}m
          </text>
        </svg>

        {/* Touch-first 44x44px hit-target overlays per stop */}
        {coords.map((c, idx) => {
          const isActive = idx === activeIdx;
          const stopLabel = c.label.trim() || t("fallbackStopLabel");
          return (
            <button
              key={`hit-${c.label}-${idx}`}
              type="button"
              onClick={() => setSelection({ dataKey, idx })}
              aria-pressed={isActive}
              aria-label={`${stopLabel}: ${c.elevationMeters}m`}
              style={{
                left: `${(c.x / width) * 100}%`,
                top: `${(c.y / height) * 100}%`,
              }}
              className="absolute w-11 h-11 -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral"
            />
          );
        })}
      </div>

      {/* Selected Stop Strip */}
      <div className="bg-soft-beige border border-border rounded-xl px-3 py-2 mt-1.5 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-warm-white border border-border text-[10px] font-bold text-text-secondary tabular-nums shrink-0">
            {activeIdx + 1}/{coords.length}
          </span>
          <span className="text-[12px] font-semibold text-dark leading-snug break-words">
            {activeLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 ml-auto tabular-nums">
          {activeIdx === peakIdx && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wide bg-warning-soft text-warning border border-warning-border shrink-0">
              {t("elevationPeakBadge")}
            </span>
          )}
          <span className="text-[12.5px] font-bold text-dark">
            {activeCoord.elevationMeters}m
          </span>
          {activeIdx > 0 && (
            <span className="text-[10.5px] font-semibold text-text-muted">
              {deltaText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
