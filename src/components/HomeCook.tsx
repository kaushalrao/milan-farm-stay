"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import ServiceCard from "@/components/ui/ServiceCard";
import CookModal from "./CookModal";

export default function HomeCook() {
  const [cookModalOpen, setCookModalOpen] = useState(false);
  const t = useTranslations("HomeCook");
  const ui = useTranslations("UI");

  return (
    <ServiceCard
      id="home-cook"
      tone="success"
      watermarkIcon="ph-leaf"
      iconContainerClassName="w-12 h-12 md:w-16 md:h-16 rounded-2xl shrink-0 ring-2 ring-success/25 ring-offset-2 ring-offset-warm-white relative"
      icon={
        <>
          <div className="w-full h-full rounded-2xl overflow-hidden relative">
            <Image
              src="/images/prasad_chef.jpg"
              alt={t("cookName")}
              fill
              sizes="(max-width: 768px) 48px, 64px"
              loading="lazy"
              className="w-full h-full object-cover object-[52%_32%] scale-[1.45]"
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 w-5 h-5 md:w-6 md:h-6 rounded-full bg-success-solid text-white ring-2 ring-warm-white flex items-center justify-center shadow-xs"
          >
            <i className="ph-fill ph-leaf text-[10px] md:text-xs" />
          </span>
        </>
      }
      title={t("title")}
      subtitleIcon="ph-chef-hat"
      subtitle={t("cookName")}
      headerBadges={
        <>
          <span className="inline-flex items-center gap-1 bg-success-soft text-success border border-success-border text-[10.5px] font-semibold px-2 py-0.5 rounded-full">
            {t("pureVeg")}
          </span>
          <span className="inline-flex items-center gap-1 bg-warning-soft text-warning border border-warning-border text-[10.5px] font-bold px-2 py-0.5 rounded-full tabular-nums">
            <i className="ph-fill ph-star text-[10px]" aria-hidden="true" />
            <span>5.0</span>
          </span>
        </>
      }
      details={[
        {
          icon: "ph-coffee",
          label: t("breakfast"),
          value: t("complementary"),
          valueHighlight: true,
        },
        {
          icon: "ph-bowl-food",
          label: t("lunch"),
          value: t("preOrder4hrs"),
        },
        {
          icon: "ph-moon-stars",
          label: t("dinner"),
          value: t("preOrder4hrs"),
        },
      ]}
      actions={
        <div className="grid grid-cols-[auto_1fr] gap-2 md:gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setCookModalOpen(true)}
            className="btn-cta-call flex items-center justify-center gap-1.5 px-4 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <i className="ph-fill ph-phone text-base md:text-lg shrink-0" aria-hidden="true" />
            <span>{ui("call")}</span>
          </button>
          <Link
            href="/order-food"
            prefetch="navigation"
            className="btn-cta-whatsapp flex items-center justify-center gap-1.5 px-4 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-bowl-food text-base md:text-lg shrink-0" aria-hidden="true" />
            <span>{t("orderMeals")}</span>
            <i className="ph-bold ph-arrow-right text-sm shrink-0" aria-hidden="true" />
          </Link>
        </div>
      }
    >
      <CookModal isOpen={cookModalOpen} onClose={() => setCookModalOpen(false)} />
    </ServiceCard>
  );
}
