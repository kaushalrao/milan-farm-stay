"use client";

import React from "react";
import { LazyMotion, MotionConfig } from "framer-motion";

const loadFeatures = () => import("framer-motion").then((res) => res.domMax);

/** Async-loads Framer Motion domMax features so initial hydration stays lightweight. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
