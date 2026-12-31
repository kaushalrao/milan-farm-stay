"use client";

import React, { useState } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import SubpageHeader from "./ui/SubpageHeader";
import { RENTAL_VENDORS, RentalVendor } from "@/data/rentals";
import { CONTACTS } from "@/config/site";
import { buildWhatsAppUrl, copyToClipboard } from "@/utils/browser";

export default function RentalsDirectory() {
  const t = useTranslations("Rentals");
  const shouldReduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<"all" | "chikmagalur" | "sakleshpur" | "taxi" | "tips">("all");
  const [copiedVendorId, setCopiedVendorId] = useState<string | null>(null);

  const handleCopyPhone = async (e: React.MouseEvent, vendorId: string, phone: string) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyToClipboard(phone);
    if (ok) {
      setCopiedVendorId(vendorId);
      window.setTimeout(() => setCopiedVendorId(null), 2000);
    }
  };

  const tabs: { id: "all" | "chikmagalur" | "sakleshpur" | "taxi" | "tips"; label: string; icon: string }[] = [
    { id: "all", label: t("tabAll"), icon: "ph-squares-four" },
    { id: "chikmagalur", label: t("tabChikmagalur"), icon: "ph-mountains" },
    { id: "sakleshpur", label: t("tabSakleshpur"), icon: "ph-tree" },
    { id: "taxi", label: t("tabTaxis"), icon: "ph-taxi" },
    { id: "tips", label: t("tabTips"), icon: "ph-lightbulb" },
  ];

  const filteredVendors = RENTAL_VENDORS.filter((vendor) => {
    if (activeTab === "all") return true;
    if (activeTab === "chikmagalur") return vendor.location === "Chikmagalur";
    if (activeTab === "sakleshpur") return vendor.location === "Sakleshpur";
    if (activeTab === "taxi") return vendor.category === "taxi";
    return true;
  });

  return (
    <div className="min-h-screen bg-cream text-text-main pb-24">
      <SubpageHeader
        backHref="/"
        backLabel={t("backToHome")}
        maxWidthClass="max-w-6xl"
        accentHoverClass="hover:text-success"
        focusOutlineClass="focus-visible:outline-success"
        showLanguageSelect
      />

      {/* Hero Header */}
      <section className="pt-8 md:pt-14 pb-6 md:pb-10 px-4 md:px-6">
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.35, ease: "easeOut" }}
          className="max-w-3xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-soft-beige text-text-secondary border border-border text-[11px] font-semibold uppercase tracking-widest mb-4">
            <i className="ph-fill ph-moped text-xs text-success" aria-hidden="true"></i>
            <span>{t("badge")}</span>
          </div>

          <h1 className="font-serif text-3xl md:text-5xl font-bold text-dark mb-3.5 tracking-tight">
            {t("pageTitle")}
          </h1>

          <p className="text-sm md:text-base text-text-muted max-w-xl mx-auto leading-relaxed">
            {t("pageSubtitle")}
          </p>
        </m.div>
      </section>

      {/* Sticky Filter Bar on scroll */}
      <div className="sticky top-14 z-30 bg-cream/90 backdrop-blur-md border-b border-border/80 py-3 px-4 md:px-6 mb-8 transition-colors">
        <div className="max-w-6xl mx-auto overflow-x-auto no-scrollbar">
          <div className="w-max min-w-full mx-auto flex items-center justify-start md:justify-center gap-2 px-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <m.button
                  key={tab.id}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 py-2 min-h-[40px] rounded-full text-xs md:text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 shrink-0 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success ${
                    isActive
                      ? "text-inverted-fg font-semibold"
                      : "text-text-secondary hover:text-dark bg-warm-white/80 border border-border hover:border-border-strong"
                  }`}
                >
                  {isActive && (
                    <m.div
                      layoutId="activeRentalTabPill"
                      className="absolute inset-0 bg-inverted rounded-full"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 450, damping: 34 }
                      }
                    />
                  )}
                  <i className={`ph-fill ${tab.icon} relative z-10 text-xs`} aria-hidden="true"></i>
                  <span className="relative z-10">{tab.label}</span>
                </m.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 md:px-6">
        {/* Vendors Grid with AnimatePresence */}
        {activeTab !== "tips" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 mb-8">
              <AnimatePresence mode="popLayout">
                {filteredVendors.map((vendor: RentalVendor) => {
                  const isTaxi = vendor.category === "taxi";

                  return (
                    <m.article
                      key={vendor.id}
                      id={vendor.id}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                      transition={shouldReduceMotion ? { duration: 0.01 } : { duration: 0.22, ease: "easeOut" }}
                      className="group relative bg-warm-white rounded-2xl p-6 border border-border hover:border-border-strong flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 hover:shadow-md scroll-mt-28"
                    >
                      <div>
                        {/* Minimal Meta Row: Service Type & Location */}
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide ${
                              isTaxi
                                ? "bg-info-soft text-info"
                                : "bg-success-soft text-success"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isTaxi ? "bg-info" : "bg-success"
                              }`}
                              aria-hidden="true"
                            />
                            <span>{isTaxi ? t("taxiWithDriver") : t("selfDrive")}</span>
                          </span>

                          <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted">
                            <i className="ph-fill ph-map-pin text-[11px]" aria-hidden="true"></i>
                            <span>{vendor.location}</span>
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="font-serif text-xl font-bold text-dark leading-snug tracking-tight mb-1.5">
                          {vendor.name}
                        </h3>

                        {/* Location detail / Map Link */}
                        {vendor.mapsUrl ? (
                          <a
                            href={vendor.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 max-w-full text-xs text-text-muted hover:text-dark mb-4 group/loc transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success rounded-sm"
                            title="View location on Google Maps"
                          >
                            <i className="ph ph-navigation-arrow text-xs shrink-0 text-success" aria-hidden="true"></i>
                            <span className="truncate group-hover/loc:underline underline-offset-2">
                              {vendor.locationDetail}
                            </span>
                            <i
                              className="ph ph-arrow-up-right text-[11px] opacity-0 group-hover/loc:opacity-100 transition-opacity shrink-0"
                              aria-hidden="true"
                            ></i>
                          </a>
                        ) : (
                          <p className="text-xs text-text-muted flex items-center gap-1.5 mb-4">
                            <i className="ph ph-navigation-arrow text-xs shrink-0 text-success" aria-hidden="true"></i>
                            <span className="truncate">{vendor.locationDetail}</span>
                          </p>
                        )}

                        {/* Concise Description */}
                        <p className="text-sm text-text-secondary leading-relaxed mb-5">
                          {vendor.description}
                        </p>

                        {/* Minimal Fleet Chips (Self-Drive only) */}
                        {!isTaxi && vendor.vehicles.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-6">
                            {vendor.vehicles.map((v, idx) => (
                              <span
                                key={idx}
                                className="text-[11px] bg-soft-beige text-text-secondary px-2.5 py-1 rounded-full font-medium"
                              >
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Clean Action Footer */}
                      <div className="pt-4 border-t border-border/70 flex items-center gap-2 mt-auto">
                        {isTaxi && vendor.phone ? (
                          <>
                            <m.a
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                              href={`tel:${vendor.phone}`}
                              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold bg-info-solid hover:bg-info-solid-hover text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
                            >
                              <i className="ph-fill ph-phone-call text-sm" aria-hidden="true"></i>
                              <span>{t("callDriver")}: {vendor.phone}</span>
                            </m.a>

                            <m.button
                              type="button"
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                              onClick={(e) => handleCopyPhone(e, vendor.id, vendor.phone!)}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-soft-beige hover:bg-muted text-text-secondary hover:text-dark border border-border transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
                              title={t("copyPhoneNumber")}
                              aria-label={t("copyPhoneNumber")}
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {copiedVendorId === vendor.id ? (
                                  <m.span
                                    key="check"
                                    initial={shouldReduceMotion ? false : { scale: 0.6, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.6, opacity: 0 }}
                                    transition={{ duration: 0.15 }}
                                    className="text-success flex items-center"
                                  >
                                    <i className="ph-bold ph-check text-base" aria-hidden="true"></i>
                                  </m.span>
                                ) : (
                                  <m.span
                                    key="copy"
                                    initial={shouldReduceMotion ? false : { scale: 0.6, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.6, opacity: 0 }}
                                    transition={{ duration: 0.15 }}
                                    className="flex items-center"
                                  >
                                    <i className="ph ph-copy text-base" aria-hidden="true"></i>
                                  </m.span>
                                )}
                              </AnimatePresence>
                            </m.button>
                          </>
                        ) : (
                          <>
                            {vendor.websiteUrl && (
                              <m.a
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                href={vendor.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold bg-inverted text-inverted-fg dark:bg-forest-solid dark:text-white dark:hover:bg-forest-solid-hover hover:opacity-90 transition-opacity group/btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                              >
                                <span>{t("visitWebsite")}</span>
                                <i
                                  className="ph-bold ph-arrow-up-right text-sm transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                                  aria-hidden="true"
                                ></i>
                              </m.a>
                            )}
                            {vendor.phone && (
                              <m.a
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                                href={`tel:${vendor.phone}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                                title={`${t("callVendor", { name: vendor.name })} (${vendor.phone})`}
                                aria-label={t("callVendor", { name: vendor.name })}
                              >
                                <i className="ph-fill ph-phone text-base" aria-hidden="true"></i>
                              </m.a>
                            )}
                          </>
                        )}
                      </div>
                    </m.article>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Quiet Disclaimer Note */}
            <div className="mb-14 px-4 py-3 rounded-xl bg-soft-beige/70 border border-border/70 flex items-start gap-2.5 text-xs text-text-muted">
              <i className="ph ph-info text-sm shrink-0 mt-0.5" aria-hidden="true"></i>
              <p className="leading-relaxed">{t("vendorDisclaimer")}</p>
            </div>
          </>
        )}

        {/* Travel Tips & Riding Guidelines Section */}
        <section className={`mb-14 ${activeTab === "tips" ? "pt-2" : "pt-2"}`}>
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-dark mb-2 tracking-tight">
              {t("tabTips")}
            </h2>
            <p className="text-sm text-text-muted max-w-xl mx-auto">
              {t("tipsSubtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-warm-white rounded-2xl p-5 border border-border flex gap-4 items-start transition-colors hover:border-border-strong">
              <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning flex items-center justify-center text-lg shrink-0">
                <i className="ph-fill ph-identification-card" aria-hidden="true"></i>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dark text-base mb-1">{t("tip1Title")}</h3>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip1Desc")}</p>
              </div>
            </div>

            <div className="bg-warm-white rounded-2xl p-5 border border-border flex gap-4 items-start transition-colors hover:border-border-strong">
              <div className="w-10 h-10 rounded-xl bg-success-soft text-success flex items-center justify-center text-lg shrink-0">
                <i className="ph-fill ph-shield-check" aria-hidden="true"></i>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dark text-base mb-1">{t("tip2Title")}</h3>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip2Desc")}</p>
              </div>
            </div>

            <div className="bg-warm-white rounded-2xl p-5 border border-border flex gap-4 items-start transition-colors hover:border-border-strong">
              <div className="w-10 h-10 rounded-xl bg-info-soft text-info flex items-center justify-center text-lg shrink-0">
                <i className="ph-fill ph-gas-pump" aria-hidden="true"></i>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dark text-base mb-1">{t("tip3Title")}</h3>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip3Desc")}</p>
              </div>
            </div>

            <div className="bg-warm-white rounded-2xl p-5 border border-border flex gap-4 items-start transition-colors hover:border-border-strong">
              <div className="w-10 h-10 rounded-xl bg-coffee-soft text-coffee flex items-center justify-center text-lg shrink-0">
                <i className="ph-fill ph-map-pin" aria-hidden="true"></i>
              </div>
              <div>
                <h3 className="font-serif font-bold text-dark text-base mb-1">{t("tip4Title")}</h3>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip4Desc")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Vendor Partner Callout */}
        <section className="bg-warm-white rounded-2xl p-6 md:p-8 border border-border text-center max-w-2xl mx-auto">
          <div className="w-11 h-11 rounded-full bg-success-soft text-success flex items-center justify-center text-xl mx-auto mb-3">
            <i className="ph-fill ph-car" aria-hidden="true"></i>
          </div>
          <h3 className="font-serif text-xl md:text-2xl font-bold text-dark mb-2 tracking-tight">
            {t("vendorCtaTitle")}
          </h3>
          <p className="text-xs md:text-sm text-text-secondary mb-6 leading-relaxed max-w-lg mx-auto">
            {t("vendorCtaDesc")}
          </p>
          <m.a
            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
            href={buildWhatsAppUrl(
              CONTACTS.hostAthula.whatsappNumber,
              "Hi Milan Farm Stay, I am a vehicle rental provider and would like to be listed."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-forest-solid hover:bg-forest-solid-hover text-white rounded-xl text-xs md:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
          >
            <i className="ph-fill ph-whatsapp-logo text-base" aria-hidden="true"></i>
            <span>{t("contactUs")}</span>
          </m.a>
        </section>
      </main>
    </div>
  );
}
