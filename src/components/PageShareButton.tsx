"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { m, AnimatePresence } from "framer-motion";
import {
  Share2,
  Check,
  Copy,
  X,
  Coffee,
  UtensilsCrossed,
  Car,
  Compass,
  Home,
  ExternalLink,
  Leaf,
} from "lucide-react";
import { SITE_URL } from "@/config/site";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { copyToClipboard, getShareableUrl, openWhatsApp } from "@/utils/browser";

interface PageShareButtonProps {
  className?: string;
  customTitle?: string;
  customUrl?: string;
}

export default function PageShareButton({
  className = "",
  customTitle,
  customUrl,
}: PageShareButtonProps) {
  const t = useTranslations("PageShare");
  const pathname = usePathname() || "/";

  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        setCanNativeShare(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useBodyScrollLock(isOpen);

  // Determine current active URL
  const activeUrl = customUrl
    ? customUrl
    : mounted
      ? getShareableUrl(pathname)
      : `${SITE_URL}${pathname === "/" ? "" : pathname}`;

  // Page-specific details
  const getPageInfo = useCallback(() => {
    if (pathname.includes("/order-coffee")) {
      return {
        title: customTitle || t("pageCoffee"),
        icon: <Coffee className="w-4.5 h-4.5 text-coffee" />,
        iconBg: "bg-coffee-soft",
        shareText: (url: string) => t("coffeeShareText", { url }),
      };
    }
    if (pathname.includes("/order-food")) {
      return {
        title: customTitle || t("pageFood"),
        icon: <UtensilsCrossed className="w-4.5 h-4.5 text-forest-text" />,
        iconBg: "bg-forest-soft",
        shareText: (url: string) => t("foodShareText", { url }),
      };
    }
    if (pathname.includes("/rentals")) {
      return {
        title: customTitle || t("pageRentals"),
        icon: <Car className="w-4.5 h-4.5 text-success" />,
        iconBg: "bg-success-soft",
        shareText: (url: string) => t("rentalsShareText", { url }),
      };
    }
    if (pathname.includes("/stay")) {
      return {
        title: customTitle || t("pageStays"),
        icon: <Home className="w-4.5 h-4.5 text-airbnb-coral" />,
        iconBg: "bg-accent-soft",
        shareText: (url: string) => t("staysShareText", { url }),
      };
    }
    if (pathname.includes("/nature")) {
      return {
        title: customTitle || t("pageNature"),
        icon: <Leaf className="w-4.5 h-4.5 text-forest-text" />,
        iconBg: "bg-forest-soft",
        shareText: (url: string) => t("natureShareText", { url }),
      };
    }
    return {
      title: customTitle || t("pageHome"),
      icon: <Compass className="w-4.5 h-4.5 text-airbnb-coral" />,
      iconBg: "bg-accent-soft",
      shareText: (url: string) => t("homeShareText", { url }),
    };
  }, [pathname, customTitle, t]);

  const pageInfo = getPageInfo();

  // Close modal on Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(activeUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsAppShare = () => {
    openWhatsApp(null, pageInfo.shareText(activeUrl));
    setIsOpen(false);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: pageInfo.title,
          text: pageInfo.shareText(activeUrl),
          url: activeUrl,
        });
        setIsOpen(false);
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.log("Error sharing:", err);
        }
      }
    }
  };

  return (
    <div className="relative shrink-0">
      {/* Trigger Button: Styled to seamlessly match ThemeToggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("shareWithGuest")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={t("shareWithGuest")}
        className={`relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full transition-all shrink-0 cursor-pointer ${
          isOpen
            ? "bg-muted border border-airbnb-coral/50 text-airbnb-coral"
            : "bg-control text-text-main border border-control-border hover:bg-control-hover hover:border-dark/40 hover:text-airbnb-coral shadow-[0_1px_2px_rgba(30,29,26,0.07)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
        } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${className}`}
      >
        <AnimatePresence mode="wait">
          {copied ? (
            <m.div
              key="check"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="text-success"
            >
              <Check className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
            </m.div>
          ) : (
            <m.div
              key="share"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <Share2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
            </m.div>
          )}
        </AnimatePresence>
      </button>

      {/* Share Modal Portal: Rendered directly to document.body to avoid header backdrop-blur containing block bugs */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div
                className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-3 sm:p-4"
                role="dialog"
                aria-modal="true"
                aria-label={t("shareWithGuest")}
              >
                {/* Backdrop Overlay */}
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setIsOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                  aria-hidden="true"
                />

                {/* Modal Card: Centered on desktop, bottom sheet on mobile */}
                <m.div
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="relative w-full max-w-sm rounded-3xl bg-warm-white border border-border shadow-2xl p-4 sm:p-5 text-text-main z-10"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl ${pageInfo.iconBg} flex items-center justify-center shrink-0 shadow-2xs`}
                      >
                        {pageInfo.icon}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm sm:text-base text-dark leading-tight">
                          {t("shareWithGuest")}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-text-muted truncate max-w-[210px]">
                          {pageInfo.title}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label={t("close")}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-dark hover:bg-soft-beige transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-3.5 flex flex-col gap-2.5">
                    {/* Primary: WhatsApp Share */}
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl bg-whatsapp hover:bg-whatsapp-hover text-white font-semibold text-sm shadow-md shadow-whatsapp/25 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
                    >
                      <i className="ph-fill ph-whatsapp-logo text-lg shrink-0" aria-hidden="true" />
                      <span>{t("shareOnWhatsapp")}</span>
                    </button>

                    {/* Secondary: Copy Link Row */}
                    <div className="flex items-center gap-2 p-1.5 bg-soft-beige rounded-2xl border border-border">
                      <input
                        type="text"
                        readOnly
                        value={activeUrl}
                        className="bg-transparent text-xs text-text-secondary px-2.5 py-1.5 w-full focus:outline-none select-all font-mono truncate"
                        aria-label="Page URL"
                      />
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${
                          copied
                            ? "bg-success-solid text-white shadow-xs"
                            : "bg-warm-white text-dark hover:bg-muted border border-border shadow-2xs"
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t("copied")}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t("copyLink")}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Tertiary: Native Device Share (if supported) */}
                    {canNativeShare && (
                      <button
                        type="button"
                        onClick={handleNativeShare}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-medium text-text-secondary hover:text-dark hover:bg-soft-beige border border-border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t("moreOptions")}</span>
                      </button>
                    )}
                  </div>
                </m.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
