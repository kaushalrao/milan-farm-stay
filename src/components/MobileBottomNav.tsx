"use client";

import { useEffect, useState, useRef } from "react";
import { m } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import CookModal from "./CookModal";
import { useSearch } from "@/context/SearchContext";
import { CONTACTS, EXTERNAL_LINKS } from "@/config/site";
import { buildWhatsAppUrl } from "@/utils/browser";

export default function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<string>(pathname === "/" ? "plan" : "");
  const t = useTranslations("Navbar");
  const tFab = useTranslations("MobileFABs");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [cookModalOpen, setCookModalOpen] = useState(false);
  const { openSearch } = useSearch();

  const isManualScrollRef = useRef(false);
  const manualScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (isHelpOpen && !(e.target as Element).closest('#mobile-help-popup')) {
        setIsHelpOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [isHelpOpen]);

  const navItems = [
    { id: "plan", label: t("plan"), icon: "ph-map-trifold" },
    { id: "contacts", label: t("contacts"), icon: "ph-users" },
    { id: "food", label: t("food"), icon: "ph-cooking-pot" },
    { id: "taxi", label: t("taxi"), icon: "ph-taxi" },
    { id: "stay", label: t("stays"), icon: "ph-house-line" },
    { id: "help", label: t("help"), icon: "ph-question" }
  ];

  // Scroll Spy: Use IntersectionObserver instead of per-frame getBoundingClientRect calls
  useEffect(() => {
    if (pathname !== "/") {
      const clearTimer = window.setTimeout(() => {
        setActiveSection("");
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }

    const sectionIds = ["plan", "contacts", "food", "taxi", "stay"];
    const observer = new IntersectionObserver(
      (entries) => {
        if (isManualScrollRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-25% 0px -55% 0px" }
    );

    const observeAll = () => {
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    };
    observeAll();

    const handleBottomScroll = () => {
      if (isManualScrollRef.current) return;
      if (window.scrollY < 120) {
        setActiveSection("plan");
        return;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 160) {
        setActiveSection("stay");
      }
    };

    window.addEventListener("scroll", handleBottomScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleBottomScroll);
      if (manualScrollTimeoutRef.current) {
        clearTimeout(manualScrollTimeoutRef.current);
      }
    };
  }, [pathname]);

  const scrollToSection = (id: string) => {
    if (id === "help") {
      setIsHelpOpen((prev) => !prev);
      return;
    }
    setIsHelpOpen(false);

    if (pathname !== "/") {
      router.push(`/#${id}`);
      return;
    }

    setActiveSection(id);

    // Lock scroll-spy while smooth scrolling
    isManualScrollRef.current = true;
    if (manualScrollTimeoutRef.current) {
      clearTimeout(manualScrollTimeoutRef.current);
    }
    manualScrollTimeoutRef.current = setTimeout(() => {
      isManualScrollRef.current = false;
    }, 900);

    const el = document.getElementById(id);
    if (el) {
      const navOffset = 76;
      const elementPosition = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: Math.max(0, elementPosition - navOffset),
        behavior: "smooth"
      });
    }
  };

  return (
    <div
      className="md:hidden fixed bottom-0 left-0 w-full z-[80] pb-[env(safe-area-inset-bottom)] pointer-events-none"
    >
      <div className="mx-4 mb-4 pointer-events-auto">
        <div className="flex items-center justify-between px-2 py-1.5 h-[64px] bg-warm-white/95 backdrop-blur-sm border border-border shadow-[0_8px_24px_rgba(0,0,0,0.10)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.5)] rounded-full">
          {navItems.map((item) => {
            const isActive = item.id === "help" ? isHelpOpen : activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="relative flex flex-col items-center justify-center w-full h-full gap-0.5 rounded-full group cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
                aria-label={item.id === "help" ? tFab("askUs") : `Scroll to ${item.label}`}
                aria-expanded={item.id === "help" ? isHelpOpen : undefined}
                aria-haspopup={item.id === "help" ? "menu" : undefined}
              >
                {/* Icon Container with Pill */}
                <div className="relative w-11 sm:w-14 h-8 flex items-center justify-center">
                  {/* Active Pill Indicator - High contrast in both Light & Dark Theme */}
                  {isActive && (
                    <m.div
                      layoutId="activeNavPill"
                      className="absolute inset-0 bg-accent-soft border border-airbnb-coral/35 rounded-full shadow-xs"
                      initial={false}
                      transition={{ type: "spring", stiffness: 500, damping: 35 }}
                    />
                  )}
                  
                  <div
                    className={`relative z-10 text-[22px] transition-[transform,color] duration-200 ease-[var(--ease-out)] ${
                      isActive ? "text-airbnb-coral scale-110 drop-shadow-xs" : "text-text-muted group-hover:text-dark"
                    }`}
                  >
                    <i className={`${isActive ? "ph-fill" : "ph"} ${item.icon}`} aria-hidden="true"></i>
                  </div>
                </div>

                {/* Label */}
                <span
                  className={`text-[10px] font-bold tracking-wide transition-[transform,color] duration-200 ease-[var(--ease-out)] mt-0.5 ${
                    isActive ? "text-airbnb-coral" : "text-text-muted group-hover:text-dark"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Help Popup Menu */}
        <div
          id="mobile-help-popup"
          inert={!isHelpOpen}
          className={`absolute bottom-[76px] right-2 w-56 bg-warm-white rounded-2xl shadow-xl border border-border p-2 transition-[transform,opacity,visibility] duration-150 ease-[var(--ease-out)] origin-bottom-right ${
            isHelpOpen ? "scale-100 opacity-100 visible" : "scale-95 opacity-0 invisible pointer-events-none"
          }`}
        >
          <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider mb-1 px-3 pt-1">{tFab("askUs")}</h4>
          <div className="flex flex-col gap-0.5">
            <button
              onClick={() => {
                setIsHelpOpen(false);
                openSearch();
              }}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium w-full text-left cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-accent-soft text-airbnb-coral flex items-center justify-center shrink-0">
                <i className="ph-bold ph-magnifying-glass text-sm" aria-hidden="true"></i>
              </div>
              {tFab("searchPlacesAndFood")}
            </button>
            <div className="h-px bg-border my-0.5"></div>
            <a href={`tel:${CONTACTS.hostAthula.phoneE164}`} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium">
              <div className="w-7 h-7 rounded-full bg-soft-beige text-dark flex items-center justify-center shrink-0"><i className="ph-fill ph-phone text-sm" aria-hidden="true"></i></div>
              {tFab("callHost")}
            </a>
            <a href={buildWhatsAppUrl(CONTACTS.hostAthula.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium">
              <div className="w-7 h-7 rounded-full bg-whatsapp-soft text-success flex items-center justify-center shrink-0"><i className="ph-fill ph-whatsapp-logo text-sm" aria-hidden="true"></i></div>
              {tFab("whatsappHost")}
            </a>
            <button type="button" onClick={() => setCookModalOpen(true)} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium group w-full text-left cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-accent-soft text-airbnb-coral flex items-center justify-center shrink-0">
                <i className="ph-fill ph-cooking-pot text-sm" aria-hidden="true"></i>
              </div>
              {tFab("contactCook")}
            </button>
            <a href={`tel:${CONTACTS.localDelivery.phoneE164}`} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium">
              <div className="w-7 h-7 rounded-full bg-warning-soft text-warning flex items-center justify-center shrink-0"><i className="ph-fill ph-package text-sm" aria-hidden="true"></i></div>
              {tFab("contactDelivery")}
            </a>
            <div className="h-px bg-border my-1"></div>
            <a href={EXTERNAL_LINKS.stayMapsPrimary} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-soft-beige transition-colors text-dark text-sm font-medium">
              <div className="w-7 h-7 rounded-full bg-inverted text-inverted-fg flex items-center justify-center shrink-0"><i className="ph-fill ph-map-pin text-sm" aria-hidden="true"></i></div>
              {tFab("milanFarmStays")}
            </a>
          </div>
        </div>

        <CookModal isOpen={cookModalOpen} onClose={() => setCookModalOpen(false)} />

      </div>
    </div>
  );
}
