"use client";

import { useLocale } from "next-intl";
import { LOCALE_OPTIONS } from "@/config/site";
import { setLocaleCookie } from "@/utils/browser";

interface LanguageSelectProps {
  focusClass?: string;
  compact?: boolean;
  className?: string;
}

export default function LanguageSelect({
  focusClass = "focus-visible:outline-airbnb-coral",
  compact = false,
  className = "",
}: LanguageSelectProps) {
  const locale = useLocale();

  const sizeClass = compact
    ? "px-1.5 py-1 text-[11px] sm:text-xs rounded-lg"
    : "px-1.5 py-1 sm:px-2 sm:py-1.5 text-xs sm:text-sm md:text-base rounded-md";

  return (
    <select
      value={locale}
      onChange={(e) => setLocaleCookie(e.target.value)}
      className={`bg-warm-white/80 text-text-main font-medium border border-border-strong/70 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 ${focusClass} ${sizeClass} cursor-pointer transition-colors shrink-0 ${className}`}
      aria-label="Select Language"
    >
      {LOCALE_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

