"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { isIOSDevice, isStandalonePWA } from "@/utils/browser";
import type { BeforeInstallPromptEvent } from "./LazyRootOverlays";

export default function InstallPrompt({
  initialPrompt = null,
}: {
  initialPrompt?: BeforeInstallPromptEvent | null;
}) {
  const pathname = usePathname();
  const t = useTranslations("UI");
  const shouldReduceMotion = useReducedMotion();
  const isStickyCartRoute =
    pathname?.startsWith("/order-food") || pathname?.startsWith("/order-coffee");

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(initialPrompt);
  const [showPrompt, setShowPrompt] = useState(Boolean(initialPrompt));
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (isStandalonePWA()) return;

    if (isIOSDevice()) {
      const timer = window.setTimeout(() => {
        setIsIOS(true);
        setShowPrompt(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    if (initialPrompt) {
      const timer = window.setTimeout(() => {
        setDeferredPrompt(initialPrompt);
        setShowPrompt(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, [initialPrompt]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const isVisible = showPrompt && !isStickyCartRoute;

  useEffect(() => {
    if (isVisible) {
      document.body.classList.add("install-prompt-active");
    } else {
      document.body.classList.remove("install-prompt-active");
    }
    return () => {
      document.body.classList.remove("install-prompt-active");
    };
  }, [isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <m.div
          initial={shouldReduceMotion ? { opacity: 1, y: 0, x: "-50%" } : { opacity: 0, y: 50, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={shouldReduceMotion ? { opacity: 0, x: "-50%" } : { opacity: 0, y: 50, x: "-50%" }}
          transition={shouldReduceMotion ? { duration: 0.01 } : undefined}
          className="fixed left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm"
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 96px)" }}
        >
          <div className="bg-chrome-dark text-white rounded-2xl p-4 shadow-xl flex items-center justify-between gap-4 border border-white/15">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-chrome-dark-elevated rounded-xl flex items-center justify-center shrink-0 border border-white/15 overflow-hidden shadow-sm p-1.5">
                <Image
                  src="/images/logo-emblem-dark.png"
                  alt="Milan Farm"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col flex-1">
                <p className="font-bold text-sm leading-tight">{t("installOfflineApp")}</p>
                <p className="text-xs text-white/75 mt-0.5 leading-tight">
                  {isIOS ? (
                    <>
                      Tap <i className="ph-bold ph-export" aria-hidden="true"></i> Share, then{" "}
                      <strong>Add to Home Screen</strong>
                    </>
                  ) : (
                    t("installOfflineDesc")
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrompt(false)}
                className="relative w-6 h-6 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer after:absolute after:-inset-2.5 after:content-['']"
                aria-label={t("dismissInstallPrompt")}
                title={t("dismissInstallPrompt")}
              >
                <i className="ph-bold ph-x text-[10px] text-white" aria-hidden="true"></i>
              </button>
              {!isIOS && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="bg-white text-chrome-dark px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap hover:bg-white/90 active:scale-95 transition-all shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {t("installButton")}
                </button>
              )}
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
