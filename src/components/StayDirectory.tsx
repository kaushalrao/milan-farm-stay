"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { STAYS_DATA, HOST_PHONE } from "@/data/staysData";
import { CONTACTS, EXTERNAL_LINKS } from "@/config/site";
import { buildWhatsAppUrl } from "@/utils/browser";
import StayCard from "./StayCard";
import StayAvailabilityCalendar from "./StayAvailabilityCalendar";
import SubpageHeader from "./ui/SubpageHeader";
import StayFilterBar, { type StayFilterValue } from "./ui/StayFilterBar";

export default function StayDirectory() {
  const t = useTranslations("Stays");
  const [activeFilter, setActiveFilter] = useState<StayFilterValue>("all");
  const [selectedStayId, setSelectedStayId] = useState<string>(STAYS_DATA[0].id);
  const carouselRef = useRef<HTMLDivElement>(null);
  const scrollRafRef = useRef<number | null>(null);

  const filteredStays = useMemo(() => {
    if (activeFilter === "all") return STAYS_DATA;
    return STAYS_DATA.filter((stay) => stay.bhk === activeFilter);
  }, [activeFilter]);

  const activeCalendarStayId = useMemo(() => {
    if (filteredStays.some((s) => s.id === selectedStayId)) return selectedStayId;
    return filteredStays[0]?.id ?? STAYS_DATA[0].id;
  }, [filteredStays, selectedStayId]);

  // Auto-select the centered villa card when horizontally scrolling on mobile
  const handleCarouselScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = carouselRef.current;
      if (!container || container.scrollWidth <= container.clientWidth) return;

      const containerCenter = container.scrollLeft + container.clientWidth / 2;
      let closestId: string | null = null;
      let closestDist = Infinity;

      const children = container.children;
      for (let i = 0; i < children.length; i++) {
        const el = children[i] as HTMLElement;
        const stayId = el.dataset.stayId;
        if (!stayId) continue;
        const elCenter = el.offsetLeft + el.offsetWidth / 2;
        const dist = Math.abs(elCenter - containerCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = stayId;
        }
      }

      if (closestId) {
        setSelectedStayId(closestId);
      }
    });
  }, []);

  const generalWhatsappHref = buildWhatsAppUrl(
    `91${HOST_PHONE}`,
    "Hi Athula, I'd like to inquire about booking a stay at Milan Farm Stay."
  );

  return (
    <div className="min-h-screen bg-cream text-text-main pb-20">
      <SubpageHeader
        backHref="/"
        backLabel={t("backToHome")}
        centerTitle={t("pageHeaderTitle")}
        maxWidthClass="max-w-7xl"
        showLanguageSelect
      />

      {/* Editorial Aerial Hero */}
      <section className="pt-4 sm:pt-6 pb-6 sm:pb-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-3xl border border-border shadow-lg min-h-[340px] sm:min-h-[440px] lg:min-h-[480px] flex flex-col justify-end">
            <Image
              src="/images/stays/farm-stay-hero.jpg"
              alt="Aerial view of Milan Farm Stay nestled inside a lush 3-acre coffee and arecanut plantation in Mudigere, Chikmagalur"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 1280px"
              className="object-cover object-center"
            />

            {/* High-Contrast Bottom Scrim */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none"
              aria-hidden="true"
            />

            {/* Full-Width Top Gradient Header with Centered Brand Logo */}
            <div className="absolute inset-x-0 top-0 z-10 pointer-events-none bg-gradient-to-b from-black/80 via-black/45 to-transparent pt-5 pb-12 px-5 flex items-center justify-center">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/images/logo-emblem-dark.png"
                  alt="Milan Farm Stay"
                  width={36}
                  height={36}
                  className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0 drop-shadow-sm"
                />
                <span className="font-serif text-sm sm:text-base font-semibold text-white tracking-wide drop-shadow-sm">
                  Milan Farm Stay
                </span>
              </div>
            </div>

            <div className="relative z-10 p-5 sm:p-8 lg:p-10 mt-auto">
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight max-w-2xl">
                {t("heroTitle")}
              </h1>

              <p className="text-xs sm:text-base text-white/85 leading-relaxed max-w-xl line-clamp-3 sm:line-clamp-none">
                {t("heroSubtitle")}
              </p>
            </div>
          </div>

          {/* Structured Location & Estate Stats Card below Hero */}
          <div className="mt-4 p-4 sm:px-6 sm:py-4 rounded-2xl bg-warm-white border border-border shadow-xs">
            {/* Top Row: Location & Directions Action */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-success-soft text-success flex items-center justify-center shrink-0">
                  <i className="ph-fill ph-map-pin text-base" aria-hidden="true"></i>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-dark leading-snug">
                  {t("heroEstateTag")}
                </p>
              </div>

              <a
                href={EXTERNAL_LINKS.stayMapsPrimary}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-soft-beige hover:bg-muted border border-border text-xs font-semibold text-dark transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
              >
                <i className="ph-bold ph-navigation-arrow text-xs text-success" aria-hidden="true"></i>
                <span>{t("heroDirectionsCta")}</span>
                <i className="ph-bold ph-arrow-up-right text-[10px] text-text-muted" aria-hidden="true"></i>
              </a>
            </div>

            {/* Bottom Row: 3 Key Booking Stats (Visible on all screens) */}
            <div className="mt-3.5 pt-3.5 border-t border-border/70 grid grid-cols-3 gap-2 sm:gap-4">
              <div className="flex flex-col sm:flex-row items-center sm:justify-start gap-1 sm:gap-2 text-center sm:text-left">
                <i className="ph-fill ph-star text-airbnb-coral text-sm shrink-0" aria-hidden="true"></i>
                <span className="text-[11px] sm:text-xs font-semibold text-dark leading-tight">
                  {t("heroStatRating").replace("★", "")}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:justify-center gap-1 sm:gap-2 text-center sm:text-left border-x border-border/60 px-1.5 sm:px-4">
                <i className="ph-fill ph-users text-airbnb-coral text-sm shrink-0" aria-hidden="true"></i>
                <span className="text-[11px] sm:text-xs font-medium text-text-secondary leading-tight">
                  {t("heroStatGuests")}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:justify-end gap-1 sm:gap-2 text-center sm:text-left">
                <i className="ph-fill ph-plant text-success text-sm shrink-0" aria-hidden="true"></i>
                <span className="text-[11px] sm:text-xs font-medium text-success leading-tight">
                  {t("vegOnly")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Accommodations Filter & Listings */}
      <main id="accommodations" className="container mx-auto px-4 sm:px-6 max-w-7xl mb-6 sm:mb-10 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-airbnb-coral mb-1">
              <i className="ph-fill ph-house text-xs" aria-hidden="true"></i>
              <span>{t("officialListingsBadge")}</span>
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-dark tracking-tight">
              {t("sectionTitle")}
            </h2>
          </div>

          <StayFilterBar
            activeFilter={activeFilter}
            onChange={setActiveFilter}
            size="md"
          />
        </div>

        {/* Horizontal Snap Scroll on Mobile, 3-Column Grid on Desktop */}
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex md:grid md:grid-cols-3 gap-4 md:gap-7 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none pb-4 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar"
        >
          {filteredStays.map((property, idx) => (
            <div
              key={property.id}
              data-stay-id={property.id}
              className="snap-center md:snap-none shrink-0 w-[84vw] max-w-[340px] md:w-auto flex flex-col"
            >
              <StayCard
                property={property}
                preload={idx === 0}
                minimal={false}
                showLocation={false}
                showVegBadge={false}
                isSelected={property.id === activeCalendarStayId}
                onSelect={() => setSelectedStayId(property.id)}
              />
            </div>
          ))}
        </div>

        {/* Mobile Swipe Cue */}
        <div className="flex md:hidden items-center justify-center gap-1.5 text-[11px] text-text-muted mt-1">
          <i className="ph-bold ph-arrows-left-right text-xs" aria-hidden="true"></i>
          <span>{t("swipeToExplore")}</span>
        </div>
      </main>

      {/* Airbnb-Style Availability Calendar (updates based on selected stay card above) */}
      <StayAvailabilityCalendar
        stays={filteredStays}
        selectedStayId={activeCalendarStayId}
      />

      {/* The Estate Experience (Included Highlights) */}
      <section className="container mx-auto px-4 sm:px-6 max-w-7xl mb-14 sm:mb-16">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-dark mb-2 tracking-tight">
            {t("experienceTitle")}
          </h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {t("experienceSubtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-warm-white rounded-2xl p-5 border border-border">
            <div className="w-10 h-10 rounded-xl bg-success-soft text-success flex items-center justify-center text-lg mb-3.5">
              <i className="ph-fill ph-tree" aria-hidden="true"></i>
            </div>
            <h3 className="font-serif font-bold text-dark text-base mb-1.5">
              {t("exp1Title")}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {t("exp1Desc")}
            </p>
          </div>

          <div className="bg-warm-white rounded-2xl p-5 border border-border">
            <div className="w-10 h-10 rounded-xl bg-coffee-soft text-coffee flex items-center justify-center text-lg mb-3.5">
              <i className="ph-fill ph-fork-knife" aria-hidden="true"></i>
            </div>
            <h3 className="font-serif font-bold text-dark text-base mb-1.5">
              {t("exp2Title")}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {t("exp2Desc")}
            </p>
          </div>

          <div className="bg-warm-white rounded-2xl p-5 border border-border">
            <div className="w-10 h-10 rounded-xl bg-info-soft text-info flex items-center justify-center text-lg mb-3.5">
              <i className="ph-fill ph-wifi-high" aria-hidden="true"></i>
            </div>
            <h3 className="font-serif font-bold text-dark text-base mb-1.5">
              {t("exp3Title")}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {t("exp3Desc")}
            </p>
          </div>

          <div className="bg-warm-white rounded-2xl p-5 border border-border">
            <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning flex items-center justify-center text-lg mb-3.5">
              <i className="ph-fill ph-compass" aria-hidden="true"></i>
            </div>
            <h3 className="font-serif font-bold text-dark text-base mb-1.5">
              {t("exp4Title")}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {t("exp4Desc")}
            </p>
          </div>
        </div>
      </section>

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
                    <i className="ph-fill ph-house text-airbnb-coral text-base shrink-0 mt-0.5" aria-hidden="true"></i>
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
                    <i className="ph-fill ph-users text-airbnb-coral text-xs" aria-hidden="true"></i>
                    <span>{s.maxGuests} {t("guests")}</span>
                    <span className="text-text-muted">•</span>
                    <span>{t("bedBathFormat", { bedrooms: s.bedrooms, bathrooms: s.bathrooms })}</span>
                  </span>
                  <a
                    href={s.airbnbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-airbnb-coral hover:underline shrink-0"
                  >
                    <span>{t("viewAirbnb")}</span>
                    <i className="ph-bold ph-arrow-up-right text-[10px]" aria-hidden="true"></i>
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
                        <i className="ph-fill ph-house text-airbnb-coral text-base shrink-0" aria-hidden="true"></i>
                        <span>{s.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-soft-beige border border-border text-dark text-[11px] font-bold whitespace-nowrap">
                        {s.bhkLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                      {s.maxGuests} {t("guests")} ({t("bedBathFormat", { bedrooms: s.bedrooms, bathrooms: s.bathrooms })})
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
                        <i className="ph-bold ph-arrow-up-right text-[10px]" aria-hidden="true"></i>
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
              <i className="ph-fill ph-shield-check text-lg" aria-hidden="true"></i>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-dark">
              {t("houseRulesTitle")}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-success mb-1.5">
                <i className="ph-fill ph-plant text-base" aria-hidden="true"></i>
                <span>{t("ruleVegOnlyTitle")}</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                {t("ruleVegOnlyDesc")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-warning mb-1.5">
                <i className="ph-fill ph-moon-stars text-base" aria-hidden="true"></i>
                <span>{t("rulePeaceTitle")}</span>
              </div>
              <p className="text-text-secondary leading-relaxed">
                {t("rulePeaceDesc")}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-soft-beige/65 border border-border">
              <div className="flex items-center gap-2 font-bold text-info mb-1.5">
                <i className="ph-fill ph-tree text-base" aria-hidden="true"></i>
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
        <div className="bg-chrome-dark text-white border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="text-center lg:text-left min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#58C48B] mb-1 block">
              {t("needAssistance")}
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-white mb-1.5">
              {t("chatDirectly")}
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-xl">
              {t("chatDirectlyDesc")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <a
              href={generalWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 bg-whatsapp hover:bg-whatsapp-hover text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <i className="ph-fill ph-whatsapp-logo text-lg" aria-hidden="true"></i>
              <span>{t("whatsappUs")}</span>
            </a>
            <a
              href={`tel:${CONTACTS.hostAthula.phoneE164}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 bg-white/10 hover:bg-white/15 text-white border border-white/15 rounded-xl text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <i className="ph-fill ph-phone text-base" aria-hidden="true"></i>
              <span>{t("callHost")}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
