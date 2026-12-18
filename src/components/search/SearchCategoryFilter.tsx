"use client";

import React from "react";
import { SearchCategory } from "@/types/search";
import { useTranslations } from "next-intl";

interface CategoryOption {
  id: SearchCategory;
  labelKey: "all" | "itinerary" | "food" | "rentals" | "actions";
  icon: string;
}

const CATEGORIES: CategoryOption[] = [
  { id: "all", labelKey: "all", icon: "ph-sparkle" },
  { id: "itinerary", labelKey: "itinerary", icon: "ph-map-pin" },
  { id: "food", labelKey: "food", icon: "ph-cooking-pot" },
  { id: "rentals", labelKey: "rentals", icon: "ph-moped" },
  { id: "actions", labelKey: "actions", icon: "ph-lightning" },
];

interface SearchCategoryFilterProps {
  activeCategory: SearchCategory;
  onSelectCategory: (category: SearchCategory) => void;
  counts?: Partial<Record<SearchCategory, number>>;
}

export default function SearchCategoryFilter({
  activeCategory,
  onSelectCategory,
  counts,
}: SearchCategoryFilterProps) {
  const tSearch = useTranslations("Search");

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 px-4 md:px-6 border-b border-border text-xs">
      {CATEGORIES.map((cat) => {
        const isActive = activeCategory === cat.id;
        const count = counts?.[cat.id];
        const label = tSearch(cat.labelKey);

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
              isActive
                ? "bg-inverted text-inverted-fg shadow-xs"
                : "bg-soft-beige/80 text-text-secondary hover:text-text-main hover:bg-muted"
            }`}
          >
            <i className={`ph ${cat.icon} text-sm ${isActive ? "text-accent" : ""}`}></i>
            <span>{label}</span>
            {typeof count === "number" && count > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                  isActive
                    ? "bg-inverted-fg/20 text-inverted-fg"
                    : "bg-muted text-text-secondary"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
