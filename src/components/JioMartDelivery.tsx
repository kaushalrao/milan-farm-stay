"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import ServiceCard from "@/components/ui/ServiceCard";
import { EXTERNAL_LINKS } from "@/config/site";

export default function JioMartDelivery() {
  const t = useTranslations("JioMart");

  return (
    <ServiceCard
      id="jiomart-delivery"
      tone="info"
      watermarkIcon="ph-shopping-bag"
      icon={
        <Image
          src="/images/jiomart-logo.png"
          alt="JioMart"
          width={64}
          height={64}
          className="w-full h-full object-contain rounded-full"
        />
      }
      iconContainerClassName="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shadow-sm border border-info-border shrink-0 bg-white flex items-center justify-center p-1.5 isolate transform-gpu"
      title={t("title")}
      subtitleIcon="ph-truck"
      subtitle={t("deliveryName")}
      details={[
        {
          icon: "ph-house-line",
          label: t("homeDelivery"),
          value: t("homeDeliveryDesc"),
          mobileBadge: "Direct to Stay",
        },
        {
          icon: "ph-basket",
          label: t("items"),
          value: t("itemsDesc"),
          mobileBadge: "Groceries & Snacks",
        },
      ]}
      actions={
        <div className="grid grid-cols-2 gap-2">
          <a
            href={EXTERNAL_LINKS.jiomartPlayStore}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 px-2 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
            title="Download JioMart on Google Play"
          >
            <i
              className="ph-fill ph-google-play-logo text-base md:text-lg text-[#58C48B] dark:text-[#157347] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{t("playStore")}</span>
          </a>

          <a
            href={EXTERNAL_LINKS.jiomartAppStore}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 py-2.5 md:py-3 px-2 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
            title="Download JioMart on Apple App Store"
          >
            <i className="ph-fill ph-apple-logo text-base md:text-lg shrink-0" aria-hidden="true" />
            <span className="truncate">{t("appStore")}</span>
          </a>
        </div>
      }
    />
  );
}
