"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { m, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Binoculars,
  Bird,
  Bug,
  Calendar,
  Camera,
  ExternalLink,
  LayoutGrid,
  Leaf,
  MapPin,
  PawPrint,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from "lucide-react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import BiodiversityCard, {
  GROUP_BADGE_STYLES,
  GroupIcon,
} from "@/components/nature/BiodiversityCard";
import {
  fetchNearbyBiodiversity,
  type BiodiversityDataSource,
  type BiodiversityFilter,
  type BiodiversityGroup,
  type BiodiversityObservation,
} from "@/utils/inaturalist";

const FILTER_OPTIONS: ReadonlyArray<{
  id: BiodiversityFilter;
  labelKey: "filterAll" | "filterBirds" | "filterInsects" | "filterFlora" | "filterWildlife";
}> = [
  { id: "All", labelKey: "filterAll" },
  { id: "Birds", labelKey: "filterBirds" },
  { id: "Insects", labelKey: "filterInsects" },
  { id: "Flora", labelKey: "filterFlora" },
  { id: "Wildlife", labelKey: "filterWildlife" },
];

function FilterIcon({ filter }: { filter: BiodiversityFilter }) {
  switch (filter) {
    case "All":
      return <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "Birds":
      return <Bird className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "Insects":
      return <Bug className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "Flora":
      return <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case "Wildlife":
      return <PawPrint className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

function SpeciesDetailModalContent({
  observation,
  onClose,
}: {
  observation: BiodiversityObservation;
  onClose: () => void;
}) {
  const t = useTranslations("Biodiversity");
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const style = GROUP_BADGE_STYLES[observation.taxonGroup];

  return (
    <div>
      {/* 16:10 Hero Photo + Floating Close Button */}
      <div className="relative aspect-[16/10] w-full bg-soft-beige overflow-hidden">
        {!imgError ? (
          <>
            {!imgLoaded && (
              <div
                className="absolute inset-0 flex items-center justify-center bg-soft-beige animate-pulse"
                aria-hidden="true"
              >
                <RefreshCw className="w-5 h-5 animate-spin text-text-muted/70" />
              </div>
            )}
            <Image
              key={observation.id}
              src={observation.photoUrl}
              alt={observation.commonName}
              fill
              unoptimized
              decoding="async"
              sizes="(max-width: 640px) 100vw, 512px"
              className={`object-cover transition-opacity duration-300 ${
                imgLoaded ? "opacity-100" : "opacity-0"
              }`}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
            />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-soft-beige">
            <GroupIcon
              group={observation.taxonGroup}
              className={`w-12 h-12 opacity-70 ${style.iconColorClass}`}
            />
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={t("closeModal")}
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full bg-warm-white/90 text-dark border border-border-strong backdrop-blur-sm shadow-sm flex items-center justify-center hover:bg-warm-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Modal Body */}
      <div className="p-5 sm:p-6 space-y-4">
        {/* Category Pill + Taxon Tag */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${style.badgeClass}`}
          >
            <GroupIcon group={observation.taxonGroup} className="w-3.5 h-3.5 shrink-0" />
            <span>{t(style.labelKey)}</span>
          </span>

          {observation.iconicTaxonName && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-soft-beige border border-border text-xs font-medium text-text-secondary">
              {observation.iconicTaxonName}
            </span>
          )}
        </div>

        {/* Common & Scientific Name */}
        <div>
          <h2
            id="species-modal-title"
            className="font-serif text-xl sm:text-2xl font-bold text-dark leading-snug"
          >
            {observation.commonName}
          </h2>
          <p className="italic text-sm text-text-muted mt-0.5">{observation.scientificName}</p>
        </div>

        {/* Metadata Box */}
        {(observation.observedOn || observation.placeGuess || observation.photoAttribution) && (
          <div className="bg-soft-beige border border-border rounded-2xl p-3.5 text-xs sm:text-sm space-y-1.5 text-text-secondary">
            {observation.observedOn && (
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
                <span>{t("observedOn", { date: observation.observedOn })}</span>
              </div>
            )}
            {observation.placeGuess && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
                <span>{observation.placeGuess}</span>
              </div>
            )}
            {observation.photoAttribution && (
              <div className="flex items-start gap-2">
                <Camera className="w-4 h-4 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
                <span>
                  {t("photoCredit")}: {observation.photoAttribution}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Full-Width Primary CTA */}
        <a
          href={observation.observationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-forest-solid hover:bg-forest-solid-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
        >
          <span>{t("viewOnINaturalist")}</span>
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export default function BiodiversityDirectory() {
  const t = useTranslations("Biodiversity");
  const shouldReduceMotion = useReducedMotion();

  // Hydration-safe initial state: identical on SSR and initial client render
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [observations, setObservations] = useState<BiodiversityObservation[]>([]);
  const [source, setSource] = useState<BiodiversityDataSource | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [activeFilter, setActiveFilter] = useState<BiodiversityFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedObs, setSelectedObs] = useState<BiodiversityObservation | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const loadObservations = useCallback(async (forceRefresh = false) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await fetchNearbyBiodiversity({
        signal: controller.signal,
        forceRefresh,
      });

      if (controller.signal.aborted) return;

      setObservations(result.observations);
      setSource(result.source);
      setRefreshFailed(Boolean(result.refreshFailed));
      setLoading(false);
      setRefreshing(false);
    } catch (err) {
      if ((err as Error)?.name === "AbortError" || controller.signal.aborted) {
        return;
      }
      setObservations([]);
      setSource("error-empty");
      setRefreshFailed(false);
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadObservations(false);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [loadObservations]);

  const groupCounts = useMemo(() => {
    const counts: Record<BiodiversityFilter, number> = {
      All: observations.length,
      Birds: 0,
      Insects: 0,
      Flora: 0,
      Wildlife: 0,
    };
    for (const obs of observations) {
      counts[obs.taxonGroup] += 1;
    }
    return counts;
  }, [observations]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredObservations = useMemo(() => {
    return observations.filter((obs) => {
      if (activeFilter !== "All" && obs.taxonGroup !== activeFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        obs.commonName.toLowerCase().includes(normalizedQuery) ||
        obs.scientificName.toLowerCase().includes(normalizedQuery) ||
        (obs.placeGuess ? obs.placeGuess.toLowerCase().includes(normalizedQuery) : false)
      );
    });
  }, [observations, activeFilter, normalizedQuery]);

  const emptyStateMeta = useMemo(() => {
    if (source === "offline-empty") {
      return {
        isOffline: true,
        title: t("offlineTitle"),
        desc: t("offlineDesc"),
      };
    }
    if (source === "error-empty") {
      return {
        isOffline: false,
        title: t("errorTitle"),
        desc: t("errorDesc"),
      };
    }
    return {
      isOffline: false,
      title: t("emptyTitle"),
      desc: t("emptyDesc"),
    };
  }, [source, t]);

  const nativeGroupPreviewChips: ReadonlyArray<{
    group: BiodiversityGroup;
    label: string;
    chipClass: string;
  }> = [
    {
      group: "Birds",
      label: t("groupBirds"),
      chipClass: "bg-info-soft text-info border-info-border",
    },
    {
      group: "Insects",
      label: t("groupInsects"),
      chipClass: "bg-warning-soft text-warning border-warning-border",
    },
    {
      group: "Flora",
      label: t("groupFlora"),
      chipClass: "bg-success-soft text-success border-success-border",
    },
    {
      group: "Wildlife",
      label: t("groupWildlife"),
      chipClass: "bg-forest-soft text-forest-text border-forest-border",
    },
  ];

  const handleSelectFilter = (filter: BiodiversityFilter) => {
    setActiveFilter(filter);
    if (typeof window !== "undefined") {
      window.scrollTo({
        top: 0,
        behavior: shouldReduceMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <>
      <SubpageHeader
        backHref="/"
        backLabel={t("backToHome")}
        title={t("pageTitle")}
        subtitle={t("radiusBadge")}
        showLanguageSelect
        accentHoverClass="hover:text-forest-text"
        focusOutlineClass="focus-visible:outline-forest-text"
        maxWidthClass="max-w-7xl"
      />

      <main className="min-h-screen bg-cream text-text-main overflow-x-clip pt-6 md:pt-8 pb-24 md:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Editorial "Estate Field Guide" Hero Card */}
          <section className="bg-warm-white border border-border rounded-3xl p-5 sm:p-7 md:p-8 shadow-sm mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-soft text-forest-text border border-forest-border text-xs font-semibold uppercase tracking-wider mb-3">
              <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t("radiusBadge")}</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-dark tracking-tight mb-2">
              {t("pageTitle")}
            </h1>

            <p className="text-sm sm:text-base text-text-muted leading-relaxed max-w-2xl">
              {t("pageSubtitle")}
            </p>

            {/* Meta & Action Strip */}
            <div className="border-t border-border pt-4 mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-soft-beige/60 border border-border">
                  <Binoculars className="w-3.5 h-3.5 text-forest-text shrink-0" aria-hidden="true" />
                  <span>{t("poweredBy")}</span>
                </span>

                {!loading && observations.length > 0 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-soft-beige border border-border font-semibold text-dark tabular-nums">
                    {t("speciesCount", { count: observations.length })}
                  </span>
                )}

                {(source === "cache" || source === "memory") && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-forest-soft text-forest-text border border-forest-border font-medium">
                    {t("cachedNotice")}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => void loadObservations(true)}
                disabled={loading || refreshing}
                className="min-h-[40px] px-3.5 rounded-xl bg-control hover:bg-control-hover border border-control-border text-xs font-semibold inline-flex items-center gap-1.5 text-text-main transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 shrink-0 ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{t("refreshLabel")}</span>
              </button>
            </div>

            {refreshFailed && observations.length > 0 && (
              <p
                role="status"
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-warning-soft text-warning border border-warning-border text-xs font-medium"
              >
                {t("refreshFailedNotice")}
              </p>
            )}
          </section>

          {/* Sticky Search + Category Filter Bar */}
          <div
            className="sticky top-14 z-30 bg-cream/95 backdrop-blur-md py-3 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-border/60"
            role="region"
            aria-label={t("pageTitle")}
          >
            {/* Compact Search Input */}
            <search className="mb-3 block">
              <label htmlFor="biodiversity-search" className="sr-only">
                {t("searchPlaceholder")}
              </label>
              <div className="min-h-[44px] bg-warm-white border border-control-border focus-within:border-forest-text rounded-2xl px-3.5 flex items-center gap-2 transition-colors">
                <Search className="w-4 h-4 text-text-muted shrink-0" aria-hidden="true" />
                <input
                  id="biodiversity-search"
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full bg-transparent text-sm text-text-main placeholder:text-text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("clearSearch")}
                    className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-text-muted hover:text-dark transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </search>

            {/* Category Filter Pills */}
            <div className="overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-2 w-max min-w-full">
                {FILTER_OPTIONS.map((opt) => {
                  const isActive = activeFilter === opt.id;
                  const count = groupCounts[opt.id];
                  return (
                    <m.button
                      key={opt.id}
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                      onClick={() => handleSelectFilter(opt.id)}
                      aria-pressed={isActive}
                      className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
                        isActive
                          ? "bg-inverted text-inverted-fg shadow-sm"
                          : "bg-warm-white border border-border text-text-secondary hover:text-dark hover:border-border-strong"
                      }`}
                    >
                      <FilterIcon filter={opt.id} />
                      <span>{t(opt.labelKey)}</span>
                      {!loading && observations.length > 0 && (
                        <span
                          className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                            isActive
                              ? "bg-warm-white/15 text-inverted-fg"
                              : "bg-soft-beige text-text-muted"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </m.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Content Area: Loading Skeleton / Species Grid / Empty-Offline-Error State */}
          {loading ? (
            <div aria-busy="true" aria-label={t("loadingLabel")}>
              <p className="sr-only">{t("loadingLabel")}</p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-warm-white border border-border rounded-2xl overflow-hidden shadow-sm animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-soft-beige" />
                    <div className="p-3 sm:p-4 space-y-2">
                      <div className="h-4 sm:h-5 bg-soft-beige rounded-md w-3/4" />
                      <div className="h-3 bg-soft-beige rounded-md w-1/2" />
                      <div className="h-3 bg-soft-beige rounded-md w-2/3 mt-2" />
                      <div className="pt-2.5 border-t border-border">
                        <div className="h-3.5 bg-soft-beige rounded-md w-1/2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : observations.length === 0 ? (
            <section className="bg-warm-white border border-border rounded-3xl p-6 sm:p-10 text-center max-w-2xl mx-auto shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-forest-soft text-forest-text border border-forest-border flex items-center justify-center mx-auto mb-4">
                {emptyStateMeta.isOffline ? (
                  <WifiOff className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Binoculars className="w-7 h-7" aria-hidden="true" />
                )}
              </div>

              <h2 className="font-serif text-xl sm:text-2xl font-bold text-dark mb-2">
                {emptyStateMeta.title}
              </h2>
              <p className="text-sm text-text-secondary leading-relaxed max-w-lg mx-auto mb-6">
                {emptyStateMeta.desc}
              </p>

              {/* Preview chips of native Western Ghats groups commonly spotted near Mudigere */}
              <div className="flex flex-wrap items-center justify-center gap-2 mb-7">
                {nativeGroupPreviewChips.map((chip) => (
                  <span
                    key={chip.group}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${chip.chipClass}`}
                  >
                    <FilterIcon filter={chip.group} />
                    <span>{chip.label}</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadObservations(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-solid hover:bg-forest-solid-hover text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{t("retryButton")}</span>
                </button>

                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-control hover:bg-control-hover text-text-main border border-control-border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{t("backToHome")}</span>
                </Link>
              </div>
            </section>
          ) : filteredObservations.length === 0 ? (
            <div className="bg-warm-white border border-border rounded-2xl p-6 text-center max-w-md mx-auto shadow-sm">
              <p className="text-sm text-text-secondary mb-4">
                {normalizedQuery ? t("noSearchResults") : t("noCategoryResults")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveFilter("All");
                  setSearchQuery("");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-inverted text-inverted-fg text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
              >
                {normalizedQuery ? t("clearSearch") : t("showAllButton")}
              </button>
            </div>
          ) : (
            <m.div
              key={activeFilter + searchQuery.trim()}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5"
            >
              {filteredObservations.map((obs) => (
                <BiodiversityCard
                  key={obs.id}
                  observation={obs}
                  onSelect={setSelectedObs}
                />
              ))}
            </m.div>
          )}
        </div>
      </main>

      {/* Species Detail Modal / Bottom Sheet */}
      <Modal
        isOpen={Boolean(selectedObs)}
        onClose={() => setSelectedObs(null)}
        align="bottom-sheet"
        maxWidthClass="max-w-lg"
        className="p-0 overflow-hidden"
        ariaLabelledBy={selectedObs ? "species-modal-title" : undefined}
      >
        {selectedObs && (
          <SpeciesDetailModalContent
            key={selectedObs.id}
            observation={selectedObs}
            onClose={() => setSelectedObs(null)}
          />
        )}
      </Modal>
    </>
  );
}
