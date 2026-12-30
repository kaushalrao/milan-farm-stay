"use client";

import { Minus, Plus } from "lucide-react";

interface QuantityStepperProps {
  value: number;
  onIncrement: () => void;
  onDecrement: () => void;
  itemLabel: string;
  tone?: "coffee" | "forest";
}

export default function QuantityStepper({
  value,
  onIncrement,
  onDecrement,
  itemLabel,
  tone = "coffee",
}: QuantityStepperProps) {
  const isActive = value > 0;

  if (tone === "forest") {
    return (
      <div
        className={`flex items-center rounded-2xl p-1 transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-out)] border shadow-sm ${
          isActive
            ? "bg-forest-solid text-white border-forest-solid dark:ring-1 dark:ring-forest-text/50"
            : "bg-soft-beige text-text-secondary border-border-strong/70"
        }`}
      >
        <button
          type="button"
          onClick={onDecrement}
          disabled={!isActive}
          aria-label={`Decrease quantity for ${itemLabel}`}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
            isActive ? "hover:bg-white/15 cursor-pointer" : "opacity-50 cursor-not-allowed"
          }`}
        >
          <Minus className="w-5 h-5" />
        </button>

        <span
          aria-live="polite"
          className={`w-8 text-center font-bold text-base tabular-nums ${
            isActive ? "text-white" : "text-text-main"
          }`}
        >
          {value}
        </span>

        <button
          type="button"
          onClick={onIncrement}
          aria-label={`Increase quantity for ${itemLabel}`}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
            isActive ? "hover:bg-white/15" : "hover:bg-muted text-text-main"
          }`}
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDecrement}
        disabled={!isActive}
        aria-label={`Decrease ${itemLabel}`}
        className={`relative w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-out)] after:absolute after:-inset-1 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
          isActive
            ? "bg-soft-beige hover:bg-muted text-dark border border-border-strong active:scale-95 shadow-2xs cursor-pointer"
            : "bg-muted text-text-muted/60 border border-border opacity-65 cursor-not-allowed"
        }`}
      >
        <Minus className="w-4 h-4" />
      </button>

      <span aria-live="polite" className="w-8 text-center font-bold text-base text-dark tabular-nums">
        {value}
      </span>

      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Increase ${itemLabel}`}
        className="relative w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center bg-coffee-solid hover:bg-coffee-solid-hover text-coffee-solid-fg shadow-xs active:scale-95 transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-out)] cursor-pointer font-bold after:absolute after:-inset-1 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
      </button>
    </div>
  );
}

