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
      iconContainerClassName="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shrink-0 ring-2 ring-success/25 ring-offset-2 ring-offset-warm-white relative"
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
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <i className="ph-fill ph-phone text-base md:text-lg shrink-0" aria-hidden="true" />
            <span>{ui("call")}</span>
          </button>
          <Link
            href="/order-food"
            prefetch="navigation"
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 bg-whatsapp text-white hover:bg-whatsapp-hover active:scale-[0.98] rounded-xl text-xs sm:text-sm font-semibold shadow-sm hover:shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-shopping-cart text-base md:text-lg shrink-0" aria-hidden="true" />
            <span>Order</span>
          </Link>
        </div>
      }
    >
      <CookModal isOpen={cookModalOpen} onClose={() => setCookModalOpen(false)} />
    </ServiceCard>
  );
}
