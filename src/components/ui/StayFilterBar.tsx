"use client";

import { useTranslations } from "next-intl";
import { STAYS_DATA } from "@/data/staysData";

export type StayFilterValue = "all" | "2bhk" | "4bhk";

interface StayFilterBarProps {
  activeFilter: StayFilterValue;
  onChange: (filter: StayFilterValue) => void;
  size?: "sm" | "md";
  className?: string;
}

const COUNT_2BHK = STAYS_DATA.filter((s) => s.bhk === "2bhk").length;
const COUNT_4BHK = STAYS_DATA.filter((s) => s.bhk === "4bhk").length;

export default function StayFilterBar({
  activeFilter,
  onChange,
  size = "sm",
  className = "",
}: StayFilterBarProps) {
  const t = useTranslations("Stays");

  const options: { value: StayFilterValue; desktopLabel: string; mobileLabel: string; count: number }[] = [
    { value: "all", desktopLabel: t("filterAll"), mobileLabel: "All", count: STAYS_DATA.length },
    { value: "2bhk", desktopLabel: t("filter2BHK"), mobileLabel: "2 BHK", count: COUNT_2BHK },
    { value: "4bhk", desktopLabel: t("filter4BHK"), mobileLabel: "4 BHK", count: COUNT_4BHK },
  ];

  const paddingClass =
    size === "md"
      ? "px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm"
      : "px-3 py-1.5 sm:px-4 sm:py-1.5 text-xs";

  return (
    <div
      className={`flex items-center justify-center gap-1.5 sm:gap-2 max-w-full overflow-x-auto no-scrollbar py-0.5 ${className}`}
      role="group"
      aria-label={t("sectionTitle")}
    >
      {options.map((option) => {
        const isActive = activeFilter === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={`${paddingClass} rounded-full font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
              isActive
                ? "bg-inverted text-inverted-fg shadow-xs"
                : "bg-control text-dark hover:bg-control-hover border border-control-border shadow-[0_1px_2px_rgba(30,29,26,0.07)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
            }`}
          >
            <span className="hidden sm:inline">{option.desktopLabel}</span>
            <span className="sm:hidden">{option.mobileLabel}</span> ({option.count})
          </button>
        );
      })}
    </div>
  );
}

