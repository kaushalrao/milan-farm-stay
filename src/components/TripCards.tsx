"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

const ItineraryTimeline = dynamic(() => import("./ItineraryTimeline"), {
  loading: () => (
    <div className="max-w-xl lg:max-w-7xl mx-auto px-4 py-6">
      <div className="h-44 rounded-3xl bg-warm-white border border-border/50 animate-pulse" />
    </div>
  ),
});

interface TripOption {
  id: string;
  hash?: string;
  destination: string;
  metadata?: string;
  highlights?: string;
  tags?: string[];
  img: string;
}

export default function TripCards() {
  const t = useTranslations("Data");
  const ui = useTranslations("UI");
  const tripOptions = (t.raw("tripOptions") as TripOption[]) || [];
  const shouldReduceMotion = useReducedMotion();

  const [selectedDays, setSelectedDays] = useState<string | null>(null);

  // Initialize from URL parameters if someone shared a link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tripParam = params.get('day') || params.get('trip');
    if (tripParam && ["1", "2", "3", "4", "5"].includes(tripParam)) {
      setTimeout(() => setSelectedDays(tripParam), 0);
      // Give DOM time to render before scrolling
      setTimeout(() => {
        document.getElementById("itinerary-view")?.scrollIntoView({ behavior: "smooth" });
      }, 300);
    }

    const handleCustomSelect = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const dayId = customEvent.detail;
      if (dayId && ["1", "2", "3", "4", "5"].includes(dayId)) {
        setSelectedDays(dayId);
      }
    };
    window.addEventListener("milan:select-trip", handleCustomSelect);
    return () => window.removeEventListener("milan:select-trip", handleCustomSelect);
  }, []);

  const handleSelectDay = (dayId: string, scrollToView = true) => {
    setSelectedDays(dayId);

    // Update URL without reloading
    const newUrl = `${window.location.pathname}?day=${dayId}`;
    window.history.pushState(null, "", newUrl);

    if (scrollToView) {
      setTimeout(() => {
        document.getElementById("itinerary-view")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  const handleSelect = (trip: typeof tripOptions[0]) => {
    handleSelectDay(trip.id, true);
  };

  const getStopCount = (dayId: string) => {
    switch (dayId) {
      case "1": {
        const stops = t.raw("roadTripStops") as unknown[];
        return Array.isArray(stops) ? stops.length : 7;
      }
      case "2": {
        const stops = t.raw("day2Stops") as unknown[];
        return Array.isArray(stops) ? stops.length : 6;
      }
      case "3": {
        const stops = t.raw("day3Stops") as unknown[];
        return Array.isArray(stops) ? stops.length : 3;
      }
      case "4": {
        const stops = t.raw("day4Stops") as unknown[];
        return Array.isArray(stops) ? stops.length : 5;
      }
      case "5": {
        const stops = t.raw("day5Stops") as unknown[];
        return Array.isArray(stops) ? stops.length : 3;
      }
      default:
        return 0;
    }
  };

  return (
    <section className="pt-0 pb-0 md:pb-4 relative scroll-mt-24" id="plan">
      <div className="container mx-auto px-0 md:px-4 lg:max-w-7xl overflow-visible">
        {/* Mobile / Tablet Swipe Cue (Top of Cards) */}
        <div className="flex lg:hidden items-center justify-center gap-1.5 text-[11px] font-medium text-[#666666] dark:text-neutral-300 px-4 mb-1">
          <i className="ph-bold ph-arrows-left-right text-xs" aria-hidden="true"></i>
          <span>{ui("swipeToExplore")}</span>
        </div>

        {/* Horizontal Scroll Container */}
        <div className="flex lg:grid lg:grid-cols-5 gap-3 md:gap-4 overflow-x-auto lg:overflow-visible overscroll-x-contain snap-x snap-proximity lg:snap-none pt-5 pb-6 px-4 scroll-px-4 md:px-2 lg:px-0 lg:pt-4 lg:pb-4 w-full [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {tripOptions.map((trip, idx) => {
            const isSelected = selectedDays === trip.id;
            const stopCount = getStopCount(trip.id);
            const stopLabel = trip.id === "5" ? ui("treks") : ui("stops");
            const cleanedMetadata = (trip.metadata || "").replace(/^(Day|ದಿನ|రోజు|நாள்|ദിവസം)\s*\d+\s*[•·-]\s*/i, "");

            return (
              <article
                key={trip.id}
                className={`group relative snap-center md:snap-start shrink-0 w-[232px] md:w-[272px] lg:w-auto bg-warm-white rounded-3xl cursor-pointer flex flex-col transition-[transform,border-color,box-shadow] duration-200 md:hover:-translate-y-1 has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-airbnb-coral has-[button:focus-visible]:outline-offset-2 ${
                  isSelected 
                    ? "border border-transparent shadow-[0_8px_30px_rgb(0,0,0,0.12)]" 
                    : "border border-border/75 dark:border-white/10 hover:border-airbnb-coral/45 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)] hover:shadow-md"
                }`}
                style={isSelected ? { boxShadow: "0 4px 20px -2px rgba(255, 90, 95, 0.2), 0 0 0 1.5px rgba(255, 90, 95, 0.6)" } : {}}
              >
                {/* Floating Day Badge (Half in, half out on top right) */}
                <div
                  className={`absolute top-0 right-3.5 -translate-y-1/2 z-20 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[10.5px] font-bold tracking-wider uppercase transition-all duration-300 flex items-center gap-1.5 shadow-md pointer-events-none select-none ${
                    isSelected
                      ? "bg-airbnb-coral text-white border-2 border-warm-white dark:border-[#1A1A1A] shadow-[0_4px_14px_rgba(255,90,95,0.45)] scale-105"
                      : "bg-warm-white dark:bg-[#1E1E1E] text-text-main dark:text-gray-100 border border-border/80 dark:border-white/15 group-hover:border-airbnb-coral/60 group-hover:text-airbnb-coral group-hover:shadow-md"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? "bg-white animate-pulse" : "bg-airbnb-coral"
                    }`}
                  />
                  <span>{`${ui("day")} ${trip.id}`}</span>
                </div>

                {/* Top Image Banner (Compact) */}
                <div className="h-[96px] w-full relative overflow-hidden bg-soft-beige rounded-t-3xl">
                  <Image
                    src={trip.img}
                    alt={trip.destination}
                    fill
                    sizes="(max-width: 768px) 232px, (max-width: 1024px) 272px, 240px"
                    loading={idx < 2 ? "eager" : "lazy"}
                    className="object-cover transition-transform duration-500 md:group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/25 to-transparent"
                    aria-hidden="true"
                  />
                  {/* Subtle Top Indicator for Selected */}
                  <AnimatePresence>
                    {isSelected && (
                      <m.div 
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10 }}
                        className="absolute top-3 left-3 bg-warm-white/95 dark:bg-[#1A1A1A]/90 dark:border dark:border-white/10 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[9.5px] uppercase tracking-wider font-bold text-airbnb-coral flex items-center gap-1.5 shadow-sm"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-airbnb-coral animate-pulse"></span>
                        {ui("currentStop")}
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Info Section */}
                <div className="p-3.5 flex flex-col gap-1.5 bg-warm-white flex-1 rounded-b-3xl">
                  <div className="min-w-0">
                    <h3 className="font-serif text-[19px] md:text-[20px] font-bold text-dark leading-tight tracking-[-0.01em] truncate">
                      {trip.destination}
                    </h3>
                    
                    {/* Useful Info Row: Duration/Pace Pill + Stop Count */}
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#525252] dark:text-gray-300 mt-1.5 flex-nowrap min-w-0">
                      {cleanedMetadata && (
                        <span className="inline-flex items-center gap-1 bg-cream/80 dark:bg-white/5 border border-border/70 dark:border-white/10 px-2 py-0.5 rounded-full font-semibold text-dark dark:text-gray-200 min-w-0">
                          <i className="ph-fill ph-clock text-airbnb-coral text-[11px] shrink-0" aria-hidden="true"></i>
                          <span className="truncate">{cleanedMetadata}</span>
                        </span>
                      )}
                      {stopCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#525252] dark:text-gray-400 shrink-0 whitespace-nowrap">
                          <i className="ph-fill ph-map-pin text-emerald-600 dark:text-emerald-400 text-[11px]" aria-hidden="true"></i>
                          <span>{stopCount} {stopLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11.5px] font-medium text-[#525252] dark:text-gray-300 leading-snug truncate">
                    {trip.highlights}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-0.5">
                    {trip.tags?.map((tag: string) => (
                      <span key={tag} className="px-2.5 py-0.5 bg-cream/85 dark:bg-white/5 rounded-full text-[10px] font-semibold uppercase tracking-wider text-[#525252] dark:text-gray-300 border border-border/65 dark:border-white/10">
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Clear Interactive Footer CTA (Stretched Click Target) */}
                  <footer className="mt-auto pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelect(trip)}
                      aria-expanded={isSelected}
                      aria-controls={isSelected ? "itinerary-view" : undefined}
                      aria-label={`${isSelected ? ui("viewingItinerary") : ui("viewItinerary")} — ${ui("day")} ${trip.id}: ${trip.destination}`}
                      className={`w-full min-h-[36px] flex items-center justify-between gap-2 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none after:content-[''] after:absolute after:inset-0 after:rounded-3xl ${
                        isSelected
                          ? "bg-airbnb-coral text-white border border-airbnb-coral shadow-sm"
                          : "bg-cream/90 dark:bg-white/[0.06] text-dark dark:text-gray-100 border border-border/80 dark:border-white/15 group-hover:bg-airbnb-coral group-hover:text-white group-hover:border-airbnb-coral"
                      }`}
                    >
                      <span className="truncate">
                        {isSelected ? ui("viewingItinerary") : ui("viewItinerary")}
                      </span>
                      <span
                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full shrink-0 flex items-center justify-center transition-all duration-200 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-airbnb-coral text-white group-hover:bg-white group-hover:text-airbnb-coral"
                        }`}
                        aria-hidden="true"
                      >
                        <i
                          className={`ph-bold ${
                            isSelected
                              ? "ph-arrow-down text-[11px]"
                              : "ph-arrow-right text-[11px] group-hover:translate-x-0.5 transition-transform"
                          }`}
                        ></i>
                      </span>
                    </button>
                  </footer>
                </div>
              </article>
            );
          })}
        </div>

        {/* Tap to View Details Cue */}
        {!selectedDays && (
          <div className="flex items-center justify-center mt-0.5 mb-3 px-4 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warm-white dark:bg-white/[0.05] border border-border/70 dark:border-white/10 text-[11px] font-medium text-text-main/85 dark:text-neutral-300 shadow-2xs">
              <i className="ph-fill ph-hand-tap text-airbnb-coral text-xs" aria-hidden="true"></i>
              <span>{ui("tapToViewItinerary")}</span>
            </div>
          </div>
        )}
      </div>

      {selectedDays && (
        <div id="itinerary-view" className="mt-2 pt-8 border-t border-border scroll-mt-14 relative z-10 bg-cream">
          <ItineraryTimeline day={selectedDays} onSelectDay={(dayId) => handleSelectDay(dayId, false)} />
        </div>
      )}
    </section>
  );
}
