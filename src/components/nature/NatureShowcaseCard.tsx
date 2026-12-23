"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export default function NatureShowcaseCard() {
  const t = useTranslations("Page");

  return (
    <div
      id="nature-showcase-card"
      className="w-full max-w-5xl lg:max-w-7xl mx-auto scroll-mt-28"
    >
      <Link
        href="/nature"
        prefetch="navigation"
        className="group relative block bg-warm-white rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm hover:shadow-md border border-forest-border transition-all duration-300 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
      >
        {/* Subtle Watermark in Background */}
        <i
          className="ph-fill ph-leaf absolute -right-6 -bottom-6 text-[140px] md:text-[200px] text-forest-text/[0.04] rotate-[-15deg] pointer-events-none transition-transform duration-700 group-hover:scale-110"
          aria-hidden="true"
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-6 relative z-10">
          {/* Header Info */}
          <div className="flex items-center gap-3.5 md:gap-4 text-left min-w-0 flex-1">
            {/* Themed Icon Box */}
            <div className="w-12 h-12 md:w-16 md:h-16 bg-forest-soft text-forest-text rounded-2xl flex items-center justify-center text-[22px] md:text-3xl shadow-sm border border-forest-border shrink-0">
              <i className="ph-fill ph-leaf" aria-hidden="true" />
            </div>

            <div className="flex flex-col min-w-0">
              <h3 className="font-serif text-[17px] md:text-2xl lg:text-xl font-semibold text-dark mb-0.5 md:mb-1 leading-snug md:leading-tight break-words">
                {t("natureCardTitle")}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                <div className="flex items-center gap-1 text-[11px] md:text-sm font-semibold text-forest-text">
                  <i className="ph-fill ph-bird text-xs shrink-0" aria-hidden="true" />
                  <span>{t("natureCardSubtitle")}</span>
                </div>
                <span className="text-text-muted text-xs hidden sm:inline">•</span>
                <span className="text-xs text-text-secondary hidden sm:inline">
                  {t("natureCardLocations")}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-3 md:pt-0 border-t border-forest-border md:border-t-0 relative z-10 w-full md:w-auto shrink-0">
            <div className="flex items-center justify-center gap-2 w-full md:w-auto px-5 py-2.5 md:py-3 bg-inverted text-inverted-fg group-hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold transition-all shadow-sm">
              <i className="ph-fill ph-compass text-base md:text-xl" aria-hidden="true" />
              <span>{t("natureCardCta")}</span>
              <i
                className="ph-bold ph-arrow-right text-xs md:text-sm transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
