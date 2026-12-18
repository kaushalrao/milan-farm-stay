"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import ServiceCard from "@/components/ui/ServiceCard";

export default function CoffeeShowcaseCard() {
  const t = useTranslations("Page");

  return (
    <ServiceCard
      id="coffee-showcase-card"
      tone="coffee"
      watermarkIcon="ph-coffee"
      icon={<i className="ph-fill ph-coffee" aria-hidden="true" />}
      title={t("coffeeCardTitle")}
      subtitleIcon="ph-plant"
      subtitle={t("coffeeCardSubtitle")}
      expandable={false}
      details={[
        {
          icon: "ph-package",
          label: "Arabica & Robusta",
          value: "Freshly roasted 80:20 blends",
        },
        {
          icon: "ph-tag",
          label: "From ₹150",
          value: "250g, 500g & 1kg packs",
          valueHighlight: true,
        },
      ]}
      actions={
        <Link
          href="/order-coffee"
          prefetch="navigation"
          className="flex items-center justify-center gap-2 w-full py-2.5 md:py-3 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold transition-all shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
        >
          <i className="ph-fill ph-shopping-bag text-base md:text-xl" aria-hidden="true" />
          <span>{t("coffeeCardCta")}</span>
          <i className="ph-bold ph-arrow-right text-xs md:text-sm" aria-hidden="true" />
        </Link>
      }
    />
  );
}
