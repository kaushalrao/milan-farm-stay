"use client";

import { useState } from "react";
import Link from "next/link";
import { m, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";

export default function NatureShowcaseCard() {
  const [isExpanded, setIsExpanded] = useState(false);
  const t = useTranslations("Page");

  return (
    <div
      id="nature-showcase-card"
      className="w-full max-w-5xl lg:max-w-7xl mx-auto scroll-mt-28"
    >
      <div className="group relative bg-warm-white rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm hover:shadow-md border border-forest-border transition-all duration-300 overflow-hidden">
        {/* Subtle Watermark in Background */}
        <i
          className="ph-fill ph-leaf absolute -right-6 -bottom-6 text-[140px] md:text-[200px] text-forest-text/[0.04] rotate-[-15deg] pointer-events-none transition-transform duration-700 group-hover:scale-110"
          aria-hidden="true"
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-6 relative z-10">
          {/* Header Info (acts as accordion trigger on mobile) */}
          <div
            onClick={() => setIsExpanded((prev) => !prev)}
            className="flex items-center gap-3.5 md:gap-4 text-left min-w-0 flex-1 cursor-pointer md:cursor-default"
          >
            <div className="w-12 h-12 md:w-16 md:h-16 bg-forest-soft text-forest-text rounded-full flex items-center justify-center text-[22px] md:text-3xl shadow-sm border border-forest-border shrink-0">
              <i className="ph-fill ph-leaf" aria-hidden="true" />
            </div>

            <div className="flex flex-col min-w-0 flex-1">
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

            <button
              type="button"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? `Collapse ${t("natureCardTitle")}` : `Expand ${t("natureCardTitle")}`}
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded((prev) => !prev);
              }}
              className="md:hidden shrink-0 pl-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text rounded-full"
            >
              <div
                className={`w-8 h-8 flex items-center justify-center rounded-full bg-soft-beige text-dark transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              >
                <i className="ph-bold ph-caret-down text-[13px]" />
              </div>
            </button>
          </div>

          {/* Mobile Expandable Details */}
          <div className="md:hidden">
            <AnimatePresence initial={false}>
              {isExpanded && (
                <m.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-forest-soft border border-forest-border p-3.5 rounded-xl text-xs text-dark font-medium flex items-center gap-2">
                    <i className="ph-fill ph-bird text-forest-text text-base shrink-0" aria-hidden="true" />
                    <span>{t("natureCardLocations")}</span>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action Button */}
          <div className="pt-3 md:pt-0 border-t border-forest-border md:border-t-0 relative z-10 w-full md:w-auto shrink-0">
            <Link
              href="/nature"
              prefetch="navigation"
              className="btn-cta-call flex items-center justify-center gap-2 w-full md:w-auto px-5 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm md:text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
            >
              <i className="ph-fill ph-compass text-base md:text-xl" aria-hidden="true" />
              <span>{t("natureCardCta")}</span>
              <i
                className="ph-bold ph-arrow-right text-xs md:text-sm transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
