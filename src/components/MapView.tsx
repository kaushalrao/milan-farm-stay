"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

export interface MapStop {
  title?: string;
  category?: string;
  img?: string;
  drivingTime?: string;
  duration?: string;
  mapsUrl?: string;
  lat?: number;
  lng?: number;
  isFood?: boolean;
  stepNumber?: number;
  etaWindow?: string;
}

interface MapViewLabels {
  stops?: string;
  food?: string;
  stay?: string;
  resetView?: string;
  details?: string;
  openInMaps?: string;
  expandMap?: string;
}

interface MapViewProps {
  stops: MapStop[];
  mode?: "inline" | "modal";
  activeStopIndex?: number | null;
  focusTrigger?: number;
  onSelectStop?: (index: number) => void;
  onOpenDetails?: (index: number) => void;
  onExpandFullScreen?: () => void;
  labels?: MapViewLabels;
}

const STAY_COORDS: [number, number] = [13.1524102, 75.6523835];

function isFoodStop(stop: MapStop): boolean {
  if (typeof stop.isFood === "boolean") return stop.isFood;
  const cat = (stop.category || "").toLowerCase();
  return (
    cat.includes("veg") ||
    cat.includes("cuisine") ||
    cat.includes("food") ||
    cat.includes("restaurant") ||
    cat.includes("cafe")
  );
}

function isValidCoord(val: unknown): val is number {
  return typeof val === "number" && Number.isFinite(val);
}

// Handles bounds fitting, focus panning, and ResizeObserver invalidateSize when layout changes
function MapController({
  stops,
  activeStopIndex,
  focusTrigger,
  resetTrigger,
  markerRefs,
  openPopupOnFocus,
}: {
  stops: MapStop[];
  activeStopIndex?: number | null;
  focusTrigger: number;
  resetTrigger: number;
  markerRefs: React.MutableRefObject<(L.Marker | null)[]>;
  openPopupOnFocus: boolean;
}) {
  const map = useMap();
  const hasInitializedRef = useRef(false);
  const lastFocusTriggerRef = useRef(0);
  const lastResetTriggerRef = useRef(0);
  const lastStopsRef = useRef(stops);

  const runInitialPositioning = React.useCallback(() => {
    map.invalidateSize(false);
    const size = map.getSize();
    if (size.x <= 0 || size.y <= 0) return false;

    const target = activeStopIndex != null ? stops[activeStopIndex] : undefined;
    if (focusTrigger > 0 && target && isValidCoord(target.lat) && isValidCoord(target.lng)) {
      map.setView([target.lat, target.lng], 13, { animate: false });
      lastFocusTriggerRef.current = focusTrigger;
      if (openPopupOnFocus) {
        const marker = markerRefs.current[activeStopIndex!];
        if (marker) {
          setTimeout(() => marker.openPopup(), 150);
        }
      }
      hasInitializedRef.current = true;
      return true;
    }

    const points: [number, number][] = stops
      .filter(
        (s): s is MapStop & { lat: number; lng: number } =>
          isValidCoord(s.lat) && isValidCoord(s.lng)
      )
      .map((s) => [s.lat, s.lng]);
    points.push(STAY_COORDS);

    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [44, 44], animate: false });
      }
    }
    hasInitializedRef.current = true;
    return true;
  }, [map, stops, activeStopIndex, focusTrigger, markerRefs, openPopupOnFocus]);

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize(false);
      if (!hasInitializedRef.current) {
        runInitialPositioning();
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, runInitialPositioning]);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      runInitialPositioning();
      lastStopsRef.current = stops;
      lastResetTriggerRef.current = resetTrigger;
      return;
    }

    const stopsChanged = lastStopsRef.current !== stops;
    const resetChanged = lastResetTriggerRef.current !== resetTrigger;
    lastStopsRef.current = stops;
    lastResetTriggerRef.current = resetTrigger;

    if (!stopsChanged && !resetChanged) return;

    map.invalidateSize(false);
    const size = map.getSize();
    if (size.x <= 0 || size.y <= 0) return;

    const points: [number, number][] = stops
      .filter(
        (s): s is MapStop & { lat: number; lng: number } =>
          isValidCoord(s.lat) && isValidCoord(s.lng)
      )
      .map((s) => [s.lat, s.lng]);
    points.push(STAY_COORDS);

    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      if (bounds.isValid()) {
        map.stop();
        map.fitBounds(bounds, { padding: [44, 44], animate: true, duration: 0.6 });
      }
    }
  }, [stops, resetTrigger, map, runInitialPositioning]);

  useEffect(() => {
    if (!hasInitializedRef.current) return;
    if (focusTrigger === 0 || focusTrigger === lastFocusTriggerRef.current || activeStopIndex == null) {
      return;
    }
    lastFocusTriggerRef.current = focusTrigger;

    const target = stops[activeStopIndex];
    if (!target || !isValidCoord(target.lat) || !isValidCoord(target.lng)) return;

    map.invalidateSize(false);
    const size = map.getSize();
    const currentZoom = map.getZoom();
    const targetZoom = Number.isFinite(currentZoom) ? Math.max(currentZoom, 13) : 13;

    if (size.x <= 0 || size.y <= 0) {
      map.setView([target.lat, target.lng], targetZoom, { animate: false });
    } else {
      map.stop();
      map.flyTo([target.lat, target.lng], targetZoom, { duration: 0.55 });
    }

    if (openPopupOnFocus) {
      const marker = markerRefs.current[activeStopIndex];
      if (marker) {
        setTimeout(() => marker.openPopup(), 250);
      }
    }
  }, [focusTrigger, activeStopIndex, stops, map, markerRefs, openPopupOnFocus]);

  return null;
}

