"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { m, useReducedMotion } from "framer-motion";

const Chef3DCanvas = dynamic(() => import("./Chef3DCanvas"), {
  ssr: false,
});

interface Chef3DMascotProps {
  message?: string;
  showBubble?: boolean;
  size?: "hero" | "compact";
  className?: string;
}

/**
 * Real-Time WebGL 3D Brand Chef Mascot for Milan Farm Stays.
 * Loads the rigged GLB model at /models/chef-mascot.glb via Three.js GLTFLoader.
 */
export default function Chef3DMascot({
  message = "Hungry? Let's get something delicious!",
  showBubble = true,
  size = "hero",
  className = "",
}: Chef3DMascotProps) {
  const shouldReduceMotion = useReducedMotion();
  const [modelMissing, setModelMissing] = useState(false);
  const [waveBoostSignal, setWaveBoostSignal] = useState(0);

  if (modelMissing) {
    return null;
  }

  const handleTap = () => {
    if (!shouldReduceMotion) {
      setWaveBoostSignal((prev) => prev + 1);
    }
  };

  const sizeClasses =
    size === "hero"
      ? "w-[164px] h-[176px] sm:w-[210px] sm:h-[224px]"
      : "w-[112px] h-[120px] sm:w-[132px] sm:h-[140px]";

  return (
    <div className={`relative flex flex-col items-center select-none shrink-0 ${className}`}>
      {/* Minimal, Elegant Speech Bubble */}
      {showBubble && message && (
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: "easeOut" }}
          className="relative mb-0.5 sm:mb-1 bg-warm-white/95 backdrop-blur-sm border border-border text-text-main text-[11px] sm:text-xs font-semibold px-3 py-1 rounded-full shadow-xs text-center whitespace-nowrap z-10"
        >
          <span>{message}</span>
          <span
            aria-hidden="true"
            className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-warm-white border-r border-b border-border rotate-45"
          />
        </m.div>
      )}

      {/* Interactive Real-Time 3D WebGL Chef */}
      <button
        type="button"
        onClick={handleTap}
        aria-label="Milan Farm Stays 3D Chef Mascot waving hello. Tap to wave."
        className={`relative ${sizeClasses} cursor-pointer focus-visible:outline-2 focus-visible:outline-forest-text focus-visible:outline-offset-4 rounded-3xl flex items-center justify-center`}
      >
        {/* Soft Warm Studio Halo */}
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full bg-gradient-to-tr from-forest-soft/50 via-amber-100/25 to-transparent blur-2xl pointer-events-none"
        />

        <Chef3DCanvas
          modelUrl="/models/chef-mascot.glb"
          waveBoostSignal={waveBoostSignal}
          onModelUnavailable={() => setModelMissing(true)}
        />
      </button>
    </div>
  );
}
