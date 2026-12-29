"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
  Tooltip,
  Circle,
  ScaleControl,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Sunset, Map as MapIcon, Mountain, Satellite, Plus, Minus, MinusCircle, X } from "lucide-react";
import GoogleMapsIcon from "./GoogleMapsIcon";
import AppLogoLoader from "./ui/AppLogoLoader";
import { EXTERNAL_LINKS, MAP_CONFIG } from "@/config/site";
import {
  fetchChikmagalurForecast,
  getWeatherDetails,
  type ChikmagalurForecast,
} from "@/utils/weather";
import {
  fetchOsrmRoute,
  getCachedOsrmRoute,
  toWaypointKey,
} from "@/utils/routing";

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
  stopIndex?: number;
  isSkipped?: boolean;
  canSkip?: boolean;
  disableSkip?: boolean;
}

export type MapLayerId = "street" | "terrain" | "satellite";

interface MapViewLabels {
  stops?: string;
  food?: string;
  stay?: string;
  resetView?: string;
  details?: string;
  openInMaps?: string;
  expandMap?: string;
  layerStreet?: string;
  layerTerrain?: string;
  layerSatellite?: string;
  myLocation?: string;
  locationUnavailable?: string;
  focusStay?: string;
  fullRoute?: string;
  skip?: string;
  include?: string;
  skipped?: string;
  skipStopHint?: string;
  keepOneStopHint?: string;
  includeStopHint?: string;
}

interface MapViewProps {
  stops: MapStop[];
  mode?: "inline" | "modal";
  isTrekDay?: boolean;
  startFromStay?: boolean;
  fullRouteUrl?: string;
  activeStopIndex?: number | null;
  focusTrigger?: number;
  onSelectStop?: (index: number) => void;
  onOpenDetails?: (index: number) => void;
  onToggleSkip?: (stopIndex: number) => void;
  onExpandFullScreen?: () => void;
  onResetView?: () => void;
  labels?: MapViewLabels;
}

interface UserLocationState {
  lat: number;
  lng: number;
  accuracy: number;
}

const STAY_COORDS: [number, number] = MAP_CONFIG.stayCoords;
const NH75_KUNIGAL_HASSAN_VIA: [number, number][] = MAP_CONFIG.nh75ViaCoords;

// Static Leaflet icons created once at module scope instead of on every render
const STAY_MARKER_ICON = L.divIcon({
  className: "custom-leaflet-icon",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
  html: `<div style="background-color: #244234; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 8px rgba(0,0,0,0.4); border: 2px solid white;"><i class="ph-fill ph-house"></i></div>`,
});

const USER_LOCATION_ICON = L.divIcon({
  className: "custom-leaflet-icon",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: `<div style="background-color: #0369A1; width: 18px; height: 18px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 0 4px rgba(3,105,161,0.28), 0 2px 6px rgba(0,0,0,0.35);"></div>`,
});

const iconCache = new Map<string, L.DivIcon>();

function createIcon(stop: MapStop, idx: number, isActive: boolean): L.DivIcon {
  const food = isFoodStop(stop);
  const content = food
    ? `<i class="ph-bold ph-fork-knife" style="font-size: 14px;"></i>`
    : `${stop.stepNumber ?? idx + 1}`;
  const bgColor = food ? "#157347" : isActive ? "#CC333C" : "#1E1D1A";
  const cacheKey = `${bgColor}-${isActive}-${content}`;
  const cached = iconCache.get(cacheKey);
  if (cached) return cached;

  const scale = isActive ? "scale(1.2)" : "scale(1)";
  const halo = isActive
    ? food
      ? "0 0 0 4px rgba(21,115,71,0.32), 0 4px 10px rgba(0,0,0,0.4)"
      : "0 0 0 4px rgba(204,51,60,0.32), 0 4px 10px rgba(0,0,0,0.4)"
    : "0 3px 6px rgba(0,0,0,0.3)";

  const icon = L.divIcon({
    className: "custom-leaflet-icon",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `<div style="background-color: ${bgColor}; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; font-family: sans-serif; box-shadow: ${halo}; border: 2px solid white; transform: ${scale}; transition: transform 0.2s ease;">${content}</div>`,
  });
  iconCache.set(cacheKey, icon);
  return icon;
}

const GOOGLE_BLUE_CASING = "#185ABC";
const GOOGLE_BLUE_FILL = "#4285F4";
const GOOGLE_BLUE_SOLID = "#1A73E8";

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

