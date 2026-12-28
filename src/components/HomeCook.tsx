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
      iconContainerClassName="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shrink-0 ring-2 ring-success/25 ring-offset-2 ring-offset-warm-white relative isolate transform-gpu"
      icon={
        <Image
          src="/images/prasad_chef.jpg"
          alt={t("cookName")}
          fill
          sizes="(max-width: 768px) 48px, 64px"
          loading="lazy"
          className="w-full h-full object-cover object-[52%_32%] scale-[1.45]"
        />
      }
      title={t("title")}
      subtitleIcon="ph-chef-hat"
      subtitle={t("cookName")}
      subtitleBadge={
        <div className="inline-flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-0.5 bg-warning-soft text-warning border border-warning-border text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0">
            <i className="ph-fill ph-star text-[9px]" aria-hidden="true" />
            <span>5.0</span>
          </span>
          <span
            title={t("pureVeg")}
            aria-label={t("pureVeg")}
            className="w-3.5 h-3.5 rounded-[3px] border-[1.5px] border-success bg-success-soft flex items-center justify-center shrink-0"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
          </span>
        </div>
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
        <div className="grid grid-cols-2 gap-2 md:gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setCookModalOpen(true)}
            aria-label={`${ui("call")} ${t("cookName")}`}
            title={ui("call")}
            className="btn-cta-call flex items-center justify-center py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <i className="ph-fill ph-phone text-lg md:text-xl shrink-0" aria-hidden="true" />
          </button>
          <Link
            href="/order-food"
            prefetch="navigation"
            className="btn-cta-whatsapp flex items-center justify-center gap-1.5 px-3 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-bowl-food text-base md:text-lg shrink-0" aria-hidden="true" />
            <span className="truncate">{t("orderMeals")}</span>
            <i className="ph-bold ph-arrow-right text-sm shrink-0" aria-hidden="true" />
          </Link>
        </div>
      }
    >
      <CookModal isOpen={cookModalOpen} onClose={() => setCookModalOpen(false)} />
    </ServiceCard>
  );
}
