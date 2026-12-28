"use client";

import { useTranslations } from "next-intl";
import ServiceCard from "@/components/ui/ServiceCard";
import { CONTACTS } from "@/config/site";

export default function HomeDelivery() {
  const t = useTranslations("HomeDelivery");
  const ui = useTranslations("UI");

  return (
    <ServiceCard
      id="home-delivery"
      tone="warning"
      watermarkIcon="ph-package"
      icon={<i className="ph-fill ph-package" aria-hidden="true" />}
      title={t("title")}
      subtitleIcon="ph-user"
      subtitle={t("deliveryName")}
      details={[
        {
          icon: "ph-shopping-cart",
          label: t("items"),
          value: t("foodGroceries"),
        },
        {
          icon: "ph-motorcycle",
          label: t("deliveryFee"),
          value: t("variesDistance"),
        },
      ]}
      actions={
        <a
          href={`tel:${CONTACTS.localDelivery.phoneE164}`}
          aria-label={`${ui("call")} ${t("deliveryName")}`}
          title={ui("call")}
          className="btn-cta-call flex items-center justify-center w-full py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm md:text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning"
        >
          <i className="ph-fill ph-phone text-lg md:text-xl" aria-hidden="true" />
        </a>
      }
    />
  );
}
