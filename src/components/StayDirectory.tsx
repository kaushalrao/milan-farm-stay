"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { STAYS_DATA, HOST_PHONE } from "@/data/staysData";
import StayCard from "./StayCard";
import PageShareButton from "./PageShareButton";
import ThemeToggle from "./ThemeToggle";

export default function StayDirectory() {
  const t = useTranslations("Stays");
  const [activeFilter, setActiveFilter] = useState<"all" | "2bhk" | "4bhk">("all");

  const filteredStays = useMemo(() => {
    if (activeFilter === "all") return STAYS_DATA;
    return STAYS_DATA.filter((stay) => stay.bhk === activeFilter);
  }, [activeFilter]);

  const generalWhatsappHref = `https://wa.me/91${HOST_PHONE}?text=${encodeURIComponent(
    "Hi Athula, I'd like to inquire about booking a stay at Milan Farm Stay."
  )}`;

  return (
    <div className="min-h-screen bg-cream text-text-main pb-16">
      {/* Top Header - Clean, non-cramped layout on mobile */}
      <header className="sticky top-0 z-40 h-14 bg-warm-white/95 backdrop-blur-md border-b border-border px-4 sm:px-6 flex items-center">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Back Button */}
          <Link
            href="/"
            className="group flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold text-text-main hover:text-airbnb-coral transition-colors shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            <i className="ph-bold ph-arrow-left text-base sm:text-lg transition-transform duration-200 group-hover:-translate-x-1 shrink-0"></i>
            <span>{t("backToHome")}</span>
          </Link>

          {/* Desktop-only Center Title (Hidden on mobile to prevent truncation) */}
          <h1 className="hidden md:block font-serif text-base font-bold text-dark truncate">
            {t("pageHeaderTitle")}
          </h1>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <PageShareButton />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="pt-8 pb-6 sm:pt-12 sm:pb-10 px-4 sm:px-6 text-center">
        <div className="container mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-airbnb-coral border border-airbnb-coral/25 mb-3.5">
            <i className="ph-fill ph-house text-xs"></i>
            {t("officialListingsBadge")}
          </span>
          <h2 className="font-serif text-2xl sm:text-4xl md:text-5xl font-bold text-dark mb-3 tracking-tight">
            {t("heroTitle")}
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-text-secondary leading-relaxed max-w-2xl mx-auto mb-6">
            {t("heroSubtitle")}
          </p>

          {/* Filter Selection Buttons - Single Line on Mobile */}
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 max-w-full overflow-x-auto no-scrollbar py-0.5">
            <button
              onClick={() => setActiveFilter("all")}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
                activeFilter === "all"
                  ? "bg-inverted text-inverted-fg shadow-sm"
                  : "bg-warm-white text-text-secondary hover:text-text-main border border-border-strong/70 hover:border-border-strong"
              }`}
            >
              <span className="hidden sm:inline">{t("filterAll")}</span>
              <span className="sm:hidden">All</span> ({STAYS_DATA.length})
            </button>
            <button
              onClick={() => setActiveFilter("2bhk")}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
                activeFilter === "2bhk"
                  ? "bg-inverted text-inverted-fg shadow-sm"
                  : "bg-warm-white text-text-secondary hover:text-text-main border border-border-strong/70 hover:border-border-strong"
              }`}
            >
              <span className="hidden sm:inline">{t("filter2BHK")}</span>
              <span className="sm:hidden">2 BHK</span> (2)
            </button>
            <button
              onClick={() => setActiveFilter("4bhk")}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 ${
                activeFilter === "4bhk"
                  ? "bg-inverted text-inverted-fg shadow-sm"
                  : "bg-warm-white text-text-secondary hover:text-text-main border border-border-strong/70 hover:border-border-strong"
              }`}
            >
              <span className="hidden sm:inline">{t("filter4BHK")}</span>
              <span className="sm:hidden">4 BHK</span> (1)
            </button>
          </div>
        </div>
      </section>

      {/* Listings: Horizontal Snap Scroll on Mobile, 3-Column Grid on Desktop */}
      <main className="container mx-auto px-4 sm:px-6 max-w-7xl mb-12 sm:mb-16">
        <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-7 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none pb-4 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {filteredStays.map((property, idx) => (
            <div
              key={property.id}
              className="snap-center md:snap-none shrink-0 w-[84vw] max-w-[340px] md:w-auto flex flex-col"
            >
              <StayCard property={property} preload={idx === 0} minimal={true} />
            </div>
          ))}
        </div>

        {/* Mobile Swipe Cue */}
        <div className="flex md:hidden items-center justify-center gap-1.5 text-[11px] text-text-muted mt-1">
          <i className="ph-bold ph-arrows-left-right text-xs"></i>
          <span>{t("swipeToExplore")}</span>
        </div>
      </main>

      {/* Comparison & Property Quick Table */}
      <section className="container mx-auto px-4 sm:px-6 max-w-5xl mb-12 sm:mb-16">
        <div className="bg-warm-white rounded-3xl p-5 sm:p-8 border border-border shadow-xs">
          <div className="text-center mb-6">
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-dark mb-1.5">
              {t("comparisonTitle")}
            </h3>
            <p className="text-xs sm:text-sm text-text-muted">
              {t("comparisonSubtitle")}
            </p>
          </div>

          {/* Mobile Responsive List View (100% visible text, zero truncation) */}
          <div className="sm:hidden divide-y divide-border">
            {STAYS_DATA.map((s) => (
              <div key={s.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-2">
                {/* Title & BHK Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <i className="ph-fill ph-house text-airbnb-coral text-base shrink-0 mt-0.5"></i>
                    <span className="font-bold text-sm text-dark leading-snug">
                      {s.name}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-soft-beige border border-border text-dark text-[11px] font-bold shrink-0">
                    {s.bhkLabel}
                  </span>
                </div>

                {/* Capacity & Action Row */}
                <div className="flex items-center justify-between text-xs text-text-secondary pt-0.5">
                  <span className="flex items-center gap-1 font-medium">
                    <i className="ph-fill ph-users text-airbnb-coral text-xs"></i>
                    <span>{s.maxGuests} {t("guests")}</span>
                    <span className="text-text-muted">•</span>
                    <span>{s.bedrooms} Bed · {s.bathrooms} Bath</span>
                  </span>
                  <a
                    href={s.airbnbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-airbnb-coral hover:underline shrink-0"
                  >
                    <span>{t("viewAirbnb")}</span>
                    <i className="ph-bold ph-arrow-up-right text-[10px]"></i>
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="py-3 px-4 font-semibold">{t("property")}</th>
                  <th className="py-3 px-4 font-semibold">{t("bhkType")}</th>
                  <th className="py-3 px-4 font-semibold">{t("capacity")}</th>
                  <th className="py-3 px-4 font-semibold">{t("bestFor")}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t("action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {STAYS_DATA.map((s) => (
                  <tr key={s.id} className="hover:bg-soft-beige/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-dark">
                      <div className="flex items-center gap-2">
                        <i className="ph-fill ph-house text-airbnb-coral text-base shrink-0"></i>
                        <span>{s.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-soft-beige border border-border text-dark text-[11px] font-bold whitespace-nowrap">
                        {s.bhkLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                      {s.maxGuests} {t("guests")} ({s.bedrooms} Bed · {s.bathrooms} Bath)
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary">
                      {s.bhk === "4bhk" ? t("largeGroupsReunions") : t("couplesSmallFamilies")}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={s.airbnbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-airbnb-coral hover:underline whitespace-nowrap"
                      >
                        <span>{t("viewAirbnb")}</span>
                        <i className="ph-bold ph-arrow-up-right text-[10px]"></i>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* House Rules & Guidelines */}
      <section className="container mx-auto px-4 sm:px-6 max-w-5xl mb-12 sm:mb-16">
        <div className="bg-warm-white rounded-3xl p-5 sm:p-8 border border-border shadow-xs">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-full bg-success-soft text-success flex items-center justify-center shrink-0">
              <i className="ph-fill ph-shield-check text-lg"></i>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-dark">
              {t("houseRulesTitle")}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-success mb-1.5">
                <i className="ph-fill ph-plant text-base"></i>
                <span>{t("ruleVegOnlyTitle")}</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                {t("ruleVegOnlyDesc")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-warning mb-1.5">
                <i className="ph-fill ph-moon-stars text-base"></i>
                <span>{t("rulePeaceTitle")}</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                {t("rulePeaceDesc")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-info mb-1.5">
                <i className="ph-fill ph-tree text-base"></i>
                <span>{t("ruleEstateTitle")}</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                {t("ruleEstateDesc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Host Assistance Card (Inline Banner - High Contrast in Light & Dark Mode) */}
      <section className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="bg-chrome-dark text-white border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-lg">
          <div className="text-center sm:text-left min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#58C48B] mb-1 block">
              {t("needAssistance")}
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-white mb-1">
              {t("chatDirectly")}
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-md">
              {t("chatDirectlyDesc")}
            </p>
          </div>
          <a
            href={generalWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-whatsapp hover:bg-whatsapp-hover text-white rounded-2xl text-xs sm:text-sm font-semibold shadow-md transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <i className="ph-fill ph-whatsapp-logo text-lg"></i>
            <span>{t("whatsappUs")}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
