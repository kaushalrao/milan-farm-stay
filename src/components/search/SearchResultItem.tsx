"use client";

import React, { useMemo } from "react";
import { SearchItem } from "@/types/search";

interface SearchResultItemProps {
  id?: string;
  item: SearchItem;
  isSelected: boolean;
  query: string;
  onSelect: (item: SearchItem) => void;
}

export default function SearchResultItem({
  id,
  item,
  isSelected,
  query,
  onSelect,
}: SearchResultItemProps) {
  // Highlight matched substrings in title (avoid stateful /g regex.test inside map)
  const highlightedTitle = useMemo(() => {
    const q = query.trim();
    if (!q) return item.title;
    const lowerQ = q.toLowerCase();
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = item.title.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === lowerQ ? (
            <span key={i} className="text-airbnb-coral font-bold underline underline-offset-2">
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  }, [item.title, query]);

  // Category badge colors
  const badgeClasses = useMemo(() => {
    switch (item.category) {
      case "itinerary":
        return "bg-success-soft text-success border-success-border";
      case "food":
        return "bg-warning-soft text-warning border-warning-border";
      case "rentals":
        return "bg-info-soft text-info border-info-border";
      case "actions":
      default:
        return "bg-accent-soft text-airbnb-coral border-airbnb-coral/25";
    }
  }, [item.category]);

  return (
    <div
      id={id}
      role="option"
      aria-selected={isSelected}
      onClick={() => onSelect(item)}
      className={`group relative flex items-center justify-between gap-3 px-3.5 py-3 md:py-3.5 rounded-2xl cursor-pointer transition-all select-none ${
        isSelected
          ? "bg-soft-beige shadow-xs ring-1 ring-airbnb-coral/40"
          : "hover:bg-soft-beige/60"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Category Icon */}
        <div
          className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
            isSelected ? "scale-105" : "group-hover:scale-105"
          } ${badgeClasses} border`}
        >
          <i className={`ph text-lg md:text-xl ${item.icon || "ph-sparkle"}`}></i>
        </div>

        {/* Text info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <h4 className="text-sm md:text-base font-medium text-text-main truncate">
              {highlightedTitle}
            </h4>
            {item.badge && (
              <span
                className={`hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${badgeClasses}`}
              >
                {item.badge}
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted truncate leading-relaxed">
            {item.description}
          </p>
        </div>
      </div>

      {/* Right Action Hint / Arrow */}
      <div className="flex items-center gap-2 shrink-0">
        {isSelected && (
          <kbd className="hidden md:inline-flex items-center text-[10px] font-semibold text-text-secondary bg-warm-white border border-border px-1.5 py-0.5 rounded shadow-2xs">
            ↵
          </kbd>
        )}
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center text-text-muted transition-all ${
            isSelected
              ? "text-airbnb-coral translate-x-0.5"
              : "group-hover:text-text-main group-hover:translate-x-0.5"
          }`}
        >
          {item.action.type === "external" ? (
            <i className="ph-bold ph-arrow-up-right text-sm"></i>
          ) : (
            <i className="ph-bold ph-arrow-right text-sm"></i>
          )}
        </div>
      </div>
    </div>
  );
}

