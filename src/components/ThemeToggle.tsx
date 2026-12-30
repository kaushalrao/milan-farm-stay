"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Sun, Moon } from "lucide-react";
import { m, useReducedMotion } from "framer-motion";

export default function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  // useEffect only runs on the client, so now we can safely show the UI
  useEffect(() => {
    const timeout = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timeout);
  }, []);

  if (!mounted) {
    return (
      <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 flex items-center justify-center rounded-full border border-border-strong/70 shrink-0">
        <div className="w-4 h-4 bg-muted rounded-full animate-pulse" />
      </div>
    );
  }

  const isDark = resolvedTheme === "dark";

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = isDark ? "light" : "dark";
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    // Use native View Transitions API on Desktop & Android Chrome for zero-jank GPU circular reveal
    if (!isIOS && doc.startViewTransition) {
      if (shouldReduceMotion) {
        doc.startViewTransition(() => {
          flushSync(() => setTheme(nextTheme));
        });
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => {
        flushSync(() => setTheme(nextTheme));
      });

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
      return;
    }

    // iOS WebKit & legacy browser fallback: flush transition class before toggling .dark so WebKit interpolates
    if (!shouldReduceMotion) {
      document.documentElement.classList.add("theme-transitioning");
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-transitioning");
      }, 320);

      const rect = e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const size = maxRadius * 2;
      const ripple = document.createElement("div");
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.position = "fixed";
      ripple.style.left = `${x - maxRadius}px`;
      ripple.style.top = `${y - maxRadius}px`;
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.borderRadius = "9999px";
      ripple.style.pointerEvents = "none";
      ripple.style.zIndex = "9999";
      ripple.style.willChange = "transform, opacity";
      ripple.style.transform = "scale(0.02)";
      ripple.style.opacity = "0.95";
      ripple.style.background =
        nextTheme === "dark"
          ? "radial-gradient(circle, rgba(19, 21, 18, 0.48) 0%, rgba(19, 21, 18, 0.18) 60%, transparent 100%)"
          : "radial-gradient(circle, rgba(245, 242, 233, 0.58) 0%, rgba(245, 242, 233, 0.22) 60%, transparent 100%)";
      document.body.appendChild(ripple);

      // Flush layout & switch theme on next frame so iOS WebKit has a "before" frame to transition from
      void ripple.offsetWidth;
      window.requestAnimationFrame(() => {
        setTheme(nextTheme);
        ripple.style.transition =
          "transform 420ms cubic-bezier(0.23, 1, 0.32, 1), opacity 420ms cubic-bezier(0.23, 1, 0.32, 1)";
        ripple.style.transform = "scale(1)";
        ripple.style.opacity = "0";
      });
      window.setTimeout(() => ripple.remove(), 460);
      return;
    }

    setTheme(nextTheme);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-control text-text-main border border-control-border hover:bg-control-hover hover:border-dark/40 shadow-[0_1px_2px_rgba(30,29,26,0.07)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 shrink-0 cursor-pointer after:absolute after:-inset-1.5 after:content-['']"
      aria-label="Toggle Dark Mode"
    >
      <div className="relative w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 flex items-center justify-center">
        <m.div
          initial={false}
          animate={{
            scale: isDark ? 0.65 : 1,
            opacity: isDark ? 0 : 1,
            rotate: isDark ? -90 : 0,
          }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="absolute"
        >
          <Sun className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" aria-hidden="true" />
        </m.div>

        <m.div
          initial={false}
          animate={{
            scale: isDark ? 1 : 0.65,
            opacity: isDark ? 1 : 0,
            rotate: isDark ? 0 : 90,
          }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="absolute"
        >
          <Moon className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" aria-hidden="true" />
        </m.div>
      </div>
    </button>
  );
}
