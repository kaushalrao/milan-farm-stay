"use client";

import Image from "next/image";
import { StayProperty } from "@/data/staysData";
import { useTranslations } from "next-intl";
import { buildWhatsAppUrl } from "@/utils/browser";
import { ButtonLink, IconLink } from "./ui/Button";

interface StayCardProps {
  property: StayProperty;
  preload?: boolean;
  priority?: boolean;
  minimal?: boolean;
  showLocation?: boolean;
  showVegBadge?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
}

export default function StayCard({
  property,
  preload,
  priority,
  minimal = false,
  showLocation = true,
  showVegBadge = true,
  isSelected = false,
  onSelect,
}: StayCardProps) {
  const t = useTranslations("Stays");
  const shouldPreload = preload ?? priority ?? false;

  const whatsappHref = buildWhatsAppUrl(`91${property.hostPhone}`, property.whatsappMessage);

  return (
    <div
      onClick={onSelect}
      className={`group relative overflow-hidden rounded-3xl bg-warm-white border text-text-main flex flex-col justify-between shadow-sm hover:shadow-xl transition-[box-shadow,border-color] duration-200 ease-[var(--ease-out)] h-full ${
        onSelect ? "cursor-pointer" : ""
      } ${
        isSelected
          ? "border-airbnb-coral ring-2 ring-airbnb-coral/35"
          : "border-border"
      }`}
    >
      {/* TOP: Image with Floating Badges & Theme-Aware Color Bleed */}
      <div className="relative w-full aspect-16/11 sm:aspect-16/10 overflow-hidden shrink-0">
        <a
          href={property.airbnbUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${property.name} - ${t("viewOnAirbnb")}`}
          className="relative block w-full h-full cursor-pointer"
        >
          <Image
            src={property.coverImage}
            alt={property.name}
            fill
            sizes="(max-width: 768px) 85vw, (max-width: 1200px) 50vw, 33vw"
            preload={shouldPreload}
            loading={shouldPreload ? "eager" : "lazy"}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />

          {/* Top Subtle Gradient for Floating Badges (always dark on top of photo) */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/60 via-black/20 to-transparent pointer-events-none" />

          {/* Hover Overlay Hint */}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 text-xs font-semibold shadow-lg transform [@media(hover:hover)_and_(pointer:fine)]:translate-y-2 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 transition-[transform,opacity] duration-200 ease-[var(--ease-out)]">
              <i className="ph-fill ph-house text-[#FF6B70] text-xs"></i>
              {t("viewPhotosOnAirbnb")}
              <i className="ph-bold ph-arrow-up-right text-[10px]"></i>
            </span>
          </div>
        </a>

        {/* Floating Top Badges (High contrast on top of photo in both themes) */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
          {/* BHK Pill */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-black/55 backdrop-blur-md text-white border border-white/15 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#58C48B] animate-pulse"></span>
            {property.bhkLabel}
          </span>

          {/* Rating / Badge Pill */}
          <div className="flex items-center gap-1.5">
            {property.rating && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-black/55 backdrop-blur-md text-white border border-white/15 shadow-sm">
                <i className="ph-fill ph-star text-[#FF6B70] text-xs"></i>
                <span>{property.rating}</span>
                {property.isGuestFavorite && (
                  <span className="text-[10px] text-white/85 font-normal ml-0.5">
                    · {t("guestFavorite")}
                  </span>
                )}
              </span>
            )}
            {!property.rating && property.badge && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-success-solid/95 text-white backdrop-blur-md border border-white/15 shadow-sm">
                {property.badge}
              </span>
            )}
          </div>
        </div>

        {/* Theme-Adaptive Color Bleed: seamlessly fades photo edge into card surface */}
        <div className="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-b from-transparent via-warm-white/30 to-warm-white pointer-events-none" />
      </div>

      {/* BOTTOM: Seamless Card Content */}
      <div className="p-4 sm:p-5 pt-2.5 flex-1 flex flex-col justify-between gap-3 bg-warm-white">
        <div>
          {/* Location & Pure Veg Tag (only shown when enabled) */}
          {(showLocation || showVegBadge) && (
            <div className="flex items-center justify-between text-xs text-text-secondary mb-2">
              {showLocation && (
                <span className="flex items-center gap-1.5 truncate max-w-[65%] font-medium text-text-main">
                  <i className="ph-fill ph-map-pin text-airbnb-coral shrink-0 text-xs" aria-hidden="true"></i>
                  <span className="truncate">{property.location}</span>
                </span>
              )}
              {showVegBadge && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success bg-success-soft border border-success-border px-2 py-0.5 rounded-full shrink-0">
                  <i className="ph-fill ph-plant text-success" aria-hidden="true"></i>
                  {t("vegOnly")}
                </span>
              )}
            </div>
          )}

          {/* Title */}
          <a
            href={property.airbnbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block group/title mb-2"
          >
            <h3 className="font-serif text-lg sm:text-xl font-bold text-dark group-hover/title:text-airbnb-coral transition-colors leading-tight line-clamp-2">
              {property.name}
            </h3>
          </a>

          {/* Specs Metabar with Icons */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-secondary font-medium">
            <span className="flex items-center gap-1 text-text-main">
              <i className="ph-fill ph-users text-airbnb-coral text-xs"></i>
              {property.maxGuests} {t("guests")}
            </span>
            <span className="text-text-muted">•</span>
            <span className="flex items-center gap-1 text-text-main">
              <i className="ph-fill ph-bed text-airbnb-coral text-xs"></i>
              {property.bedrooms} {t("bedrooms")}
            </span>
            <span className="text-text-muted">•</span>
            <span className="flex items-center gap-1 text-text-main">
              <i className="ph-fill ph-shower text-airbnb-coral text-xs"></i>
              {property.bathrooms} {t("bathrooms")}
            </span>
          </div>

          {/* Non-minimal Highlights (only on /stay directory if minimal is false) */}
          {!minimal && (
            <ul className="space-y-1 mt-3 pt-3 text-[11px] text-text-secondary border-t border-border">
              {property.highlights.slice(0, 2).map((hl, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <i className="ph-bold ph-check text-success text-xs mt-0.5 shrink-0"></i>
                  <span className="line-clamp-1">{hl}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Button Row */}
        <div className="pt-3 flex items-center gap-2 border-t border-border">
          {/* Primary Pill Button: Book on Airbnb */}
          <ButtonLink
            href={property.airbnbUrl}
            variant="primary"
            shape="pill"
            leftIcon={<i className="ph-fill ph-house text-sm" aria-hidden="true"></i>}
            rightIcon={
              <i
                className="ph-bold ph-arrow-up-right text-[11px] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                aria-hidden="true"
              ></i>
            }
            className="flex-1 py-2.5 px-4 text-xs sm:text-sm shadow-md hover:shadow-lg group/btn leading-tight"
          >
            <span>{t("bookOnAirbnb")}</span>
          </ButtonLink>

          {/* Direct WhatsApp Quick Inquiry */}
          <IconLink
            href={whatsappHref}
            tone="subtle"
            size="md"
            className="hover:bg-whatsapp text-success hover:text-white border border-border-strong transition-all duration-200 active:scale-95 shadow-2xs focus-visible:outline-whatsapp"
            title={t("inquireOnWhatsapp")}
            aria-label={t("inquireOnWhatsapp")}
          >
            <i className="ph-fill ph-whatsapp-logo text-lg" aria-hidden="true"></i>
          </IconLink>
        </div>
      </div>
    </div>
  );
}
