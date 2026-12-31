"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PageShareButton from "@/components/PageShareButton";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSelect from "@/components/ui/LanguageSelect";

interface SubpageHeaderProps {
  backHref?: string;
  useHistoryBack?: boolean;
  backLabel?: string;
  title?: string;
  subtitle?: string;
  leadingIcon?: ReactNode;
  showLeadingIconOnMobile?: boolean;
  centerTitle?: string;
  maxWidthClass?: string;
  accentHoverClass?: string;
  focusOutlineClass?: string;
  titleColorClass?: string;
  showLanguageSelect?: boolean;
  surfaceClass?: string;
}

export default function SubpageHeader({
  backHref = "/",
  useHistoryBack = false,
  backLabel,
  title,
  subtitle,
  leadingIcon,
  showLeadingIconOnMobile = false,
  centerTitle,
  maxWidthClass = "max-w-6xl",
  accentHoverClass = "hover:text-airbnb-coral",
  focusOutlineClass = "focus-visible:outline-airbnb-coral",
  titleColorClass = "text-dark",
  showLanguageSelect = false,
  surfaceClass = "bg-warm-white/95",
}: SubpageHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined") {
      let hasSameOriginReferrer = false;
      try {
        hasSameOriginReferrer =
          Boolean(document.referrer) &&
          new URL(document.referrer).origin === window.location.origin;
      } catch {
        hasSameOriginReferrer = false;
      }

      const navEntry = window.performance?.getEntriesByType?.("navigation")?.[0] as
        | PerformanceNavigationTiming
        | undefined;
      let navigatedWithinSpa = false;
      if (navEntry?.name) {
        try {
          navigatedWithinSpa = new URL(navEntry.name).pathname !== window.location.pathname;
        } catch {
          navigatedWithinSpa = false;
        }
      }

      if (window.history.length > 1 && (hasSameOriginReferrer || navigatedWithinSpa)) {
        router.back();
        return;
      }
    }
    router.push(backHref);
  };

  return (
    <header
      className={`sticky top-0 z-40 h-14 ${surfaceClass} backdrop-blur-md border-b border-border px-3 sm:px-6 flex items-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]`}
    >
      <div className={`w-full ${maxWidthClass} mx-auto flex items-center justify-between gap-2 sm:gap-3`}>
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          {useHistoryBack ? (
            <button
              type="button"
              onClick={handleBack}
              className={`group flex items-center gap-1.5 p-1.5 sm:p-2 -ml-1 sm:-ml-2 hover:bg-soft-beige rounded-full text-text-main ${accentHoverClass} transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClass}`}
              aria-label={backLabel || "Go back"}
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={backHref}
              aria-label={backLabel || "Go back"}
              className={`group flex items-center gap-1.5 sm:gap-2 p-1.5 -ml-1.5 sm:p-0 sm:ml-0 text-xs sm:text-sm font-semibold text-text-main ${accentHoverClass} transition-colors min-w-0 shrink-0 rounded-full sm:rounded-md hover:bg-soft-beige sm:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClass}`}
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:-translate-x-1 shrink-0" aria-hidden="true" />
              {backLabel && (
                <span className={title ? "hidden sm:inline truncate" : "truncate"}>
                  {backLabel}
                </span>
              )}
            </Link>
          )}

          {leadingIcon && (
            <div className={showLeadingIconOnMobile ? "flex shrink-0" : "hidden sm:flex shrink-0"}>
              {leadingIcon}
            </div>
          )}

          {title && (
            <div className="min-w-0 flex-1">
              <h1 className={`text-sm sm:text-base md:text-lg font-bold ${titleColorClass} leading-tight truncate`}>
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-text-muted font-medium leading-tight truncate">
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {centerTitle && (
          <h1 className="hidden md:block font-serif text-base font-bold text-dark truncate shrink-0">
            {centerTitle}
          </h1>
        )}

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <PageShareButton />
          <ThemeToggle />
          {showLanguageSelect && (
            <LanguageSelect focusClass={focusOutlineClass} compact />
          )}
        </div>
      </div>
    </header>
  );
}

