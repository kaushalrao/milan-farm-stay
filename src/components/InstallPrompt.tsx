"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { m, AnimatePresence } from "framer-motion";
import { isIOSDevice, isStandalonePWA } from "@/utils/browser";
import type { BeforeInstallPromptEvent } from "./LazyRootOverlays";

export default function InstallPrompt({
  initialPrompt = null,
}: {
  initialPrompt?: BeforeInstallPromptEvent | null;
}) {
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

  useEffect(() => {
    if (showPrompt) {
      document.body.classList.add("install-prompt-active");
    } else {
      document.body.classList.remove("install-prompt-active");
    }
    return () => {
      document.body.classList.remove("install-prompt-active");
    };
  }, [showPrompt]);

  return (
    <AnimatePresence>
      {showPrompt && (
        <m.div
          initial={{ opacity: 0, y: 50, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 50, x: "-50%" }}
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
                <h4 className="font-bold text-sm leading-tight">Install Offline App</h4>
                <p className="text-xs text-white/75 mt-0.5 leading-tight">
                  {isIOS ? (
                    <>
                      Tap <i className="ph-bold ph-export" aria-hidden="true"></i> Share, then{" "}
                      <strong>Add to Home Screen</strong>
                    </>
                  ) : (
                    "Access your itinerary without network."
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrompt(false)}
                className="w-6 h-6 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                aria-label="Dismiss install prompt"
                title="Dismiss"
              >
                <i className="ph-bold ph-x text-[10px] text-white" aria-hidden="true"></i>
              </button>
              {!isIOS && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="bg-white text-[#141513] px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap hover:bg-white/90 active:scale-95 transition-all shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Install
                </button>
              )}
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