export default function MapView({
  stops,
  mode = "inline",
  activeStopIndex = null,
  focusTrigger = 0,
  onSelectStop,
  onOpenDetails,
  onExpandFullScreen,
  labels,
}: MapViewProps) {
  const [mounted, setMounted] = useState(false);
  const [localFocusTrigger, setLocalFocusTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  const markerRefs = useRef<(L.Marker | null)[]>([]);
  const previewRefs = useRef<(HTMLElement | null)[]>([]);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const isModal = mode === "modal";

  const uiLabels = {
    stops: labels?.stops || "Stops",
    food: labels?.food || "Food",
    stay: labels?.stay || "Stay",
    resetView: labels?.resetView || "Reset View",
    details: labels?.details || "Details",
    openInMaps: labels?.openInMaps || "Maps",
    expandMap: labels?.expandMap || "Full Screen",
  };

  useEffect(() => {
    const timeout = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timeout);
  }, []);

  const validStops = useMemo(
    () =>
      stops.filter(
        (s): s is MapStop & { lat: number; lng: number } =>
          isValidCoord(s.lat) && isValidCoord(s.lng)
      ),
    [stops]
  );

  useEffect(() => {
    if (!mounted || !isModal || activeStopIndex == null) return;
    const rafId = requestAnimationFrame(() => {
      const container = carouselRef.current;
      const card = previewRefs.current[activeStopIndex];
      if (!container || !card) return;

      const targetLeft = card.offsetLeft - (container.clientWidth - card.clientWidth) / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    });
    return () => cancelAnimationFrame(rafId);
  }, [mounted, isModal, activeStopIndex, focusTrigger]);

  if (!mounted) {
    return <div className="h-full w-full bg-soft-beige animate-pulse" />;
  }

  const routePositions = validStops
    .filter((s) => !isFoodStop(s))
    .map((s) => [s.lat, s.lng] as [number, number]);

  const createIcon = (stop: MapStop, idx: number, isActive: boolean) => {
    const food = isFoodStop(stop);
    const content = food
      ? `<i class="ph-bold ph-fork-knife" style="font-size: 14px;"></i>`
      : `${stop.stepNumber ?? idx + 1}`;
    const bgColor = food ? "#10b981" : "#ff5a5f";
    const scale = isActive ? "scale(1.2)" : "scale(1)";
    const halo = isActive
      ? "0 0 0 4px rgba(255,90,95,0.35), 0 4px 10px rgba(0,0,0,0.4)"
      : "0 4px 6px rgba(0,0,0,0.3)";

    return L.divIcon({
      className: "custom-leaflet-icon",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
      html: `<div style="background-color: ${bgColor}; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; font-family: sans-serif; box-shadow: ${halo}; border: 2px solid white; transform: ${scale}; transition: transform 0.2s ease;">${content}</div>`,
    });
  };

  const handleMarkerClick = (idx: number) => {
    onSelectStop?.(idx);
  };

  const handlePreviewTap = (idx: number) => {
    onSelectStop?.(idx);
    setLocalFocusTrigger((prev) => prev + 1);
  };

  const combinedFocusTrigger = focusTrigger + localFocusTrigger;

  return (
    <div className="flex flex-col h-full w-full bg-soft-beige overflow-hidden relative">
      {/* Interactive Map Canvas */}
      <div className="relative flex-1 min-h-0 w-full">
        {/* Top-Right Map Legend, Reset View & Expand Controls */}
        <div className="absolute top-3 right-3 z-[500] flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100%-64px)] pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-full bg-warm-white/95 dark:bg-[#1A1A1A]/90 backdrop-blur-md border border-border/70 dark:border-white/15 text-[10px] font-bold text-dark dark:text-white shadow-sm">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#ff5a5f]"></span>
              <span>{uiLabels.stops}</span>
            </span>
            {validStops.some(isFoodStop) && (
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
                <span>{uiLabels.food}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#2C4A3B]"></span>
              <span>{uiLabels.stay}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setResetTrigger((prev) => prev + 1)}
            className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-warm-white/95 dark:bg-[#1A1A1A]/90 backdrop-blur-md border border-border/70 dark:border-white/15 text-[10px] font-bold text-dark dark:text-white shadow-sm hover:bg-soft-beige dark:hover:bg-white/10 transition-colors cursor-pointer"
            title={uiLabels.resetView}
          >
            <i className="ph-bold ph-arrows-in-simple text-[11px]" aria-hidden="true"></i>
            <span>{uiLabels.resetView}</span>
          </button>

          {!isModal && onExpandFullScreen && (
            <button
              type="button"
              onClick={onExpandFullScreen}
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-warm-white/95 dark:bg-[#1A1A1A]/90 backdrop-blur-md border border-border/70 dark:border-white/15 text-[10px] font-bold text-dark dark:text-white shadow-sm hover:bg-soft-beige dark:hover:bg-white/10 transition-colors cursor-pointer"
              title={uiLabels.expandMap}
              aria-label={uiLabels.expandMap}
            >
              <i className="ph-bold ph-arrows-out text-[11px]" aria-hidden="true"></i>
              <span>{uiLabels.expandMap}</span>
            </button>
          )}
        </div>

        <MapContainer
          center={routePositions[0] || [13.3, 75.7]}
          zoom={10}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={isModal}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />

          <MapController
            stops={validStops}
            activeStopIndex={activeStopIndex}
            focusTrigger={combinedFocusTrigger}
            resetTrigger={resetTrigger}
            markerRefs={markerRefs}
            openPopupOnFocus={!isModal}
          />

          {/* Milan Farm Stay Home Marker */}
          <Marker
            position={STAY_COORDS}
            icon={L.divIcon({
              className: "custom-leaflet-icon",
              iconSize: [32, 32],
              iconAnchor: [16, 16],
              popupAnchor: [0, -16],
              html: `<div style="background-color: #2C4A3B; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 8px rgba(0,0,0,0.4); border: 2px solid white;"><i class="ph-fill ph-house"></i></div>`,
            })}
          >
            <Popup className="custom-popup" closeButton={false} minWidth={200} maxWidth={200}>
              <div className="flex flex-col w-[200px]">
                <div className="p-3 text-center">
                  <div className="w-9 h-9 bg-green-50 dark:bg-white/5 text-green-700 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-1.5 border border-green-100 dark:border-white/10">
                    <i className="ph-fill ph-house text-lg" aria-hidden="true"></i>
                  </div>
                  <h3 className="font-serif font-bold text-dark dark:text-white text-[15px] leading-tight mb-1">
                    Milan Farm Stays
                  </h3>
                  <p className="text-[11px] text-text-muted mb-2.5">Your beautiful home base.</p>
                  <a
                    href="https://maps.app.goo.gl/zvLZC6bhSsjBys9p7"
                    target="_blank"
                    rel="noreferrer"
                    className="map-cta-secondary flex items-center justify-center w-full bg-cream dark:bg-white/5 text-dark! dark:text-white! dark:border dark:border-white/10 py-1.5 rounded-xl text-xs font-bold transition-colors hover:bg-soft-beige dark:hover:bg-white/10"
                  >
                    {uiLabels.openInMaps}
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>

          {/* Connecting Route */}
          {routePositions.length > 1 && (
            <Polyline
              positions={routePositions}
              color="#ff5a5f"
              weight={4}
              opacity={0.8}
              dashArray="10, 10"
            />
          )}

          {/* Stop Markers */}
          {validStops.map((stop, idx) => (
            <Marker
              key={`${stop.title || "stop"}-${idx}`}
              position={[stop.lat, stop.lng]}
              icon={createIcon(stop, idx, activeStopIndex === idx)}
              ref={(el) => {
                markerRefs.current[idx] = el;
              }}
              eventHandlers={{
                click: () => handleMarkerClick(idx),
              }}
            >
              {/* In modal mode, the grounded bottom carousel displays rich details cleanly without covering the map */}
              {!isModal && (
                <Popup className="custom-popup" closeButton={false} minWidth={220} maxWidth={220}>
                  <div className="flex flex-col w-[220px]">
                    {stop.img && (
                      <div className="w-full h-[84px] relative">
                        <img
                          src={stop.img}
                          alt={stop.title || ""}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover rounded-t-[15px]"
                        />
                        {stop.category && (
                          <span className="absolute top-2 left-2 bg-warm-white/95 dark:bg-[#1A1A1A]/90 backdrop-blur-md px-1.5 py-0.5 rounded flex items-center text-[9px] font-bold uppercase text-dark dark:text-white dark:border dark:border-white/10 shadow-sm">
                            {stop.category}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-2.5">
                      <h3 className="font-serif font-bold text-dark dark:text-white text-[14px] leading-tight mb-1.5 line-clamp-2">
                        {!isFoodStop(stop) && (
                          <span className="text-airbnb-coral mr-1.5">
                            #{stop.stepNumber ?? idx + 1}
                          </span>
                        )}
                        {stop.title}
                      </h3>
                      <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[10.5px] text-text-muted font-medium mb-2.5">
                        {stop.etaWindow && (
                          <span className="flex items-center gap-1 font-bold text-dark dark:text-white">
                            <i className="ph-fill ph-clock-countdown text-airbnb-coral" aria-hidden="true"></i> {stop.etaWindow}
                          </span>
                        )}
                        {stop.drivingTime && stop.drivingTime !== "N/A" && (
                          <span className="flex items-center gap-1 text-airbnb-coral">
                            <i className="ph-bold ph-car" aria-hidden="true"></i> {stop.drivingTime}
                          </span>
                        )}
                        {stop.duration && stop.duration !== "N/A" && (
                          <span className="flex items-center gap-1">
                            <i className="ph-bold ph-clock" aria-hidden="true"></i> {stop.duration}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {onOpenDetails && (
                          <button
                            type="button"
                            onClick={() => onOpenDetails(idx)}
                            className="flex-1 flex items-center justify-center bg-soft-beige/70 dark:bg-white/10 text-dark dark:text-white py-1.5 rounded-xl text-[11px] font-bold transition-colors hover:bg-soft-beige dark:hover:bg-white/15 cursor-pointer"
                          >
                            {uiLabels.details}
                          </button>
                        )}
                        {stop.mapsUrl && (
                          <a
                            href={stop.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="map-cta-primary flex-1 flex items-center justify-center bg-airbnb-coral text-white! py-1.5 rounded-xl text-[11px] font-bold transition-colors hover:bg-rose-600"
                          >
                            {uiLabels.openInMaps}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </Popup>
              )}
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Grounded Bottom Stop Carousel in Full-Screen Modal (Zero Overlap with Map Pins or Nav) */}
      {isModal && validStops.length > 0 && (
        <div
          className="shrink-0 bg-warm-white dark:bg-[#1A1A1A] border-t border-border/70 dark:border-white/10 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          aria-label="Itinerary stops carousel"
        >
          <div
            ref={carouselRef}
            className="flex gap-2.5 overflow-x-auto overscroll-x-contain px-3.5 py-1.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {validStops.map((stop, idx) => {
              const food = isFoodStop(stop);
              const isSelected = activeStopIndex === idx;
              return (
                <article
                  key={`modal-preview-${stop.title || idx}`}
                  ref={(el) => {
                    previewRefs.current[idx] = el;
                  }}
                  className={`relative shrink-0 w-[268px] sm:w-[290px] rounded-2xl bg-cream/70 dark:bg-white/[0.04] border p-2.5 flex items-center gap-2.5 transition-[border-color,box-shadow] duration-150 has-[button.preview-focus-btn:focus-visible]:outline-2 has-[button.preview-focus-btn:focus-visible]:outline-airbnb-coral ${
                    isSelected
                      ? "border-airbnb-coral ring-2 ring-airbnb-coral/30 bg-warm-white dark:bg-[#242424]"
                      : "border-border/70 dark:border-white/15"
                  }`}
                >
                  <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-soft-beige">
                    {stop.img && (
                      <img
                        src={stop.img}
                        alt={stop.title || ""}
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span
                      className={`absolute top-1 left-1 w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shadow-xs border border-white ${
                        food ? "bg-emerald-500" : "bg-airbnb-coral"
                      }`}
                    >
                      {food ? (
                        <i className="ph-bold ph-fork-knife text-[10px]" aria-hidden="true"></i>
                      ) : (
                        stop.stepNumber ?? idx + 1
                      )}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => handlePreviewTap(idx)}
                      className="preview-focus-btn block w-full text-left font-serif text-[13.5px] font-bold text-dark dark:text-white leading-tight truncate cursor-pointer focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:rounded-2xl"
                    >
                      {stop.title}
                    </button>
                    <div className="text-[11px] text-text-muted truncate mt-0.5">
                      {stop.etaWindow
                        ? `${stop.etaWindow}${stop.drivingTime ? ` • ${stop.drivingTime}` : ""}`
                        : stop.drivingTime && stop.drivingTime !== "N/A"
                          ? stop.drivingTime
                          : stop.category || ""}
                    </div>
                    <div className="relative z-10 flex items-center gap-1.5 mt-1.5">
                      {onOpenDetails && (
                        <button
                          type="button"
                          onClick={() => onOpenDetails(idx)}
                          className="px-2.5 py-1 rounded-lg bg-warm-white dark:bg-white/10 text-[10.5px] font-bold text-dark dark:text-white border border-border/70 dark:border-white/15 cursor-pointer hover:bg-soft-beige transition-colors"
                        >
                          {uiLabels.details}
                        </button>
                      )}
                      {stop.mapsUrl && (
                        <a
                          href={stop.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="map-cta-primary px-2.5 py-1 rounded-lg bg-airbnb-coral text-white! text-[10.5px] font-bold hover:bg-rose-600 transition-colors"
                        >
                          {uiLabels.openInMaps}
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
