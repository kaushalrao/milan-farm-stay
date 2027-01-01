"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SITE_URL } from "@/config/site";
import { buildWhatsAppUrl, copyToClipboard } from "@/utils/browser";

interface ItineraryShareBannerProps {
  dayNum: number;
  dayLabel: string;
  title: string;
  metaSummary: string;
  stopTitles?: string[];
}

interface DayBannerTheme {
  icon: string;
  badgeIcon: string;
  border: string;
  watermark: string;
  iconBox: string;
  accentText: string;
  divider: string;
  outline: string;
  emoji: string;
}

const DAY_THEMES: Record<number, DayBannerTheme> = {
  1: {
    icon: "ph-steering-wheel",
    badgeIcon: "ph-map-pin",
    border: "border-info-border",
    watermark: "text-info/[0.04]",
    iconBox: "bg-info-soft text-info border-info-border",
    accentText: "text-info",
    divider: "border-info-border",
    outline: "focus-visible:outline-info",
    emoji: "🚗",
  },
  2: {
    icon: "ph-mountains",
    badgeIcon: "ph-compass",
    border: "border-forest-border",
    watermark: "text-forest-text/[0.04]",
    iconBox: "bg-forest-soft text-forest-text border-forest-border",
    accentText: "text-forest-text",
    divider: "border-forest-border",
    outline: "focus-visible:outline-forest-text",
    emoji: "⛰️",
  },
  3: {
    icon: "ph-coffee",
    badgeIcon: "ph-plant",
    border: "border-coffee-border",
    watermark: "text-coffee/[0.04]",
    iconBox: "bg-coffee-soft text-coffee border-coffee-border",
    accentText: "text-coffee",
    divider: "border-coffee-border",
    outline: "focus-visible:outline-coffee",
    emoji: "☕",
  },
  4: {
    icon: "ph-leaf",
    badgeIcon: "ph-compass",
    border: "border-success-border",
    watermark: "text-success/[0.04]",
    iconBox: "bg-success-soft text-success border-success-border",
    accentText: "text-success",
    divider: "border-success-border",
    outline: "focus-visible:outline-success",
    emoji: "🌿",
  },
  5: {
    icon: "ph-compass",
    badgeIcon: "ph-mountains",
    border: "border-warning-border",
    watermark: "text-warning/[0.04]",
    iconBox: "bg-warning-soft text-warning border-warning-border",
    accentText: "text-warning",
    divider: "border-warning-border",
    outline: "focus-visible:outline-warning",
    emoji: "🥾",
  },
};

export default function ItineraryShareBanner({
  dayNum,
  dayLabel,
  title,
  metaSummary,
  stopTitles = [],
}: ItineraryShareBannerProps) {
  const t = useTranslations("ItineraryTimeline");
  const [copied, setCopied] = useState(false);

  const theme = DAY_THEMES[dayNum] || DAY_THEMES[2];
  const shareUrl = `${SITE_URL}/?day=${dayNum}`;
  const highlights = stopTitles
    .filter(Boolean)
    .slice(0, 3)
    .map((name) => `• ${name}`)
    .join("\n");

  const whatsappMessage = [
    `*${dayLabel}: ${title}* — Milan Farm Stays ${theme.emoji}`,
    "",
    `📍 ${metaSummary}`,
    highlights ? `\n${highlights}` : "",
    "",
    `${t("shareWhatsappFooter")}:`,
    shareUrl,
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");

  const whatsappUrl = buildWhatsAppUrl(null, whatsappMessage);

  const handleCopyLink = async () => {
    const runtimeUrl =
      typeof window !== "undefined" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
        ? `${window.location.origin}${window.location.pathname}?day=${dayNum}`
        : shareUrl;

    const ok = await copyToClipboard(runtimeUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const descKey = `shareBannerDesc${dayNum}` as
    | "shareBannerDesc1"
    | "shareBannerDesc2"
    | "shareBannerDesc3"
    | "shareBannerDesc4"
    | "shareBannerDesc5";

  return (
    <div
      id={`itinerary-share-banner-day-${dayNum}`}
      className="w-full mt-5 md:mt-7"
    >
      <div
        className={`group relative bg-warm-white rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm hover:shadow-md border ${theme.border} transition-all duration-300 overflow-hidden`}
      >
        {/* Subtle Watermark in Background */}
        <i
          className={`ph-fill ${theme.icon} absolute -right-6 -bottom-6 text-[140px] md:text-[200px] ${theme.watermark} rotate-[-15deg] pointer-events-none transition-transform duration-700 group-hover:scale-110`}
          aria-hidden="true"
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-6 relative z-10">
          {/* Header & Copy */}
          <div className="flex items-start md:items-center gap-3.5 md:gap-4 text-left min-w-0 flex-1">
            <div
              className={`w-12 h-12 md:w-16 md:h-16 ${theme.iconBox} rounded-full flex items-center justify-center text-[22px] md:text-3xl shadow-sm border shrink-0`}
            >
              <i className={`ph-fill ${theme.icon}`} aria-hidden="true" />
            </div>

            <div className="flex flex-col min-w-0 flex-1">
              <div className={`flex flex-wrap items-center gap-1.5 text-[11px] md:text-xs font-semibold ${theme.accentText} mb-0.5`}>
                <i className={`ph-fill ${theme.badgeIcon} text-xs shrink-0`} aria-hidden="true" />
                <span>{dayLabel}</span>
                <span aria-hidden="true">•</span>
                <span className="truncate">{metaSummary}</span>
              </div>

              <h4 className="font-serif text-[17px] md:text-2xl lg:text-xl font-semibold text-dark leading-snug md:leading-tight break-words">
                {t("shareBannerTitle", { title })}
              </h4>

              <p className="text-xs md:text-sm text-text-secondary mt-1 leading-relaxed">
                {t(descKey)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div
            className={`pt-3 md:pt-0 border-t ${theme.divider} md:border-t-0 relative z-10 w-full md:w-auto shrink-0 grid grid-cols-[1fr_auto] md:flex items-center gap-2 md:gap-2.5`}
          >
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-cta-whatsapp flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm md:text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
            >
              <i className="ph-fill ph-whatsapp-logo text-base md:text-xl shrink-0" aria-hidden="true" />
              <span className="truncate">{t("shareBannerWhatsapp")}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              aria-label={copied ? t("shareBannerCopied") : t("shareBannerCopyLink")}
              className={`btn-cta-secondary flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 md:py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${theme.outline}`}
            >
              <i
                className={`ph-bold ${copied ? "ph-check text-success" : "ph-link"} text-sm md:text-base shrink-0`}
                aria-hidden="true"
              />
              <span>{copied ? t("shareBannerCopied") : t("shareBannerCopyLink")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
