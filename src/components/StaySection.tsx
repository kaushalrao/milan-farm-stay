"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { STAYS_DATA } from "@/data/staysData";
import StayCard from "./StayCard";
import SectionHeading from "./ui/SectionHeading";
import StayFilterBar, { type StayFilterValue } from "./ui/StayFilterBar";

export default function StaySection() {
  const t = useTranslations("Stays");
  const [activeFilter, setActiveFilter] = useState<StayFilterValue>("all");

  const filteredStays = useMemo(() => {
    if (activeFilter === "all") return STAYS_DATA;
    return STAYS_DATA.filter((stay) => stay.bhk === activeFilter);
  }, [activeFilter]);

  return (
    <section className="pt-2 md:pt-6 pb-8 md:pb-12 scroll-mt-24" id="stay">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
        <SectionHeading title={t("sectionTitle")} className="mb-2.5 md:mb-3" />

        {/* Subtitle */}
        <p className="text-center text-xs md:text-sm text-text-muted max-w-2xl mx-auto mb-5 md:mb-6 leading-relaxed">
          {t("sectionSubtitle")}
        </p>

        <StayFilterBar
          activeFilter={activeFilter}
          onChange={setActiveFilter}
          size="sm"
          className="mb-6"
        />

        {/* Horizontal Scroll Container on Mobile, 3-Column Grid on Desktop */}
        <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none pb-4 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
          {filteredStays.map((property) => (
            <div
              key={property.id}
              className="snap-center md:snap-none shrink-0 w-[84vw] max-w-[340px] md:w-auto flex flex-col"
            >
              <StayCard property={property} minimal={true} />
            </div>
          ))}
        </div>

        {/* Mobile Swipe Hint */}
        <div className="flex md:hidden items-center justify-center gap-1.5 text-[11px] text-text-muted mt-1 mb-4">
          <i className="ph-bold ph-arrows-left-right text-xs"></i>
          <span>{t("swipeToExplore")}</span>
        </div>

        {/* Bottom Banner to dedicated /stay guide */}
        <div className="mt-4 md:mt-8 text-center">
          <Link
            href="/stay"
            prefetch="navigation"
            className="inline-flex items-center gap-2 text-xs md:text-sm font-semibold text-dark hover:text-airbnb-coral transition-colors px-4 py-2 rounded-full border border-control-border hover:border-airbnb-coral/50 bg-control hover:bg-control-hover shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            <span>{t("viewComparisonAndRules")}</span>
            <i className="ph-bold ph-arrow-right text-xs"></i>
          </Link>
        </div>
      </div>
    </section>
  );
}