function getTileConfig(layer: MapLayerId) {
  if (layer === "terrain") {
    return {
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      maxZoom: 17,
      attribution:
        'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://viewfinderpanoramas.org">SRTM</a> | Style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    };
  }
  if (layer === "satellite") {
    return {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      maxZoom: 18,
      attribution:
        "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    };
  }
  return {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  };
}

// Handles bounds fitting, focus panning, GPS locate, Stay focus, and ResizeObserver invalidateSize
function MapZoomControl() {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  const minZoom = map.getMinZoom();
  const maxZoom = map.getMaxZoom();

  useEffect(() => {
    const onZoom = () => setZoom(map.getZoom());
    map.on("zoomend", onZoom);
    return () => {
      map.off("zoomend", onZoom);
    };
  }, [map]);

  return (
    <div
      className="absolute top-2.5 left-2.5 z-[500] inline-flex flex-col items-center p-0.5 rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 shadow-sm pointer-events-auto"
      role="group"
      aria-label="Map zoom controls"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => map.zoomIn()}
        disabled={zoom >= maxZoom}
        aria-label="Zoom in"
        title="Zoom in"
        className="w-7 h-7 rounded-full flex items-center justify-center text-dark hover:bg-soft-beige active:scale-95 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <div className="w-4 h-px bg-border/80 my-0.5" aria-hidden="true" />
      <button
        type="button"
        onClick={() => map.zoomOut()}
        disabled={zoom <= minZoom}
        aria-label="Zoom out"
        title="Zoom out"
        className="w-7 h-7 rounded-full flex items-center justify-center text-dark hover:bg-soft-beige active:scale-95 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral"
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function MapController({
  stops,
  routePositions,
  activeStopIndex,
  focusTrigger,
  resetTrigger,
  locateTrigger,
  stayTrigger,
  markerRefs,
  openPopupOnFocus,
  onLocationFound,
  onLocationError,
}: {
  stops: MapStop[];
  routePositions: [number, number][];
  activeStopIndex?: number | null;
  focusTrigger: number;
  resetTrigger: number;
  locateTrigger: number;
  stayTrigger: number;
  markerRefs: React.MutableRefObject<(L.Marker | null)[]>;
  openPopupOnFocus: boolean;
  onLocationFound: (loc: UserLocationState) => void;
  onLocationError: () => void;
}) {
  const map = useMap();
  const hasInitializedRef = useRef(false);
  const lastFocusTriggerRef = useRef(0);
  const lastResetTriggerRef = useRef(0);
  const lastLocateTriggerRef = useRef(0);
  const lastStayTriggerRef = useRef(0);
  const lastStopsRef = useRef(stops);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    };
  }, []);

  const fitFullPictureBounds = React.useCallback(
    (animate: boolean) => {
      const points: [number, number][] = stops
        .filter(
          (s): s is MapStop & { lat: number; lng: number } =>
            !s.isSkipped && isValidCoord(s.lat) && isValidCoord(s.lng)
        )
        .map((s) => [s.lat, s.lng]);
      for (const pt of routePositions) {
        points.push(pt);
      }
      points.push(STAY_COORDS);

      if (points.length > 0) {
        const bounds = L.latLngBounds(points);
        if (bounds.isValid()) {
          map.stop();
          map.fitBounds(bounds, {
            paddingTopLeft: [32, 56],
            paddingBottomRight: [32, 72],
            animate,
            ...(animate ? { duration: 0.6 } : {}),
          });
        }
      }
    },
    [map, stops, routePositions]
  );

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
          if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
          popupTimerRef.current = setTimeout(() => marker.openPopup(), 150);
        }
      }
      hasInitializedRef.current = true;
      return true;
    }

    fitFullPictureBounds(false);
    hasInitializedRef.current = true;
    return true;
  }, [map, stops, activeStopIndex, focusTrigger, markerRefs, openPopupOnFocus, fitFullPictureBounds]);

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
    const handleFound = (e: L.LocationEvent) => {
      onLocationFound({
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        accuracy: Math.min(e.accuracy || 50, 1500),
      });
    };
    const handleError = () => {
      onLocationError();
    };

    map.on("locationfound", handleFound);
    map.on("locationerror", handleError);
    return () => {
      map.off("locationfound", handleFound);
      map.off("locationerror", handleError);
    };
  }, [map, onLocationFound, onLocationError]);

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

    map.closePopup();
    fitFullPictureBounds(true);
  }, [stops, resetTrigger, map, runInitialPositioning, fitFullPictureBounds]);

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
        if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
        popupTimerRef.current = setTimeout(() => marker.openPopup(), 250);
      }
    }
    return () => {
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    };
  }, [focusTrigger, activeStopIndex, stops, map, markerRefs, openPopupOnFocus]);

  useEffect(() => {
    if (locateTrigger === 0 || locateTrigger === lastLocateTriggerRef.current) return;
    lastLocateTriggerRef.current = locateTrigger;
    map.locate({ setView: true, maxZoom: 14, enableHighAccuracy: true });
  }, [locateTrigger, map]);

  useEffect(() => {
    if (stayTrigger === 0 || stayTrigger === lastStayTriggerRef.current) return;
    lastStayTriggerRef.current = stayTrigger;
    map.stop();
    map.flyTo(STAY_COORDS, 13, { duration: 0.6 });
  }, [stayTrigger, map]);

  return null;
}

