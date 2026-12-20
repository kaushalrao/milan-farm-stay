"use client";

import Image from "next/image";

interface AppLogoLoaderProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  overlay?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { ring: "w-12 h-12", img: 28, pad: "p-2.5", text: "text-[11px]" },
  md: { ring: "w-16 h-16", img: 38, pad: "p-3", text: "text-xs" },
  lg: { ring: "w-20 h-20", img: 48, pad: "p-3.5", text: "text-xs" },
} as const;

export default function AppLogoLoader({
  label,
  size = "md",
  overlay = false,
  className = "",
}: AppLogoLoaderProps) {
  const dims = SIZE_MAP[size];

  const content = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
      className={`flex flex-col items-center justify-center gap-2.5 ${className}`}
    >
      <div
        className={`relative ${dims.ring} flex items-center justify-center rounded-full bg-warm-white/90 backdrop-blur-md shadow-md border border-border`}
      >
        {/* Smooth GPU-accelerated SVG orbital ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="absolute inset-0 w-full h-full animate-[spin_0.85s_linear_infinite] will-change-transform"
        >
          <circle
            cx="24"
            cy="24"
            r="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-border-strong/25"
          />
          <circle
            cx="24"
            cy="24"
            r="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="44 100"
            className="text-airbnb-coral"
          />
        </svg>

        {/* Breathing app emblem (light & dark mode) */}
        <div className={`${dims.pad} relative flex items-center justify-center animate-pulse motion-reduce:animate-none`}>
          <Image
            src="/images/logo-emblem.png"
            alt="Milan Farm Stays"
            width={dims.img}
            height={dims.img}
            priority
            className="object-contain dark:hidden"
          />
          <Image
            src="/images/logo-emblem-dark.png"
            alt="Milan Farm Stays"
            width={dims.img}
            height={dims.img}
            priority
            className="object-contain hidden dark:block"
          />
        </div>
      </div>

      {label && (
        <span
          className={`${dims.text} font-semibold text-dark/80 bg-warm-white/90 backdrop-blur-sm px-3 py-0.5 rounded-full border border-border shadow-2xs tracking-wide`}
        >
          {label}
        </span>
      )}
    </div>
  );

  if (overlay) {
    return (
      <div className="absolute inset-0 z-[600] flex items-center justify-center bg-cream/55 backdrop-blur-md pointer-events-none">
        {content}
      </div>
    );
  }

  return content;
}
