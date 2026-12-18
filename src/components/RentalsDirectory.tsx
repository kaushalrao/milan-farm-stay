"use client";

import React, { useState } from "react";
import Link from "next/link";
import { m, AnimatePresence } from "framer-motion";
import { useTranslations, useLocale } from "next-intl";
import ThemeToggle from "./ThemeToggle";
import PageShareButton from "./PageShareButton";
import { RENTAL_VENDORS, RentalVendor } from "@/data/rentals";

export default function RentalsDirectory() {
  const t = useTranslations("Rentals");
  const locale = useLocale();

  const [activeTab, setActiveTab] = useState<"all" | "chikmagalur" | "sakleshpur" | "taxi" | "tips">("all");
  const [copiedVendorId, setCopiedVendorId] = useState<string | null>(null);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    document.cookie = `NEXT_LOCALE=${e.target.value}; path=/; max-age=31536000`;
    window.location.reload();
  };

  const handleCopyPhone = (e: React.MouseEvent, vendorId: string, phone: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(phone);
      setCopiedVendorId(vendorId);
      setTimeout(() => setCopiedVendorId(null), 2000);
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
      {/* Top Header */}
      <header className="sticky top-0 z-40 h-14 bg-warm-white/95 backdrop-blur-md border-b border-border px-3 sm:px-4 md:px-8 flex items-center">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2">
          <Link
            href="/"
            className="group flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm md:text-base font-semibold text-text-main hover:text-success transition-colors min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
          >
            <i className="ph-bold ph-arrow-left text-base sm:text-lg transition-transform duration-200 group-hover:-translate-x-1.5 shrink-0"></i>
            <span className="truncate">{t("backToHome")}</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2 md:gap-4 shrink-0">
            <PageShareButton />
            <ThemeToggle />

            <select
              value={locale}
              onChange={handleLanguageChange}
              className="bg-warm-white/80 text-text-main font-medium border border-border-strong/70 hover:border-border-strong rounded-md px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success text-xs md:text-sm cursor-pointer transition-colors"
              aria-label="Select Language"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="te">తెలుగు</option>
              <option value="ta">தமிழ்</option>
              <option value="ml">മലയാളം</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="pt-10 md:pt-14 pb-8 md:pb-12 px-4 md:px-6">
        <m.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="max-w-4xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-success-soft text-success border border-success-border text-xs font-semibold uppercase tracking-wider mb-4 shadow-xs">
            <i className="ph-fill ph-moped text-sm"></i>
            <span>{t("badge")}</span>
          </div>

          <h1 className="font-serif text-3xl md:text-5xl font-bold text-dark mb-4 tracking-tight">
            {t("pageTitle")}
          </h1>

          <p className="text-base md:text-lg text-text-muted max-w-2xl mx-auto leading-relaxed">
            {t("pageSubtitle")}
          </p>
        </m.div>
      </section>

      {/* Sticky Filter Bar on scroll */}
      <div className="sticky top-14 z-30 bg-cream/95 backdrop-blur-md border-b border-border py-2.5 px-4 md:px-6 mb-6 transition-colors shadow-xs">
        <div className="max-w-6xl mx-auto overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="w-max min-w-full mx-auto flex items-center justify-start md:justify-center gap-2 px-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <m.button
                  key={tab.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 py-2 rounded-full text-xs md:text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 shrink-0 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success ${
                    isActive
                      ? "text-inverted-fg"
                      : "text-text-secondary hover:text-dark bg-warm-white border border-border"
                  }`}
                >
                  {isActive && (
                    <m.div
                      layoutId="activeRentalTabPill"
                      className="absolute inset-0 bg-inverted rounded-full shadow-sm"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  <i className={`ph-fill ${tab.icon} relative z-10 text-xs`}></i>
                  <span className="relative z-10">{tab.label}</span>
                </m.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 md:px-6">

        {/* Disclaimer Note */}
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="mb-6 p-4 rounded-2xl bg-warm-white border border-border flex items-start gap-3 text-xs text-text-secondary shadow-sm"
        >
          <i className="ph-fill ph-info text-base text-success shrink-0 mt-0.5"></i>
          <p className="leading-relaxed">
            {t("vendorDisclaimer")}
          </p>
        </m.div>

        {/* Vendors Grid with AnimatePresence & Layout Reordering */}
        {activeTab !== "tips" && (
          <m.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-14"
          >
            <AnimatePresence mode="popLayout">
              {filteredVendors.map((vendor: RentalVendor) => {
                const isTaxi = vendor.category === "taxi";

                return (
                  <m.div
                    layout
                    key={vendor.id}
                    id={vendor.id}
                    initial={{ opacity: 0, y: 16, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    whileHover={{ y: -5, transition: { duration: 0.2 } }}
                    className={`group relative overflow-hidden bg-warm-white rounded-2xl md:rounded-3xl p-5 md:p-6 shadow-sm border flex flex-col justify-between transition-all hover:shadow-lg scroll-mt-28 ${
                      isTaxi
                        ? "border-info-border hover:border-info/50"
                        : "border-success-border hover:border-success/50"
                    }`}
                  >
                    {/* Subtle Watermark Icon in background */}
                    <i
                      className={`ph-fill ${
                        isTaxi ? "ph-taxi" : vendor.category === "car" ? "ph-car" : "ph-moped"
                      } absolute -right-6 -bottom-6 text-[140px] pointer-events-none transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 ${
                        isTaxi
                          ? "text-info/[0.04]"
                          : "text-success/[0.04]"
                      }`}
                      aria-hidden="true"
                    />

                    <div className="relative z-10">
                      {/* Header: Service Type & Location */}
                      <div className="flex items-start justify-between gap-2 mb-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Clear Service Type Badge */}
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isTaxi
                                ? "bg-info-soft text-info border border-info-border"
                                : "bg-success-soft text-success border border-success-border"
                            }`}
                          >
                            <i
                              className={`ph-fill ${
                                isTaxi
                                  ? "ph-taxi"
                                  : vendor.category === "car"
                                  ? "ph-car"
                                  : "ph-moped"
                              } text-xs`}
                            ></i>
                            <span>{isTaxi ? t("taxiWithDriver") : t("selfDrive")}</span>
                          </span>

                          {/* Location Tag */}
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-soft-beige text-text-secondary">
                            <i className="ph-fill ph-map-pin text-[10px]"></i>
                            <span>{vendor.location}</span>
                          </span>
                        </div>

                        {/* Top-Right Decorative Icon with Hover Spring */}
                        <m.div
                          whileHover={{ scale: 1.12, rotate: 6 }}
                          transition={{ type: "spring", stiffness: 400, damping: 17 }}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 transition-transform ${
                            isTaxi
                              ? "bg-info-soft text-info border border-info-border"
                              : "bg-success-soft text-success border border-success-border"
                          }`}
                          aria-hidden="true"
                        >
                          <i
                            className={`ph-fill ${
                              isTaxi
                                ? "ph-taxi"
                                : vendor.category === "car"
                                ? "ph-car"
                                : "ph-moped"
                            }`}
                          ></i>
                        </m.div>
                      </div>

                      {/* Title */}
                      <h3 className="font-serif text-xl font-bold text-dark leading-snug mb-1">
                        {vendor.name}
                      </h3>

                      {/* Location detail with Interactive Map Link */}
                      {vendor.mapsUrl ? (
                        <a
                          href={vendor.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-text-secondary hover:text-success flex items-center gap-1.5 mb-3 group/loc transition-colors"
                          title="View location on Google Maps"
                        >
                          <i className="ph-bold ph-navigation-arrow text-success text-xs shrink-0 transition-transform group-hover/loc:translate-x-0.5 group-hover/loc:-translate-y-0.5 group-hover/loc:rotate-12"></i>
                          <span className="truncate group-hover/loc:underline">{vendor.locationDetail}</span>
                          <i className="ph-bold ph-arrow-up-right text-[10px] opacity-50 group-hover/loc:opacity-100 group-hover/loc:translate-x-0.5 group-hover/loc:-translate-y-0.5 transition-all shrink-0"></i>
                        </a>
                      ) : (
                        <p className="text-xs text-text-secondary flex items-center gap-1.5 mb-3">
                          <i className="ph-bold ph-navigation-arrow text-success text-xs shrink-0"></i>
                          <span className="truncate">{vendor.locationDetail}</span>
                        </p>
                      )}

                      {/* Description */}
                      <p className="text-xs md:text-sm text-text-secondary mb-4 leading-relaxed">
                        {vendor.description}
                      </p>

                      {/* Available Vehicles Chips with Subtle Micro-hover (Rentals only) */}
                      {!isTaxi && vendor.vehicles.length > 0 && (
                        <div className="mb-4">
                          <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block mb-1.5">
                            {t("fleetTypes")}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {vendor.vehicles.map((v, idx) => (
                              <m.span
                                key={idx}
                                whileHover={{ scale: 1.05 }}
                                transition={{ duration: 0.15 }}
                                className="text-[11px] bg-soft-beige/80 border border-border hover:border-success/40 text-text-secondary px-2 py-0.5 rounded-md font-medium transition-colors cursor-default select-none"
                              >
                                {v}
                              </m.span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Highlights */}
                      <div className="mb-5 space-y-1.5">
                        {vendor.highlights.map((h, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs text-text-secondary">
                            <i
                              className={`ph-bold ph-check text-xs shrink-0 ${
                                isTaxi
                                  ? "text-info"
                                  : "text-success"
                              }`}
                            ></i>
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions with Micro-Interactions */}
                    <div className="relative z-10 pt-3.5 border-t border-border flex items-center gap-2 mt-auto">
                      {isTaxi && vendor.phone ? (
                        <div className="w-full flex items-center gap-2">
                          <m.a
                            whileTap={{ scale: 0.98 }}
                            whileHover={{ scale: 1.01 }}
                            href={`tel:${vendor.phone}`}
                            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs md:text-sm font-semibold bg-info-solid hover:bg-info-solid-hover text-white transition-all shadow-sm group/btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
                          >
                            <i className="ph-fill ph-phone-call text-sm group-hover/btn:animate-pulse"></i>
                            <span>{t("callDriver")}: {vendor.phone}</span>
                          </m.a>

                          {/* Quick Copy Number Button */}
                          <m.button
                            whileTap={{ scale: 0.9 }}
                            whileHover={{ scale: 1.08 }}
                            onClick={(e) => handleCopyPhone(e, vendor.id, vendor.phone!)}
                            className="w-10 h-10 flex items-center justify-center rounded-xl bg-info-soft hover:bg-muted text-info border border-info-border transition-all shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-info"
                            title="Copy phone number"
                            aria-label="Copy phone number"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {copiedVendorId === vendor.id ? (
                                <m.span
                                  key="check"
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  exit={{ scale: 0 }}
                                  className="text-success font-bold text-xs flex items-center"
                                >
                                  <i className="ph-bold ph-check text-base"></i>
                                </m.span>
                              ) : (
                                <m.span
                                  key="copy"
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  exit={{ scale: 0 }}
                                >
                                  <i className="ph-bold ph-copy text-sm"></i>
                                </m.span>
                              )}
                            </AnimatePresence>
                          </m.button>
                        </div>
                      ) : (
                        <div className="w-full flex items-center gap-2">
                          {vendor.phone && (
                            <m.a
                              whileTap={{ scale: 0.9 }}
                              whileHover={{ scale: 1.08 }}
                              href={`tel:${vendor.phone}`}
                              className="w-10 h-10 flex items-center justify-center rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border-strong transition-all shrink-0 group/phone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                              title={`Call ${vendor.name} (${vendor.phone})`}
                              aria-label={`Call ${vendor.name}`}
                            >
                              <i className="ph-fill ph-phone text-sm group-hover/phone:animate-bounce"></i>
                            </m.a>
                          )}
                          {vendor.websiteUrl && (
                            <m.a
                              whileTap={{ scale: 0.98 }}
                              whileHover={{ scale: 1.01 }}
                              href={vendor.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs md:text-sm font-semibold bg-inverted text-inverted-fg dark:bg-forest-solid dark:text-white dark:hover:bg-forest-solid-hover hover:opacity-90 transition-all shadow-sm group/btn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                            >
                              <span>{t("visitWebsite")}</span>
                              <i className="ph-bold ph-arrow-up-right text-sm transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"></i>
                            </m.a>
                          )}
                        </div>
                      )}
                    </div>
                  </m.div>
                );
              })}
            </AnimatePresence>
          </m.div>
        )}

        {/* Travel Tips & Riding Guidelines Section */}
        <section className={`mb-14 ${activeTab === "tips" ? "pt-2" : "pt-4"}`}>
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-dark mb-2">
              {t("tabTips")}
            </h2>
            <p className="text-sm md:text-base text-text-muted">
              Essential advice for riding and driving through Malnad and the Western Ghats
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <m.div
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="bg-warm-white rounded-2xl p-5 border border-border shadow-sm flex gap-4 items-start transition-shadow hover:shadow-md group"
            >
              <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning border border-warning-border flex items-center justify-center text-xl shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <i className="ph-fill ph-identification-card"></i>
              </div>
              <div>
                <h4 className="font-serif font-bold text-dark text-base mb-1">{t("tip1Title")}</h4>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip1Desc")}</p>
              </div>
            </m.div>

            <m.div
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="bg-warm-white rounded-2xl p-5 border border-border shadow-sm flex gap-4 items-start transition-shadow hover:shadow-md group"
            >
              <div className="w-10 h-10 rounded-xl bg-success-soft text-success border border-success-border flex items-center justify-center text-xl shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <i className="ph-fill ph-shield-check"></i>
              </div>
              <div>
                <h4 className="font-serif font-bold text-dark text-base mb-1">{t("tip2Title")}</h4>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip2Desc")}</p>
              </div>
            </m.div>

            <m.div
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="bg-warm-white rounded-2xl p-5 border border-border shadow-sm flex gap-4 items-start transition-shadow hover:shadow-md group"
            >
              <div className="w-10 h-10 rounded-xl bg-info-soft text-info border border-info-border flex items-center justify-center text-xl shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <i className="ph-fill ph-gas-pump"></i>
              </div>
              <div>
                <h4 className="font-serif font-bold text-dark text-base mb-1">{t("tip3Title")}</h4>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip3Desc")}</p>
              </div>
            </m.div>

            <m.div
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="bg-warm-white rounded-2xl p-5 border border-border shadow-sm flex gap-4 items-start transition-shadow hover:shadow-md group"
            >
              <div className="w-10 h-10 rounded-xl bg-coffee-soft text-coffee border border-coffee-border flex items-center justify-center text-xl shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <i className="ph-fill ph-map-pin"></i>
              </div>
              <div>
                <h4 className="font-serif font-bold text-dark text-base mb-1">{t("tip4Title")}</h4>
                <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{t("tip4Desc")}</p>
              </div>
            </m.div>
          </div>
        </section>

        {/* Vendor Partner Callout */}
        <section className="bg-warm-white rounded-3xl p-6 md:p-8 border border-border shadow-sm text-center max-w-3xl mx-auto">
          <i className="ph-fill ph-car text-3xl text-success mb-2"></i>
          <h3 className="font-serif text-xl md:text-2xl font-bold text-dark mb-2">
            {t("vendorCtaTitle")}
          </h3>
          <p className="text-xs md:text-sm text-text-secondary mb-6 leading-relaxed">
            {t("vendorCtaDesc")}
          </p>
          <m.a
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            href="https://wa.me/919448244666?text=Hi%20Milan%20Farm%20Stay%2C%20I%20am%20a%20vehicle%20rental%20provider%20and%20would%20like%20to%20be%20listed."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-solid hover:bg-forest-solid-hover text-white rounded-xl text-xs md:text-sm font-semibold transition-colors shadow-sm group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
          >
            <i className="ph-fill ph-whatsapp-logo text-base transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-12"></i>
            <span>{t("contactUs")}</span>
          </m.a>
        </section>
      </main>
    </div>
  );
}
