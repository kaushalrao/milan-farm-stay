"use client";

import React, { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Share2,
  Coffee,
  UtensilsCrossed,
  Car,
  Compass,
  Home,
  ExternalLink,
  Leaf,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { SITE_URL } from "@/config/site";
import { getShareableUrl, openWhatsApp } from "@/utils/browser";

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
        <Share2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
      </button>

      {/* Share Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        align="bottom-sheet"
        maxWidthClass="max-w-sm"
        ariaLabel={t("shareWithGuest")}
        className="p-4 sm:p-5 text-text-main"
      >
        <Modal.Header
          icon={
            <div
              className={`w-8 h-8 rounded-xl ${pageInfo.iconBg} flex items-center justify-center shrink-0 shadow-2xs`}
            >
              {pageInfo.icon}
            </div>
          }
          title={t("shareWithGuest")}
          subtitle={pageInfo.title}
          onClose={() => setIsOpen(false)}
          closeLabel={t("close")}
          className="pb-3 border-b border-border"
        />

        <Modal.Body className="mt-3.5 flex flex-col gap-2.5">
          <Button
            variant="whatsapp"
            fullWidth
            onClick={handleWhatsAppShare}
            leftIcon={<i className="ph-fill ph-whatsapp-logo text-lg shrink-0" aria-hidden="true" />}
          >
            {t("shareOnWhatsapp")}
          </Button>

          {canNativeShare && (
            <Button
              variant="secondary"
              fullWidth
              onClick={handleNativeShare}
              leftIcon={<ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {t("moreOptions")}
            </Button>
          )}
        </Modal.Body>
      </Modal>
    </div>
  );
}