export default function MapView({
  stops,
  mode = "inline",
  isTrekDay = false,
  startFromStay = false,
  fullRouteUrl,
  activeStopIndex = null,
  focusTrigger = 0,
  onSelectStop,
  onOpenDetails,
  onToggleSkip,
  onExpandFullScreen,
  onResetView,
  labels,
}: MapViewProps) {
  const tWeather = useTranslations("WeatherWidget");
  const [mounted, setMounted] = useState(false);
  const [mapLayer, setMapLayer] = useState<MapLayerId>(isTrekDay ? "terrain" : "street");
  const [localFocusTrigger, setLocalFocusTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [locateTrigger, setLocateTrigger] = useState(0);
  const [stayTrigger, setStayTrigger] = useState(0);
  const [isLocating, setIsLocating] = useState(false);
  const [forecast, setForecast] = useState<ChikmagalurForecast | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchChikmagalurForecast(controller.signal)
      .then((data) => {
        if (data) setForecast(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const [userLocation, setUserLocation] = useState<UserLocationState | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [osrmRoute, setOsrmRoute] = useState<{ key: string; coords: [number, number][] } | null>(null);
  const [osrmTrekRoutes, setOsrmTrekRoutes] = useState<Record<string, [number, number][]>>({});
  const [isSwitchingRoute, setIsSwitchingRoute] = useState(false);

  const markerRefs = useRef<(L.Marker | null)[]>([]);
  const previewRefs = useRef<(HTMLElement | null)[]>([]);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const prevRouteKeyRef = useRef<string | null>(null);
  const prevActiveStopIndexRef = useRef<number | null>(activeStopIndex);
  const locationErrorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (locationErrorTimerRef.current) clearTimeout(locationErrorTimerRef.current);
    };
  }, []);

  const isModal = mode === "modal";

  const uiLabels = {
    stops: labels?.stops || "Stops",
    food: labels?.food || "Food",
    stay: labels?.stay || "Stay",
    resetView: labels?.resetView || "Reset View",
    details: labels?.details || "Details",
    openInMaps: labels?.openInMaps || "Maps",
    expandMap: labels?.expandMap || "Full Screen",
    layerStreet: labels?.layerStreet || "Street",
    layerTerrain: labels?.layerTerrain || "Terrain",
    layerSatellite: labels?.layerSatellite || "Satellite",
    myLocation: labels?.myLocation || "My Location",
    locationUnavailable: labels?.locationUnavailable || "Enable location access",
    focusStay: labels?.focusStay || "Stay",
    fullRoute: labels?.fullRoute || "Full Route",
    skip: labels?.skip || "Skip",
    include: labels?.include || "Include",
    skipped: labels?.skipped || "Skipped · Excluded from route",
    skipStopHint: labels?.skipStopHint || "Skip this stop",
    keepOneStopHint: labels?.keepOneStopHint || "Keep at least 1 stop in itinerary",
    includeStopHint: labels?.includeStopHint || "Include stop back in route",
  };

  useEffect(() => {
    const timeout = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timeout);
  }, []);

  // Auto-select Terrain for Day 5 treks and Street for Days 1-4 when day type changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setMapLayer(isTrekDay ? "terrain" : "street");
    }, 0);
    return () => clearTimeout(timer);
  }, [isTrekDay]);

  const validStops = useMemo(
    () =>
      stops.filter(
        (s): s is MapStop & { lat: number; lng: number } =>
          isValidCoord(s.lat) && isValidCoord(s.lng)
      ),
    [stops]
  );

  const stopPositions = useMemo(
    () =>
      validStops
        .filter((s) => !isFoodStop(s) && !s.isSkipped)
        .map((s) => [s.lat, s.lng] as [number, number]),
    [validStops]
  );

  const routePositions = useMemo(() => {
    if (startFromStay && !isTrekDay && stopPositions.length > 0) {
      return [STAY_COORDS, ...stopPositions];
    }
    if (
      !startFromStay &&
      !isTrekDay &&
      stopPositions.length >= 2 &&
      stopPositions[0][1] > 77.4 &&
      stopPositions[1][1] < 76.2
    ) {
      return [stopPositions[0], ...NH75_KUNIGAL_HASSAN_VIA, ...stopPositions.slice(1)];
    }
    return stopPositions;
  }, [startFromStay, isTrekDay, stopPositions]);

  const routeKey = useMemo(() => toWaypointKey(routePositions), [routePositions]);

  // Fetch road-following route geometry via OpenStreetMap OSRM (Days 1-4 circuit & Day 5 treks from Stay)
  useEffect(() => {
    const controller = new AbortController();
    const isRouteSwitch =
      prevRouteKeyRef.current !== null && prevRouteKeyRef.current !== routeKey;
    prevRouteKeyRef.current = routeKey;

    let startTimer: ReturnType<typeof setTimeout> | undefined;
    let minTimer: ReturnType<typeof setTimeout> | undefined;
    let maxTimer: ReturnType<typeof setTimeout> | undefined;
    let minElapsed = !isRouteSwitch;
    let fetchFinished = false;

    const tryClearLoader = () => {
      if (minElapsed && fetchFinished) {
        setIsSwitchingRoute(false);
      }
    };

    if (isRouteSwitch) {
      startTimer = setTimeout(() => setIsSwitchingRoute(true), 0);
      minTimer = setTimeout(() => {
        minElapsed = true;
        tryClearLoader();
      }, 320);
      maxTimer = setTimeout(() => {
        setIsSwitchingRoute(false);
      }, 1800);
    }

    const markFetchDone = () => {
      fetchFinished = true;
      tryClearLoader();
    };

    if (isTrekDay) {
      const trekWaypoints = stopPositions.map((pos) => [STAY_COORDS, pos] as [number, number][]);
      const uncached = trekWaypoints.filter((pts) => !getCachedOsrmRoute(pts));
      if (uncached.length === 0) {
        markFetchDone();
        return () => {
          controller.abort();
          if (startTimer) clearTimeout(startTimer);
          if (minTimer) clearTimeout(minTimer);
          if (maxTimer) clearTimeout(maxTimer);
        };
      }

      Promise.all(
        uncached.map(async (pts) => {
          const result = await fetchOsrmRoute(pts, controller.signal).catch(() => null);
          return result ? ([toWaypointKey(pts), result.coords] as const) : null;
        })
      )
        .then((results) => {
          const additions: Record<string, [number, number][]> = {};
          for (const item of results) {
            if (item) additions[item[0]] = item[1];
          }
          if (Object.keys(additions).length > 0) {
            setOsrmTrekRoutes((prev) => ({ ...prev, ...additions }));
          }
        })
        .finally(markFetchDone);

      return () => {
        controller.abort();
        if (startTimer) clearTimeout(startTimer);
        if (minTimer) clearTimeout(minTimer);
        if (maxTimer) clearTimeout(maxTimer);
      };
    }

    if (routePositions.length < 2 || getCachedOsrmRoute(routePositions)) {
      markFetchDone();
      return () => {
        controller.abort();
        if (startTimer) clearTimeout(startTimer);
        if (minTimer) clearTimeout(minTimer);
        if (maxTimer) clearTimeout(maxTimer);
      };
    }

    fetchOsrmRoute(routePositions, controller.signal)
      .then((result) => {
        if (result) {
          setOsrmRoute({ key: routeKey, coords: result.coords });
        }
      })
      .catch(() => {
        // Offline or rate-limited: straight dashed Polyline fallback renders automatically
      })
      .finally(markFetchDone);

    return () => {
      controller.abort();
      if (startTimer) clearTimeout(startTimer);
      if (minTimer) clearTimeout(minTimer);
      if (maxTimer) clearTimeout(maxTimer);
    };
  }, [isTrekDay, stopPositions, routePositions, routeKey]);

  useEffect(() => {
    const prevActive = prevActiveStopIndexRef.current;
    prevActiveStopIndexRef.current = activeStopIndex;
    if (!mounted || !isModal) return;
    if (activeStopIndex == null) {
      if (prevActive != null) {
        carouselRef.current?.scrollTo({ left: 0, behavior: "smooth" });
      }
      return;
    }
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

  const handleLocationFound = React.useCallback((loc: UserLocationState) => {
    setIsLocating(false);
    setLocationError(false);
    setUserLocation(loc);
  }, []);

  const handleLocationError = React.useCallback(() => {
    setIsLocating(false);
    setLocationError(true);
    if (locationErrorTimerRef.current) clearTimeout(locationErrorTimerRef.current);
    locationErrorTimerRef.current = setTimeout(() => setLocationError(false), 3500);
  }, []);

  if (!mounted) {
    return (
      <div className="h-full w-full bg-soft-beige flex items-center justify-center">
        <AppLogoLoader size="md" label="Loading Map..." />
      </div>
    );
  }

  const cachedRoadCoords = getCachedOsrmRoute(routePositions)?.coords;
  const activeRoadCoords =
    cachedRoadCoords || (osrmRoute?.key === routeKey ? osrmRoute.coords : null);
  const hasOsrmRoute = !isTrekDay && Boolean(activeRoadCoords && activeRoadCoords.length > 1);
  const tileConfig = getTileConfig(mapLayer);

  const handleMarkerClick = (idx: number) => {
    onSelectStop?.(idx);
  };

  const handlePreviewTap = (idx: number) => {
    onSelectStop?.(idx);
    setLocalFocusTrigger((prev) => prev + 1);
  };

  const combinedFocusTrigger = focusTrigger + localFocusTrigger;

  const layerOptions: { id: MapLayerId; label: string; icon: React.ReactNode }[] = [
    { id: "street", label: uiLabels.layerStreet, icon: <MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "terrain", label: uiLabels.layerTerrain, icon: <Mountain className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "satellite", label: uiLabels.layerSatellite, icon: <Satellite className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  return (
    <div className="flex flex-col h-full w-full bg-soft-beige overflow-hidden relative">
      {/* Interactive Map Canvas */}
      <div className="relative flex-1 min-h-0 w-full">
        {isSwitchingRoute && <AppLogoLoader overlay size="md" />}
        {/* Top-Right Map View Controls: Weather Pill + Layer Switcher (+ Full Route / Full Screen in inline mode) */}
        <div className="absolute top-2.5 right-2.5 z-[500] flex flex-col items-end gap-1.5 max-w-[calc(100%-56px)] pointer-events-none">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {forecast && (() => {
              const details = getWeatherDetails(
                forecast.current.weathercode,
                forecast.current.is_day
              );
              return (
                <div
                  className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 min-h-[30px] rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 text-[10.5px] font-semibold text-dark shadow-sm tabular-nums"
                  title={`${tWeather("locationName")}: ${tWeather(details.labelKey)} · ${tWeather("sunset")} ${forecast.sunsetLabel}`}
                >
                  <span className="inline-flex items-center gap-1">
                    <i
                      className={`ph-fill ${details.icon} text-[13px] ${
                        forecast.current.weathercode >= 50 ? "text-info" : "text-warning"
                      }`}
                      aria-hidden="true"
                    />
                    <span>{Math.round(forecast.current.temperature)}°C</span>
                  </span>
                  <span aria-hidden="true" className="text-border-strong">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-text-secondary" title={tWeather("sunset")}>
                    <Sunset className="w-3 h-3 text-airbnb-coral shrink-0" aria-hidden="true" />
                    <span>{forecast.sunsetLabel}</span>
                  </span>
                </div>
              );
            })()}

            <div
              className="pointer-events-auto inline-flex items-center p-0.5 rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 shadow-sm"
              role="group"
              aria-label="Map style"
            >
              {layerOptions.map((opt) => {
                const active = mapLayer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMapLayer(opt.id)}
                    aria-pressed={active}
                    aria-label={opt.label}
                    title={opt.label}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral ${
                      active
                        ? "bg-inverted text-inverted-fg shadow-2xs"
                        : "text-text-secondary hover:text-dark"
                    }`}
                  >
                    {opt.icon}
                  </button>
                );
              })}
            </div>

            {!isModal && fullRouteUrl && (
              <a
                href={fullRouteUrl}
                target="_blank"
                rel="noreferrer"
                title={uiLabels.fullRoute}
                aria-label={uiLabels.fullRoute}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 min-h-[30px] rounded-full bg-accent-solid text-white! text-[10.5px] font-semibold shadow-sm hover:bg-accent-solid-hover transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
              >
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white shrink-0">
                  <GoogleMapsIcon className="h-2.5 w-auto" />
                </span>
                <span>{uiLabels.fullRoute}</span>
              </a>
            )}

            {!isModal && onExpandFullScreen && (
              <button
                type="button"
                onClick={onExpandFullScreen}
                className="pointer-events-auto inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 text-[10.5px] font-semibold text-dark shadow-sm hover:bg-soft-beige transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral focus-visible:outline-offset-2"
                title={uiLabels.expandMap}
                aria-label={uiLabels.expandMap}
              >
                <i className="ph-bold ph-arrows-out text-[11px]" aria-hidden="true"></i>
                <span>{uiLabels.expandMap}</span>
              </button>
            )}
          </div>

          {locationError && (
            <div className="pointer-events-auto px-2.5 py-1 rounded-full bg-warning-solid text-white text-[10.5px] font-semibold shadow-sm">
              {uiLabels.locationUnavailable}
            </div>
          )}
        </div>

        {/* Bottom-Left Compact Legend Pill (above Leaflet scale control) */}
        <div className="absolute bottom-7 left-2.5 z-[500] pointer-events-none">
          <div className="inline-flex items-center gap-2.5 px-2.5 min-h-[28px] rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 text-[10.5px] font-semibold text-dark shadow-sm">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-dark"></span>
              <span>{uiLabels.stops}</span>
            </span>
            {validStops.some(isFoodStop) && (
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-success"></span>
                <span>{uiLabels.food}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-forest-text"></span>
              <span>{uiLabels.stay}</span>
            </span>
          </div>
        </div>

        {/* Bottom-Right Unified Map Navigation & Camera Pill */}
        <div className="absolute bottom-7 right-2.5 z-[500] pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center p-0.5 rounded-full bg-warm-white/92 backdrop-blur-md border border-border/90 shadow-sm">
            <button
              type="button"
              onClick={() => {
                setLocationError(false);
                setIsLocating(true);
                setLocateTrigger((prev) => prev + 1);
              }}
              aria-label={uiLabels.myLocation}
              title={uiLabels.myLocation}
              className={`w-7 h-7 sm:w-auto sm:px-2.5 rounded-full inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral ${
                userLocation
                  ? "bg-info-solid text-white"
                  : "text-dark hover:bg-soft-beige"
              }`}
            >
              <i
                className={`ph-bold ${
                  isLocating ? "ph-spinner animate-spin" : "ph-navigation-arrow"
                } text-[12px]`}
                aria-hidden="true"
              ></i>
              <span className="hidden sm:inline">{uiLabels.myLocation}</span>
            </button>

            <div className="w-px h-4 bg-border/80 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setStayTrigger((prev) => prev + 1)}
              aria-label={uiLabels.focusStay}
              title={uiLabels.focusStay}
              className="w-7 h-7 sm:w-auto sm:px-2.5 rounded-full inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold text-dark hover:bg-soft-beige transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral"
            >
              <i className="ph-fill ph-house text-forest-text text-[12px]" aria-hidden="true"></i>
              <span className="hidden sm:inline">{uiLabels.focusStay}</span>
            </button>

            <div className="w-px h-4 bg-border/80 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setResetTrigger((prev) => prev + 1);
                onResetView?.();
              }}
              aria-label={uiLabels.resetView}
              title={uiLabels.resetView}
              className="h-7 px-2.5 rounded-full inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold text-dark hover:bg-soft-beige transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-airbnb-coral"
            >
              <i className="ph-bold ph-arrows-in-simple text-[12px]" aria-hidden="true"></i>
              <span className="hidden sm:inline">{uiLabels.resetView}</span>
            </button>
          </div>
        </div>

        <MapContainer
          center={routePositions[0] || [13.3, 75.7]}
          zoom={10}
          zoomControl={false}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={isModal}
        >
          <MapZoomControl />
          <TileLayer
            key={mapLayer}
            attribution={tileConfig.attribution}
            url={tileConfig.url}
            maxZoom={tileConfig.maxZoom}
          />

          <ScaleControl position="bottomleft" imperial={false} />

          <MapController
            stops={validStops}
            routePositions={routePositions}
            activeStopIndex={activeStopIndex}
            focusTrigger={combinedFocusTrigger}
            resetTrigger={resetTrigger}
            locateTrigger={locateTrigger}
            stayTrigger={stayTrigger}
            markerRefs={markerRefs}
            openPopupOnFocus={!isModal}
            onLocationFound={handleLocationFound}
            onLocationError={handleLocationError}
          />

          {/* Live User GPS Marker + Accuracy Ring */}
          {userLocation && (
            <>
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={userLocation.accuracy}
                pathOptions={{
                  color: "#0369A1",
                  fillColor: "#0369A1",
                  fillOpacity: 0.14,
                  weight: 1.5,
                }}
              />
              <Marker
                position={[userLocation.lat, userLocation.lng]}
                icon={USER_LOCATION_ICON}
              >
                <Tooltip direction="top" offset={[0, -10]}>
                  <span className="font-bold text-[11px]">{uiLabels.myLocation}</span>
                </Tooltip>
              </Marker>
            </>
          )}

          {/* Milan Farm Stay Home Marker */}
          <Marker
            position={STAY_COORDS}
            icon={STAY_MARKER_ICON}
          >
            {!isModal && (
              <Tooltip direction="top" offset={[0, -16]}>
                <span className="font-bold text-[11px]">Milan Farm Stays</span>
              </Tooltip>
            )}
            <Popup className="custom-popup" closeButton={false} minWidth={200} maxWidth={200}>
              <div className="flex flex-col w-[200px]">
                <div className="p-3 text-center">
                  <div className="w-9 h-9 bg-success-soft text-success rounded-full flex items-center justify-center mx-auto mb-1.5 border border-success-border">
                    <i className="ph-fill ph-house text-lg" aria-hidden="true"></i>
                  </div>
                  <h3 className="font-serif font-bold text-dark text-[15px] leading-tight mb-1">
                    Milan Farm Stays
                  </h3>
                  <p className="text-[11px] text-text-muted mb-2.5">Your beautiful home base.</p>
                  <a
                    href={EXTERNAL_LINKS.stayMapsPopup}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-cta-secondary flex items-center justify-center gap-1.5 w-full bg-soft-beige text-dark! border border-border py-1.5 rounded-xl text-xs font-bold transition-colors hover:bg-muted"
                  >
                    <GoogleMapsIcon className="h-3.5 w-auto shrink-0" />
                    <span>{uiLabels.openInMaps}</span>
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>

          {/* Route Polylines: Google Maps Blue OSRM Road Geometry (with dashed fallback) */}
          {isTrekDay ? (
            stopPositions.map((pos, idx) => {
              const trekPts: [number, number][] = [STAY_COORDS, pos];
              const trekKey = toWaypointKey(trekPts);
              const trekRoad = getCachedOsrmRoute(trekPts)?.coords || osrmTrekRoutes[trekKey];
              const isDimmed = activeStopIndex != null && activeStopIndex !== idx;
              if (trekRoad && trekRoad.length > 1) {
                return (
                  <React.Fragment key={`trek-osrm-${trekKey}-${idx}`}>
                    <Polyline
                      positions={trekRoad}
                      color={GOOGLE_BLUE_CASING}
                      weight={6.5}
                      opacity={isDimmed ? 0.3 : 0.9}
                      dashArray=""
                    />
                    <Polyline
                      positions={trekRoad}
                      color={GOOGLE_BLUE_FILL}
                      weight={4}
                      opacity={isDimmed ? 0.35 : 0.95}
                      dashArray=""
                    />
                  </React.Fragment>
                );
              }
              return (
                <Polyline
                  key={`trek-ray-${trekKey}-${idx}`}
                  positions={trekPts}
                  color={GOOGLE_BLUE_SOLID}
                  weight={3}
                  opacity={isDimmed ? 0.3 : 0.7}
                  dashArray="6, 8"
                />
              );
            })
          ) : hasOsrmRoute && activeRoadCoords ? (
            <React.Fragment key={`osrm-route-${routeKey}`}>
              <Polyline
                positions={activeRoadCoords}
                color={GOOGLE_BLUE_CASING}
                weight={7}
                opacity={0.92}
                dashArray=""
              />
              <Polyline
                positions={activeRoadCoords}
                color={GOOGLE_BLUE_FILL}
                weight={4.5}
                opacity={0.98}
                dashArray=""
              />
            </React.Fragment>
          ) : (
            routePositions.length > 1 && (
              <Polyline
                key={`fallback-route-${routeKey}`}
                positions={routePositions}
                color={GOOGLE_BLUE_SOLID}
                weight={4}
                opacity={0.8}
                dashArray="10, 10"
              />
            )
          )}

          {/* Stop Markers */}
          {validStops.map((stop, idx) => {
            if (stop.isSkipped) return null;
            return (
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
                {!isModal && (
                  <Tooltip direction="top" offset={[0, -16]}>
                    <span className="font-bold text-[11px]">
                      {!isFoodStop(stop) ? `#${stop.stepNumber ?? idx + 1} • ` : ""}
                      {stop.title}
                      {stop.drivingTime && stop.drivingTime !== "N/A"
                        ? ` (${stop.drivingTime})`
                        : ""}
                    </span>
                  </Tooltip>
                )}

                {/* In modal mode, the grounded bottom carousel displays rich details cleanly without covering the map */}
                {!isModal && (
                  <Popup className="custom-popup" closeButton={false} minWidth={232} maxWidth={232}>
                    <div className="flex flex-col w-[232px]">
                      {stop.img && (
                        <div className="w-full h-[92px] relative overflow-hidden rounded-t-[15px]">
                          <Image
                            src={stop.img}
                            alt={stop.title || ""}
                            fill
                            sizes="232px"
                            className="object-cover"
                          />
                          <div
                            className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/35 to-transparent"
                            aria-hidden="true"
                          />
                          {stop.category && (
                            <span className="absolute top-2 left-2 bg-warm-white/95 border border-border backdrop-blur-md px-2 py-0.5 rounded-full flex items-center text-[9px] font-bold uppercase tracking-[0.05em] text-dark shadow-sm">
                              {stop.category}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-3">
                        <h3 className="font-serif font-bold text-dark text-[14.5px] leading-snug mb-1.5 line-clamp-2">
                          {!isFoodStop(stop) && (
                            <span className="text-text-muted tabular-nums mr-1.5">
                              #{stop.stepNumber ?? idx + 1}
                            </span>
                          )}
                          {stop.title}
                        </h3>
                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-text-secondary font-medium mb-3">
                          {stop.etaWindow && (
                            <span className="flex items-center gap-1 font-semibold text-dark tabular-nums">
                              <i className="ph-fill ph-clock-countdown text-forest-text" aria-hidden="true"></i>{" "}
                              {stop.etaWindow}
                            </span>
                          )}
                          {stop.drivingTime && stop.drivingTime !== "N/A" && (
                            <span className="flex items-center gap-1">
                              <i className="ph-bold ph-car text-text-muted" aria-hidden="true"></i> {stop.drivingTime}
                            </span>
                          )}
                          {stop.duration && stop.duration !== "N/A" && (
                            <span className="flex items-center gap-1">
                              <i className="ph-bold ph-clock text-text-muted" aria-hidden="true"></i> {stop.duration}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {onOpenDetails && (
                            <button
                              type="button"
                              onClick={() => onOpenDetails(idx)}
                              className="flex-1 flex items-center justify-center whitespace-nowrap bg-control border border-control-border text-dark min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold shadow-[0_1px_2px_rgba(30,29,26,0.08)] transition-colors hover:bg-control-hover hover:border-dark/40 cursor-pointer"
                            >
                              {uiLabels.details}
                            </button>
                          )}
                          {stop.mapsUrl && (
                            <a
                              href={stop.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="map-cta-secondary flex-1 flex items-center justify-center gap-1.5 whitespace-nowrap bg-control border border-control-border text-dark! min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold shadow-[0_1px_2px_rgba(30,29,26,0.08)] transition-colors hover:bg-control-hover hover:border-dark/40"
                            >
                              <GoogleMapsIcon className="h-3.5 w-auto shrink-0" />
                              <span>{uiLabels.openInMaps}</span>
                            </a>
                          )}
                          {stop.canSkip && onToggleSkip && stop.stopIndex !== undefined && (
                            <button
                              type="button"
                              onClick={() => onToggleSkip(stop.stopIndex!)}
                              disabled={stop.disableSkip}
                              title={stop.disableSkip ? uiLabels.keepOneStopHint : uiLabels.skipStopHint}
                              className="inline-flex items-center justify-center gap-1 bg-control border border-control-border text-text-secondary min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold shadow-[0_1px_2px_rgba(30,29,26,0.08)] transition-colors hover:bg-warning-soft hover:text-warning hover:border-warning-border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                            >
                              <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{uiLabels.skip}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Popup>
                )}
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Grounded Bottom Stop Carousel in Full-Screen Modal (Zero Overlap with Map Pins or Nav) */}
      {isModal && validStops.length > 0 && (
        <div
          className="shrink-0 bg-warm-white/98 border-t border-border pt-0.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_-6px_rgba(0,0,0,0.06)]"
          aria-label="Itinerary stops carousel"
        >
          <div
            ref={carouselRef}
            className="flex gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-pl-3.5 px-3.5 pt-3 pb-1 no-scrollbar"
          >
            {validStops.map((stop, idx) => {
              const food = isFoodStop(stop);
              const isSelected = !stop.isSkipped && activeStopIndex === idx;
              return (
                <article
                  key={`modal-preview-${stop.title || idx}`}
                  ref={(el) => {
                    previewRefs.current[idx] = el;
                  }}
                  className={`relative snap-start shrink-0 w-[min(80vw,288px)] sm:w-[308px] rounded-2xl border p-2 flex items-center gap-2.5 transition-[border-color,box-shadow,background-color] duration-150 has-[button.preview-focus-btn:focus-visible]:outline-2 has-[button.preview-focus-btn:focus-visible]:outline-airbnb-coral ${
                    stop.isSkipped
                      ? "border-dashed border-border-strong bg-soft-beige/40 opacity-85"
                      : isSelected
                        ? "border-airbnb-coral ring-2 ring-airbnb-coral/25 bg-warm-white shadow-[0_4px_14px_-4px_rgba(var(--app-accent-rgb),0.22)]"
                        : "border-border bg-soft-beige/65 hover:border-border-strong"
                  }`}
                >
                  {stop.canSkip && onToggleSkip && stop.stopIndex !== undefined && (
                    stop.isSkipped ? (
                      <button
                        type="button"
                        onClick={() => onToggleSkip(stop.stopIndex!)}
                        aria-pressed={true}
                        aria-label={uiLabels.includeStopHint}
                        title={uiLabels.includeStopHint}
                        className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full bg-forest-solid hover:bg-forest-solid-hover text-white flex items-center justify-center shadow-[0_1px_3px_rgba(30,29,26,0.18)] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral before:content-[''] before:absolute before:-inset-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleSkip(stop.stopIndex!)}
                        disabled={stop.disableSkip}
                        aria-pressed={false}
                        aria-label={stop.disableSkip ? uiLabels.keepOneStopHint : uiLabels.skipStopHint}
                        title={stop.disableSkip ? uiLabels.keepOneStopHint : uiLabels.skipStopHint}
                        className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full bg-control border border-control-border text-text-secondary flex items-center justify-center shadow-[0_1px_3px_rgba(30,29,26,0.14)] cursor-pointer hover:bg-warning-soft hover:text-warning hover:border-warning-border transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-airbnb-coral before:content-[''] before:absolute before:-inset-1.5"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )
                  )}

                  <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-soft-beige">
                    {stop.img && (
                      <Image
                        src={stop.img}
                        alt={stop.title || ""}
                        fill
                        sizes="64px"
                        className={`object-cover ${stop.isSkipped ? "opacity-50 grayscale" : ""}`}
                      />
                    )}
                    <span
                      className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-full text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-xs ring-2 ring-white/90 ${
                        stop.isSkipped
                          ? "bg-text-muted"
                          : food
                            ? "bg-success-solid"
                            : isSelected
                              ? "bg-accent-solid"
                              : "bg-[#1E1D1A]"
                      }`}
                    >
                      {stop.isSkipped ? (
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      ) : food ? (
                        <i className="ph-bold ph-fork-knife text-[10px]" aria-hidden="true"></i>
                      ) : (
                        stop.stepNumber ?? idx + 1
                      )}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={stop.isSkipped}
                      onClick={() => handlePreviewTap(idx)}
                      className={`preview-focus-btn block w-full text-left font-serif text-[13.5px] font-bold leading-snug truncate pr-2 focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:rounded-2xl ${
                        stop.isSkipped
                          ? "line-through text-text-muted cursor-default"
                          : "text-dark cursor-pointer"
                      }`}
                    >
                      {stop.title}
                    </button>

                    <div className="text-[11px] font-medium text-text-secondary tabular-nums truncate flex items-center gap-1">
                      {stop.isSkipped ? (
                        <span className="truncate text-text-muted">{uiLabels.skipped}</span>
                      ) : stop.etaWindow ? (
                        <>
                          <i className="ph-fill ph-clock-countdown text-[11px] text-forest-text shrink-0" aria-hidden="true"></i>
                          <span className="truncate">
                            {`${stop.etaWindow}${stop.drivingTime ? ` • ${stop.drivingTime}` : ""}`}
                          </span>
                        </>
                      ) : (
                        <span className="truncate">
                          {stop.drivingTime && stop.drivingTime !== "N/A"
                            ? stop.drivingTime
                            : stop.category || ""}
                        </span>
                      )}
                    </div>

                    {!stop.isSkipped && (onOpenDetails || stop.mapsUrl) && (
                      <div className="relative z-10 flex items-center gap-1.5 mt-0.5">
                        {onOpenDetails && (
                          <button
                            type="button"
                            onClick={() => onOpenDetails(idx)}
                            className="inline-flex items-center justify-center min-h-[28px] px-2.5 rounded-full bg-control text-[11px] font-semibold text-dark whitespace-nowrap border border-control-border shadow-[0_1px_2px_rgba(30,29,26,0.08)] cursor-pointer hover:bg-control-hover hover:border-dark/40 transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral"
                          >
                            {uiLabels.details}
                          </button>
                        )}
                        {stop.mapsUrl && (
                          <a
                            href={stop.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="map-cta-secondary inline-flex items-center justify-center gap-1 min-h-[28px] px-2.5 rounded-full bg-control border border-control-border text-dark! text-[11px] font-semibold whitespace-nowrap shadow-[0_1px_2px_rgba(30,29,26,0.08)] hover:bg-control-hover hover:border-dark/40 transition-colors focus-visible:outline-2 focus-visible:outline-airbnb-coral"
                          >
                            <GoogleMapsIcon className="h-3 w-auto shrink-0" />
                            <span>{uiLabels.openInMaps}</span>
                          </a>
                        )}
                      </div>
                    )}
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
