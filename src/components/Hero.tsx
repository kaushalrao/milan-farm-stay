"use client";
import { useEffect, useState } from "react";
import { m } from "framer-motion";
import Image from "next/image";
import WeatherWidget from "./WeatherWidget";
import { useTranslations } from "next-intl";
import { useScrolled } from "@/hooks/useScrolled";

export default function Hero() {
  const t = useTranslations("Hero");
  const isScrolled = useScrolled(25);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <header className="pt-16 sm:pt-20 md:pt-24 pb-6 md:pb-12 px-4 lg:px-8 text-center lg:text-left relative">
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
            className="font-serif text-[40px] md:text-7xl lg:text-[76px] leading-[1.05] md:leading-[1.1] lg:leading-[1.05] text-dark font-semibold mb-4 md:mb-6 tracking-tight"
            dangerouslySetInnerHTML={{ __html: t("title") }}
          />
          <p className="text-[17px] md:text-2xl lg:text-xl leading-snug text-text-muted max-w-2xl mx-auto lg:mx-0 mb-2 md:mb-4 px-2 lg:px-0 lg:max-w-xl">
            {t("subtitle")}
          </p>
          <div className="lg:w-full">
            <WeatherWidget />
          </div>
        </div>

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
              <div className="flex flex-col gap-4">
                <div className="w-full h-[320px] rounded-3xl overflow-hidden shadow-sm group relative">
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
