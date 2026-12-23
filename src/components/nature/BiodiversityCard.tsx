"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Bird, Bug, ExternalLink, Leaf, Loader2, MapPin, PawPrint } from "lucide-react";
import type { BiodiversityGroup, BiodiversityObservation } from "@/utils/inaturalist";

interface BiodiversityCardProps {
  observation: BiodiversityObservation;
  onSelect?: (observation: BiodiversityObservation) => void;
}

export const GROUP_BADGE_STYLES: Record<
  BiodiversityGroup,
  {
    badgeClass: string;
    iconColorClass: string;
    labelKey: "groupBirds" | "groupInsects" | "groupFlora" | "groupWildlife";
  }
> = {
  Birds: {
    badgeClass: "bg-info-soft text-info border-info-border",
    iconColorClass: "text-info",
    labelKey: "groupBirds",
  },
  Insects: {
    badgeClass: "bg-warning-soft text-warning border-warning-border",
    iconColorClass: "text-warning",
    labelKey: "groupInsects",
  },
  Flora: {
    badgeClass: "bg-success-soft text-success border-success-border",
    iconColorClass: "text-success",
    labelKey: "groupFlora",
  },
  Wildlife: {
    badgeClass: "bg-forest-soft text-forest-text border-forest-border",
    iconColorClass: "text-forest-text",
    labelKey: "groupWildlife",
  },
};

export function GroupIcon({
  group,
  className = "w-3.5 h-3.5",
}: {
  group: BiodiversityGroup;
  className?: string;
}) {
  switch (group) {
    case "Birds":
      return <Bird className={className} aria-hidden="true" />;
    case "Insects":
      return <Bug className={className} aria-hidden="true" />;
    case "Flora":
      return <Leaf className={className} aria-hidden="true" />;
    case "Wildlife":
      return <PawPrint className={className} aria-hidden="true" />;
  }
}

export default function BiodiversityCard({ observation, onSelect }: BiodiversityCardProps) {
  const t = useTranslations("Biodiversity");
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const style = GROUP_BADGE_STYLES[observation.taxonGroup];

  return (
    <article className="group bg-warm-white border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-border-strong transition-all flex flex-col">
      <button
        type="button"
        onClick={() => onSelect?.(observation)}
        className="text-left w-full flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text rounded-t-2xl"
      >
        {/* 4:3 Species Thumbnail with lazy loading, shimmer loader, and graceful fallback */}
        <div className="aspect-[4/3] w-full bg-soft-beige relative overflow-hidden shrink-0">
          {!imgError ? (
            <>
              {!imgLoaded && (
                <div
                  className="absolute inset-0 flex items-center justify-center bg-soft-beige animate-pulse"
                  aria-hidden="true"
                >
                  <Loader2 className="w-5 h-5 animate-spin text-text-muted/70" />
                </div>
              )}
              <Image
                src={observation.photoUrl}
                alt={observation.commonName}
                fill
                unoptimized
                loading="lazy"
                decoding="async"
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-cover transition-[transform,opacity] duration-500 group-hover:scale-105 ${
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
                className={`w-10 h-10 opacity-70 ${style.iconColorClass}`}
              />
            </div>
          )}

          {/* High-contrast Group Category Pill */}
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warm-white/92 text-dark border border-border-strong text-[11px] font-semibold backdrop-blur-sm shadow-xs">
            <GroupIcon
              group={observation.taxonGroup}
              className={`w-3 h-3 shrink-0 ${style.iconColorClass}`}
            />
            <span>{t(style.labelKey)}</span>
          </span>
        </div>

        {/* Card Body */}
        <div className="p-3 sm:p-4 flex flex-col flex-1 w-full gap-2 sm:gap-3">
          <div className="min-w-0">
            <h2 className="font-serif font-bold text-dark text-sm sm:text-base md:text-lg leading-snug line-clamp-2">
              {observation.commonName}
            </h2>
            <p
              className="italic text-[11px] sm:text-xs text-text-muted mt-0.5 truncate"
              title={observation.scientificName}
            >
              {observation.scientificName}
            </p>
          </div>

          {(observation.observedOn || observation.placeGuess) && (
            <div className="mt-auto flex flex-col gap-1 text-[11px] sm:text-xs text-text-secondary min-w-0">
              {observation.observedOn && (
                <span className="truncate">{t("observedOn", { date: observation.observedOn })}</span>
              )}
              {observation.placeGuess && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 text-[11px] text-text-muted truncate"
                  title={observation.placeGuess}
                >
                  <MapPin className="w-3 h-3 shrink-0 text-forest-text" aria-hidden="true" />
                  <span className="truncate">{observation.placeGuess}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </button>

      {/* Footer External Link (kept outside button to avoid nested interactive elements) */}
      <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-2 border-t border-border flex items-center justify-between gap-2">
        <a
          href={observation.observationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-text hover:underline rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
        >
          <span>{t("viewOnINaturalist")}</span>
          <span className="sr-only"> ({observation.commonName})</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
