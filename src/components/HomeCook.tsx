"use client";

import { useState } from "react";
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
      icon={<i className="ph-fill ph-cooking-pot" aria-hidden="true" />}
      title={t("title")}
      subtitleIcon="ph-chef-hat"
      subtitle={t("cookName")}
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
        <div className="grid grid-cols-2 md:flex md:flex-col gap-2 md:gap-2.5 w-full">
          <button
            type="button"
            onClick={() => setCookModalOpen(true)}
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <i className="ph-fill ph-phone text-base md:text-xl" aria-hidden="true" />
            <span>{ui("call")}</span>
          </button>
          <Link
            href="/order-food"
            prefetch="navigation"
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 bg-whatsapp text-white hover:bg-whatsapp-hover active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold shadow-sm hover:shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-shopping-cart text-base md:text-xl" aria-hidden="true" />
            <span>Order</span>
            <span className="hidden sm:inline md:hidden lg:inline"> Online</span>
          </Link>
        </div>
      }
    >
      <CookModal isOpen={cookModalOpen} onClose={() => setCookModalOpen(false)} />
    </ServiceCard>
  );
}
