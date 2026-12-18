"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import ServiceCard from "@/components/ui/ServiceCard";
import { buildWhatsAppUrl } from "@/utils/browser";

interface HostProfileProps {
  id?: string;
  name: string;
  role: string;
  image: string;
  imgClass?: string;
  desc: string;
  years: string;
  phone: string;
}

export default function HostProfile({
  id = "host-profile",
  name,
  role,
  image,
  imgClass = "w-full h-full object-cover",
  desc,
  years,
  phone,
}: HostProfileProps) {
  const ui = useTranslations("UI");

  return (
    <ServiceCard
      id={id}
      tone="default"
      icon={
        <Image
          src={image}
          alt={name}
          fill
          sizes="(max-width: 768px) 48px, 64px"
          loading="lazy"
          className={imgClass}
        />
      }
      iconContainerClassName="w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden shrink-0 ring-2 ring-airbnb-coral/20 ring-offset-2 ring-offset-warm-white relative"
      title={name}
      subtitleIcon="ph-medal"
      subtitle={role}
      details={[
        { icon: "ph-briefcase", label: desc, value: "", mobileBadge: undefined },
        { icon: "ph-clock", label: years, value: "", mobileBadge: undefined },
      ]}
      mobileContent={
        <div className="flex flex-col gap-2.5 bg-soft-beige/60 p-3.5 rounded-xl border border-border">
          <div className="flex items-start gap-2.5 text-dark">
            <i className="ph-fill ph-briefcase text-text-muted text-[17px] mt-0.5 shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-medium leading-snug">{desc}</span>
          </div>
          <div className="flex items-start gap-2.5 text-dark">
            <i className="ph-fill ph-clock text-text-muted text-[17px] mt-0.5 shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-medium leading-snug">{years}</span>
          </div>
        </div>
      }
      actions={
        <div className="flex flex-row gap-2.5 md:gap-3 w-full">
          <a
            href={`tel:+91${phone}`}
            className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 md:py-3 bg-inverted text-inverted-fg hover:opacity-90 active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold transition-all shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            <i className="ph-fill ph-phone text-base md:text-xl" aria-hidden="true" />
            <span>{ui("call")}</span>
          </a>
          <a
            href={buildWhatsAppUrl(`91${phone}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 md:py-3 bg-whatsapp text-white hover:bg-whatsapp-hover active:scale-[0.98] rounded-xl text-xs sm:text-sm md:text-base font-semibold transition-all shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <i className="ph-fill ph-whatsapp-logo text-base md:text-xl" aria-hidden="true" />
            <span>{ui("wa")}</span>
          </a>
        </div>
      }
    />
  );
}
