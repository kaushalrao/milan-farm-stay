"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export default function TravelRentalsCard() {
  const t = useTranslations("Page");

  return (
    <div
      id="travel-rentals-card"
      className="w-full max-w-4xl mx-auto scroll-mt-28"
    >
      <Link
        href="/rentals"
        prefetch="navigation"
        className="group relative block bg-warm-white rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm hover:shadow-md border border-success-border transition-all duration-300 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
      >
        {/* Subtle Watermark in Background */}
        <i className="ph-fill ph-moped absolute -right-6 -bottom-6 text-[140px] md:text-[200px] text-success/[0.04] rotate-[-15deg] pointer-events-none transition-transform duration-700 group-hover:scale-110"></i>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-6 relative z-10">
          {/* Header Info */}
          <div className="flex items-center gap-3.5 md:gap-4 text-left min-w-0 flex-1">
            {/* Themed Icon Box matching Food & Delivery cards */}
            <div className="w-12 h-12 md:w-16 md:h-16 bg-success-soft text-success rounded-2xl flex items-center justify-center text-[22px] md:text-3xl shadow-sm border border-success-border shrink-0">
              <i className="ph-fill ph-moped"></i>
            </div>

            <div className="flex flex-col min-w-0">
              <h4 className="font-serif text-[17px] md:text-2xl lg:text-xl font-semibold text-dark mb-0.5 md:mb-1 leading-snug md:leading-tight break-words">
                {t("travelCardTitle")}
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                <div className="flex items-center gap-1 text-[11px] md:text-sm font-semibold text-success">
                  <i className="ph-fill ph-map-pin text-xs shrink-0"></i>
                  <span>{t("travelCardSubtitle")}</span>
                </div>
                <span className="text-text-muted text-xs hidden sm:inline">•</span>
                <span className="text-xs text-text-secondary hidden sm:inline">
                  {t("travelCardLocations")}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-3.5 md:mt-0 pt-3 md:pt-0 border-t border-success-border md:border-t-0 relative z-10 w-full md:w-auto shrink-0">
            <div className="flex items-center justify-center gap-2 w-full md:w-auto px-5 py-2.5 md:py-3 bg-inverted text-inverted-fg group-hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold transition-all shadow-sm">
              <i className="ph-fill ph-steering-wheel text-base md:text-xl"></i>
              <span>{t("travelCardCta")}</span>
              <i className="ph-bold ph-arrow-right text-xs md:text-sm transition-transform duration-200 group-hover:translate-x-0.5"></i>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
