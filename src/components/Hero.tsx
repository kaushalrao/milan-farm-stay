"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { m } from "framer-motion";
import Image from "next/image";
import { AlertTriangle, ChevronRight } from "lucide-react";
import WeatherWidget from "./WeatherWidget";
import { useTranslations } from "next-intl";
import { useScrolled } from "@/hooks/useScrolled";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTravelAdvisories } from "@/hooks/useTravelAdvisories";

const TravelAdvisorySheet = dynamic(() => import("./TravelAdvisorySheet"), {
  ssr: false,
});

export default function Hero() {
  const t = useTranslations("Hero");
  const tAdv = useTranslations("TravelAdvisory");
  const isScrolled = useScrolled(25);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [isAdvisoryOpen, setIsAdvisoryOpen] = useState(false);

  const { status, advisories, fetchedAt, isStale, isLoading, hasMounted, refresh } =
    useTravelAdvisories();

  const urgentAdvisories = advisories.filter(
    (item) => item.severity === "closed" || item.severity === "warning"
  );
  const hasClosedAlert = urgentAdvisories.some((item) => item.severity === "closed");
  const showHeroPill = hasMounted && status === "alerts" && urgentAdvisories.length > 0;

  return (
    <header className="pt-20 sm:pt-24 pb-6 md:pb-12 px-4 lg:px-8 text-center lg:text-left relative">
      <div className="container mx-auto max-w-4xl lg:max-w-7xl lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center">
        {/* Text Content (renders immediately at opacity: 1 for fast FCP/LCP) */}
        <div className="flex flex-col items-center lg:items-start">
          {/* Medium Logo above Heading with FLIP transition to header */}
          <div className="mb-3 sm:mb-4 md:mb-5 flex items-center justify-center lg:justify-start">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
              {!isScrolled && (
                <m.div
                  layoutId="hero-brand-logo-emblem"
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 24,
                    mass: 0.7,
                  }}
                  className="w-full h-full relative"
                >
                  {/* Light mode: Charcoal logo emblem */}
                  <Image
                    src="/images/logo-emblem.png"
                    alt="Milan Farm Stays Logo"
                    width={80}
                    height={80}
                    className="w-full h-full object-contain dark:hidden"
                  />
                  {/* Dark mode: White logo emblem */}
                  <Image
                    src="/images/logo-emblem-dark.png"
                    alt="Milan Farm Stays Logo"
                    width={80}
                    height={80}
                    className="w-full h-full object-contain hidden dark:block"
                  />
                </m.div>
              )}
            </div>
          </div>

          <h1
            className="font-serif text-[40px] md:text-7xl lg:text-[76px] leading-[1.15] md:leading-[1.1] text-dark font-semibold mb-4 md:mb-6 tracking-tight"
            dangerouslySetInnerHTML={{ __html: t("title") }}
          />
          <p className="text-[17px] md:text-2xl lg:text-xl leading-snug text-text-muted max-w-2xl mx-auto lg:mx-0 mb-2 md:mb-4 px-2 lg:px-0 lg:max-w-xl">
            {t("subtitle")}
          </p>
          <div className="w-full max-w-full min-w-0">
            <WeatherWidget />
            {showHeroPill && urgentAdvisories[0] && (
              <div className="mt-2 flex justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={() => setIsAdvisoryOpen(true)}
                  className={`group inline-flex items-center gap-2 max-w-full px-3 py-1.5 rounded-full border backdrop-blur-md text-left transition-all duration-200 cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99] ${
                    hasClosedAlert
                      ? "bg-danger-soft/50 border-danger-border/80 hover:border-danger-solid/60"
                      : "bg-warning-soft/45 border-warning-border/80 hover:border-warning-solid/60"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      hasClosedAlert
                        ? "bg-danger-soft text-danger"
                        : "bg-warning-soft text-warning"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>

                  <span className="min-w-0 flex items-center gap-1.5 text-[12px] sm:text-[12.5px] leading-tight">
                    <span className="font-semibold text-dark shrink-0">
                      {tAdv(urgentAdvisories[0].corridorLabelKey)}
                    </span>
                    <span className="text-text-muted shrink-0">·</span>
                    <span
                      className={`font-medium truncate ${
                        hasClosedAlert ? "text-danger" : "text-warning"
                      }`}
                    >
                      {hasClosedAlert ? tAdv("severityClosed") : tAdv("severityWarning")}
                      {urgentAdvisories.length > 1 ? ` (+${urgentAdvisories.length - 1})` : ""}
                    </span>
                  </span>

                  <ChevronRight
                    className="w-3.5 h-3.5 text-text-muted group-hover:text-dark shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>
        </div>

        {isAdvisoryOpen && (
          <TravelAdvisorySheet
            isOpen={isAdvisoryOpen}
            onClose={() => setIsAdvisoryOpen(false)}
            status={status}
            advisories={advisories}
            fetchedAt={fetchedAt}
            isStale={isStale}
            isLoading={isLoading}
            onRefresh={refresh}
          />
        )}

        {/* Desktop Image Grid (Mounted only at >=1024px so mobile never preloads hidden desktop images) */}
        <div className="hidden lg:grid grid-cols-2 gap-4 relative h-[480px] w-full max-w-[600px] mx-auto">
          {isDesktop && (
            <>
              <div className="flex flex-col gap-4 mt-12">
                <div className="w-full h-[220px] rounded-3xl overflow-hidden shadow-sm group relative">
                  <Image
                    src="/images/trip2.png"
                    alt="Estate View"
                    fill
                    sizes="280px"
                    loading="eager"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="w-full h-[200px] rounded-3xl overflow-hidden shadow-sm group relative">
                  <Image
                    src="/images/trip3.png"
                    alt="Scenic View"
                    fill
                    sizes="280px"
                    loading="eager"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </div>
              <div className="flex flex-col justify-center gap-4">
                <div className="w-full h-[380px] rounded-3xl overflow-hidden shadow-sm group relative">
                  <Image
                    src="/images/trip1.png"
                    alt="Road Trip"
                    fill
                    sizes="280px"
                    loading="eager"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
