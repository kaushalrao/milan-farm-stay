"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import SectionHeading from "./ui/SectionHeading";

export default function StaySection() {
  const t = useTranslations("Stays");

  return (
    <section className="pt-2 md:pt-6 pb-8 md:pb-12 scroll-mt-24" id="stay">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl lg:max-w-7xl">
        <SectionHeading title={t("sectionTitle")} className="mb-4 md:mb-6" />

        {/* Single Editorial Stay Showcase Card (links to /stay) */}
        <div className="group relative overflow-hidden rounded-3xl border border-border shadow-md hover:shadow-xl transition-shadow duration-300 min-h-[340px] sm:min-h-[400px] lg:min-h-[420px] flex flex-col justify-end">
          <Link
            href="/stay"
            prefetch="navigation"
            aria-label={t("heroExploreCta")}
            className="absolute inset-0 z-0"
          >
            <Image
              src="/images/stays/farm-stay-hero.jpg"
              alt="Aerial view of Milan Farm Stay nestled inside a lush 3-acre coffee plantation in Mudigere, Chikmagalur"
              fill
              sizes="(max-width: 768px) 100vw, 1280px"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </Link>

          {/* High-Contrast Bottom Scrim */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10 pointer-events-none"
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

          {/* Bottom Content & CTA */}
          <div className="relative z-10 p-5 sm:p-8 lg:p-10 mt-auto pointer-events-none">
            {/* Compact Trust Meta Strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] sm:text-xs font-medium text-white/90 mb-2.5">
              <span className="inline-flex items-center gap-1">
                <i className="ph-fill ph-star text-[#FF6B70]" aria-hidden="true"></i>
                <span>{t("heroStatRating").replace("★", "")}</span>
              </span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <i className="ph-fill ph-users text-[#58C48B]" aria-hidden="true"></i>
                <span>{t("heroStatGuests")}</span>
              </span>
              <span className="text-white/40 hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <i className="ph-fill ph-plant text-[#58C48B]" aria-hidden="true"></i>
                <span>{t("vegOnly")}</span>
              </span>
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2 tracking-tight max-w-2xl">
              {t("heroTitle")}
            </h3>

            <p className="text-xs sm:text-sm md:text-base text-white/85 leading-relaxed max-w-2xl mb-5 line-clamp-2 sm:line-clamp-none">
              {t("sectionSubtitle")}
            </p>

            {/* Primary Full-Width CTA */}
            <div className="pointer-events-auto">
              <Link
                href="/stay"
                prefetch="navigation"
                className="group/btn w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold bg-white text-[#1E1D1A] hover:bg-white/90 transition-colors shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <i className="ph-fill ph-house text-sm text-[#CC333C]" aria-hidden="true"></i>
                <span>{t("heroExploreCta")}</span>
                <i
                  className="ph-bold ph-arrow-right text-xs transition-transform duration-200 group-hover/btn:translate-x-0.5"
                  aria-hidden="true"
                ></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
