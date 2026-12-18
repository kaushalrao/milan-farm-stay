"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, Coffee, Plus, Minus, User, Sparkles, Check, Flame, Zap } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import PageShareButton from "./PageShareButton";
import Coffee3DHero from "./Coffee3DHero";
import { useTranslations, useLocale } from "next-intl";
import {
  COFFEE_PACKS,
  HOST_PHONE_NUMBER,
  COFFEE_TYPES,
  POWDER_TYPES,
  CoffeeTypeId,
  PowderTypeId,
  getPackPrice,
  getPackPriceRange,
} from "@/data/coffeeData";

export default function CoffeeOrderForm() {
  const t = useTranslations("CoffeeOrderForm");
  const locale = useLocale();

  const [customerName, setCustomerName] = useState("");
  const [selectedCoffeeType, setSelectedCoffeeType] = useState<CoffeeTypeId | null>(null);
  const [selectedPowderType, setSelectedPowderType] = useState<PowderTypeId | null>(null);
  const [quantities, setQuantities] = useState<{ [packId: string]: number }>({
    "250g": 0,
    "500g": 0,
    "1kg": 0,
  });
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [highlightSection, setHighlightSection] = useState<"name" | "coffee" | "powder" | "packs" | null>(null);

  // Section refs for smooth scrolling to unselected requirements
  const nameSectionRef = useRef<HTMLElement>(null);
  const coffeeTypeRef = useRef<HTMLElement>(null);
  const powderTypeRef = useRef<HTMLElement>(null);
  const packsSectionRef = useRef<HTMLElement>(null);

  // Load guest name from local storage on mount (shared with FoodOrderForm)
  useEffect(() => {
    const savedName = localStorage.getItem("mfs_customerName");
    if (savedName) {
      setTimeout(() => setCustomerName(savedName), 0);
    }
  }, []);

  // Sync back to local storage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("mfs_customerName", customerName);
    }
  }, [customerName]);

  const handleIncrement = (packId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [packId]: (prev[packId] || 0) + 1,
    }));
  };

  const handleDecrement = (packId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [packId]: Math.max(0, (prev[packId] || 0) - 1),
    }));
  };

  // Calculations
  const totalItemsCount = Object.values(quantities).reduce((acc, qty) => acc + qty, 0);

  const totalAmount = selectedCoffeeType
    ? COFFEE_PACKS.reduce((acc, pack) => {
        return acc + getPackPrice(pack, selectedCoffeeType) * (quantities[pack.id] || 0);
      }, 0)
    : 0;

  const minTotalAmount = COFFEE_PACKS.reduce((acc, pack) => {
    return acc + getPackPriceRange(pack).min * (quantities[pack.id] || 0);
  }, 0);

  const maxTotalAmount = COFFEE_PACKS.reduce((acc, pack) => {
    return acc + getPackPriceRange(pack).max * (quantities[pack.id] || 0);
  }, 0);

  const totalWeightGrams = COFFEE_PACKS.reduce((acc, pack) => {
    return acc + pack.weightGrams * (quantities[pack.id] || 0);
  }, 0);

  const formattedWeight =
    totalWeightGrams >= 1000
      ? `${(totalWeightGrams / 1000).toFixed(totalWeightGrams % 1000 === 0 ? 0 : 2)} kg`
      : `${totalWeightGrams}g`;

  // Validation: Name, Items, Coffee Type, and Powder Type must all be present
  const isOrderValid =
    customerName.trim() !== "" &&
    totalItemsCount > 0 &&
    selectedCoffeeType !== null &&
    selectedPowderType !== null;

  const handleCheckoutClick = () => {
    if (!isOrderValid) {
      // Guide user to the missing requirement
      if (!customerName.trim()) {
        nameSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightSection("name");
      } else if (!selectedCoffeeType) {
        coffeeTypeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightSection("coffee");
      } else if (!selectedPowderType) {
        powderTypeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightSection("powder");
      } else if (totalItemsCount === 0) {
        packsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightSection("packs");
      }
      setTimeout(() => setHighlightSection(null), 2500);
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const handleConfirmOrder = () => {
    if (!selectedCoffeeType || !selectedPowderType) return;
    setIsConfirmModalOpen(false);

    const coffeeOption = COFFEE_TYPES.find((c) => c.id === selectedCoffeeType);
    const powderOption = POWDER_TYPES.find((p) => p.id === selectedPowderType);

    const coffeeLabel =
      selectedCoffeeType === "arabica"
        ? `${t("arabicaTitle")} (${t("arabicaRatio")})`
        : `${t("robustaTitle")} (${t("robustaRatio")})`;

    const powderLabel =
      selectedPowderType === "filter"
        ? `${t("filterPowderTitle")} (${t("filterPowderSubtitle")})`
        : `${t("nicePowderTitle")} (${t("nicePowderSubtitle")})`;

    let message = `*New Coffee Powder Order - Milan Farm Stay*\n`;
    message += `*Guest Name:* ${customerName.trim()}\n\n`;
    message += `*Coffee Type:* ${coffeeLabel}\n`;
    message += `*Powder Type:* ${powderLabel}\n\n`;
    message += `*Items Ordered:*\n`;

    COFFEE_PACKS.forEach((pack) => {
      const qty = quantities[pack.id] || 0;
      if (qty > 0) {
        const itemTotal = getPackPrice(pack, selectedCoffeeType) * qty;
        message += `- ${qty}x ${pack.weightLabel} — ₹${itemTotal}\n`;
      }
    });

    message += `\n*Total Weight:* ${formattedWeight}\n`;
    message += `*Total Payable:* ₹${totalAmount}\n\n`;
    message += `_Freshly roasted & ground at Milan Coffee Plantation_`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/91${HOST_PHONE_NUMBER}?text=${encodedMessage}`;

    if (typeof window !== "undefined") {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = url;
      } else {
        window.open(url, "_blank");
      }
    }
  };

  return (
    <div className="min-h-screen bg-cream text-text-main font-sans pb-36 transition-colors duration-300">
      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 relative">
        {/* Fixed Header */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-cream/95 backdrop-blur-xl border-b border-border shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div className="max-w-2xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
              <button
                onClick={() => {
                  if (typeof window !== "undefined" && window.history.length > 1) {
                    window.history.back();
                  } else {
                    window.location.href = "/";
                  }
                }}
                className="p-1.5 sm:p-2 -ml-1 sm:-ml-2 hover:bg-soft-beige rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5 text-text-main" />
              </button>

              <div className="w-8 h-8 rounded-full bg-coffee-soft flex items-center justify-center border border-coffee-border shrink-0 p-1 hidden sm:flex">
                <Image
                  src="/images/logo-emblem.png"
                  alt="Milan Farm Stays"
                  width={26}
                  height={26}
                  className="w-5 h-5 object-contain dark:hidden"
                />
                <Image
                  src="/images/logo-emblem-dark.png"
                  alt="Milan Farm Stays"
                  width={26}
                  height={26}
                  className="w-5 h-5 object-contain hidden dark:block"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-sm sm:text-base md:text-lg font-bold text-coffee leading-tight truncate">
                  {t("title")}
                </h1>
                <p className="text-[11px] text-text-muted font-medium leading-none truncate hidden sm:block">
                  {t("subtitle")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <PageShareButton />
              <ThemeToggle />
              <select
                value={locale}
                onChange={(e) => {
                  document.cookie = `NEXT_LOCALE=${e.target.value}; path=/; max-age=31536000`;
                  window.location.reload();
                }}
                className="bg-warm-white text-text-main font-semibold border border-border-strong/70 hover:border-border-strong rounded-lg px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee text-[11px] sm:text-xs cursor-pointer shadow-2xs transition-colors"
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

        {/* Hero Section */}
        <div className="pt-24 sm:pt-28 pb-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-coffee-soft text-coffee text-xs font-semibold uppercase tracking-wider mb-4 border border-coffee-border shadow-2xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t("directFromFarm")}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-dark mb-3 tracking-tight">
            {t("title")}
          </h2>

          <p className="text-text-secondary text-sm sm:text-base max-w-lg mx-auto leading-relaxed mb-6 font-normal">
            {t("tagline")}
          </p>

          {/* 3D Floating Coffee Pack & Beans Animation */}
          <Coffee3DHero />

          <p className="text-[11px] sm:text-xs text-text-muted italic text-center mt-2.5 tracking-wide">
            {t("packagingDisclaimer")}
          </p>
        </div>

        {/* Guest Details: Name First */}
        <section
          ref={nameSectionRef}
          className={`mb-8 transition-all duration-300 rounded-3xl ${
            highlightSection === "name"
              ? "ring-2 ring-airbnb-coral/80 shadow-md"
              : ""
          }`}
          aria-label="Guest details"
        >
          <div className="bg-warm-white rounded-3xl p-5 sm:p-6 border border-border shadow-sm">
            <h3 className="text-base sm:text-lg font-serif font-bold text-dark mb-1">
              {t("guestDetailsTitle")}
            </h3>
            <p className="text-xs text-text-muted mb-4">
              Enter your name so Host Athula Rao K can prepare your order.
            </p>

            <div className="flex items-center bg-soft-beige/80 rounded-2xl px-4 py-3.5 border border-border focus-within:border-coffee focus-within:bg-warm-white focus-within:ring-3 focus-within:ring-coffee/15 focus-within:shadow-xs transition-all">
              <User className="w-5 h-5 text-coffee mr-3 shrink-0" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t("yourNamePlaceholder")}
                className="bg-transparent border-none outline-none text-text-main w-full text-base font-semibold placeholder:text-text-muted"
              />
            </div>
          </div>
        </section>

        {/* Step 1: Select Coffee Type (Arabica vs Robusta) */}
        <section
          ref={coffeeTypeRef}
          className={`mb-8 transition-all duration-300 rounded-3xl ${
            highlightSection === "coffee"
              ? "ring-2 ring-airbnb-coral/80 shadow-md"
              : ""
          }`}
          aria-label="Select Coffee Type"
        >
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                1
              </span>
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-dark leading-tight">
                  {t("selectCoffeeType")}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {t("selectCoffeeTypeSubtitle")}
                </p>
              </div>
            </div>
            {selectedCoffeeType && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success-soft border border-success-border px-2.5 py-1 rounded-full shadow-2xs">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Selected</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Coffee Blend Type">
            {/* Option 1: Arabica Coffee */}
            <div
              onClick={() => setSelectedCoffeeType("arabica")}
              role="radio"
              aria-checked={selectedCoffeeType === "arabica"}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setSelectedCoffeeType("arabica")}
              className={`relative rounded-2xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                selectedCoffeeType === "arabica"
                  ? "bg-soft-beige border-2 border-coffee shadow-md ring-2 ring-coffee/20 scale-[1.01]"
                  : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm active:scale-[0.99]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-coffee-soft text-coffee border border-coffee-border">
                    {t("arabicaBadge")}
                  </span>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      selectedCoffeeType === "arabica"
                        ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                        : "border-2 border-border-strong hover:border-coffee"
                    }`}
                  >
                    {selectedCoffeeType === "arabica" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>

                <h4 className="text-lg sm:text-xl font-serif font-bold text-dark mb-1">
                  {t("arabicaTitle")}
                </h4>
                <div className="inline-block px-2.5 py-0.5 rounded-md bg-coffee-soft text-[11px] font-semibold text-coffee mb-2 border border-coffee-border">
                  {t("arabicaRatio")}
                </div>
                <p className="text-[11px] font-bold text-coffee mb-2">
                  250g ₹175 · 500g ₹350 · 1 kg ₹700
                </p>

                <p className="text-xs text-text-secondary leading-relaxed mb-3">
                  {t("arabicaDesc")}
                </p>
              </div>

              {/* Tasting Notes */}
              <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-border">
                {[t("note1"), t("note2"), t("note4")].map((note, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-medium px-2.5 py-0.5 rounded-md bg-warm-white text-coffee border border-coffee-border"
                  >
                    {note}
                  </span>
                ))}
              </div>
            </div>

            {/* Option 2: Robusta Coffee */}
            <div
              onClick={() => setSelectedCoffeeType("robusta")}
              role="radio"
              aria-checked={selectedCoffeeType === "robusta"}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setSelectedCoffeeType("robusta")}
              className={`relative rounded-2xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                selectedCoffeeType === "robusta"
                  ? "bg-soft-beige border-2 border-coffee shadow-md ring-2 ring-coffee/20 scale-[1.01]"
                  : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm active:scale-[0.99]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-warning-soft text-warning border border-warning-border">
                    {t("robustaBadge")}
                  </span>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      selectedCoffeeType === "robusta"
                        ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                        : "border-2 border-border-strong hover:border-coffee"
                    }`}
                  >
                    {selectedCoffeeType === "robusta" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>

                <h4 className="text-lg sm:text-xl font-serif font-bold text-dark mb-1">
                  {t("robustaTitle")}
                </h4>
                <div className="inline-block px-2.5 py-0.5 rounded-md bg-warning-soft text-[11px] font-semibold text-warning mb-2 border border-warning-border">
                  {t("robustaRatio")}
                </div>
                <p className="text-[11px] font-bold text-warning mb-2">
                  250g ₹150 · 500g ₹300 · 1 kg ₹600
                </p>

                <p className="text-xs text-text-secondary leading-relaxed mb-3">
                  {t("robustaDesc")}
                </p>
              </div>

              {/* Tasting Notes */}
              <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-border">
                {["Strong Body", "Roasted Cocoa", "Thick Crema"].map((note, i) => (
                  <span
                    key={i}
                    className="text-[10px] font-medium px-2.5 py-0.5 rounded-md bg-warm-white text-coffee border border-coffee-border"
                  >
                    {note}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: Select Powder Type (Filter vs Nice Powder) */}
        <section
          ref={powderTypeRef}
          className={`mb-8 transition-all duration-300 rounded-3xl ${
            highlightSection === "powder"
              ? "ring-2 ring-airbnb-coral/80 shadow-md"
              : ""
          }`}
          aria-label="Select Powder Type"
        >
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                2
              </span>
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-dark leading-tight">
                  {t("selectPowderType")}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {t("selectPowderTypeSubtitle")}
                </p>
              </div>
            </div>
            {selectedPowderType && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success bg-success-soft border border-success-border px-2.5 py-1 rounded-full shadow-2xs">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Selected</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Powder Grind Type">
            {/* Powder 1: Filter Coffee Powder */}
            <div
              onClick={() => setSelectedPowderType("filter")}
              role="radio"
              aria-checked={selectedPowderType === "filter"}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setSelectedPowderType("filter")}
              className={`relative rounded-2xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                selectedPowderType === "filter"
                  ? "bg-soft-beige border-2 border-coffee shadow-md ring-2 ring-coffee/20 scale-[1.01]"
                  : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm active:scale-[0.99]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-coffee-soft text-coffee border border-coffee-border">
                    <Coffee className="w-3 h-3" />
                    <span>Traditional Drip</span>
                  </span>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      selectedPowderType === "filter"
                        ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                        : "border-2 border-border-strong hover:border-coffee"
                    }`}
                  >
                    {selectedPowderType === "filter" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>

                <h4 className="text-base sm:text-lg font-serif font-bold text-dark mb-0.5">
                  {t("filterPowderTitle")}
                </h4>
                <p className="text-[11px] font-semibold text-coffee mb-2">
                  {t("filterPowderSubtitle")}
                </p>

                <p className="text-xs text-text-secondary leading-relaxed">
                  {t("filterPowderDesc")}
                </p>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-border">
                <span className="text-[11px] text-text-muted">
                  Ideal for: <strong className="text-dark font-semibold">Brass/Steel Filter, French Press</strong>
                </span>
              </div>
            </div>

            {/* Powder 2: Nice Powder */}
            <div
              onClick={() => setSelectedPowderType("nice")}
              role="radio"
              aria-checked={selectedPowderType === "nice"}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setSelectedPowderType("nice")}
              className={`relative rounded-2xl p-4 sm:p-5 cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                selectedPowderType === "nice"
                  ? "bg-soft-beige border-2 border-coffee shadow-md ring-2 ring-coffee/20 scale-[1.01]"
                  : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm active:scale-[0.99]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-success-soft text-success border border-success-border">
                    <Sparkles className="w-3 h-3" />
                    <span>Fine Grind</span>
                  </span>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      selectedPowderType === "nice"
                        ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                        : "border-2 border-border-strong hover:border-coffee"
                    }`}
                  >
                    {selectedPowderType === "nice" && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>

                <h4 className="text-base sm:text-lg font-serif font-bold text-dark mb-0.5">
                  {t("nicePowderTitle")}
                </h4>
                <p className="text-[11px] font-semibold text-coffee mb-2">
                  {t("nicePowderSubtitle")}
                </p>

                <p className="text-xs text-text-secondary leading-relaxed">
                  {t("nicePowderDesc")}
                </p>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-border">
                <span className="text-[11px] text-text-muted">
                  Ideal for: <strong className="text-dark font-semibold">Stovetop Boil, Instant Decoction, Moka Pot</strong>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Step 3: Pack Selection */}
        <section
          ref={packsSectionRef}
          className={`mb-10 transition-all duration-300 rounded-3xl ${
            highlightSection === "packs"
              ? "ring-2 ring-airbnb-coral/80 shadow-md"
              : ""
          }`}
          aria-label="Pack size and quantity selection"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                3
              </span>
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-dark leading-tight">
                  {t("selectQuantity")}
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  {selectedCoffeeType && selectedPowderType ? (
                    <span className="inline-flex items-center gap-1.5 bg-coffee-soft text-coffee border border-coffee-border px-2 py-0.5 rounded-md font-semibold text-[11px]">
                      {selectedCoffeeType === "arabica" ? "Arabica 80/20" : "Robusta 80/20"} • {selectedPowderType === "filter" ? "Filter Grind" : "Nice Grind"}
                    </span>
                  ) : (
                    <span>Select pack sizes for your order</span>
                  )}
                </p>
              </div>
            </div>
            {totalItemsCount > 0 && (
              <span className="text-xs font-bold text-text-secondary bg-soft-beige px-2.5 py-1 rounded-full border border-border">
                {totalItemsCount} {totalItemsCount === 1 ? "pack" : "packs"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {COFFEE_PACKS.map((pack) => {
              const qty = quantities[pack.id] || 0;
              const isSelected = qty > 0;
              const unitPrice = selectedCoffeeType
                ? getPackPrice(pack, selectedCoffeeType)
                : null;
              const priceRange = getPackPriceRange(pack);
              const desc =
                pack.id === "250g"
                  ? t("pack250gDesc")
                  : pack.id === "500g"
                  ? t("pack500gDesc")
                  : t("pack1kgDesc");

              return (
                <div
                  key={pack.id}
                  className={`relative rounded-2xl p-4 sm:p-5 transition-all duration-200 border ${
                    isSelected
                      ? "bg-soft-beige border-2 border-coffee shadow-md ring-1 ring-coffee/20"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  {/* Badge */}
                  {pack.badge && (
                    <div className="absolute top-3.5 right-3.5">
                      <span
                        className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          pack.isPopular
                            ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                            : pack.id === "1kg"
                            ? "bg-warning-soft text-warning border border-warning-border"
                            : "bg-soft-beige text-text-secondary border border-border"
                        }`}
                      >
                        {pack.badge}
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 pr-16 sm:pr-20">
                      <div className="flex items-baseline gap-2 mb-1">
                        <h4 className="text-xl sm:text-2xl font-serif font-bold text-dark">
                          {pack.weightLabel}
                        </h4>
                        <span className="text-lg sm:text-xl font-bold text-coffee">
                          {unitPrice !== null
                            ? `₹${unitPrice}`
                            : `₹${priceRange.min} – ₹${priceRange.max}`}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  </div>

                  {/* Stepper Controls */}
                  <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between">
                    <div className="text-xs font-medium text-text-muted">
                      {qty > 0 ? (
                        <span className="text-coffee font-bold bg-coffee-soft px-2.5 py-1 rounded-md border border-coffee-border">
                          {unitPrice !== null
                            ? `Subtotal: ₹${unitPrice * qty}`
                            : `Subtotal: ₹${priceRange.min * qty} – ₹${priceRange.max * qty}`}
                        </span>
                      ) : (
                        <span className="text-text-muted">Tap + to add</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDecrement(pack.id)}
                        disabled={qty === 0}
                        aria-label={`Decrease ${pack.weightLabel}`}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                          qty > 0
                            ? "bg-soft-beige hover:bg-muted text-dark border border-border-strong active:scale-95 shadow-2xs cursor-pointer"
                            : "bg-muted text-text-muted/60 border border-border opacity-65 cursor-not-allowed"
                        }`}
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <span className="w-8 text-center font-bold text-base text-dark">
                        {qty}
                      </span>

                      <button
                        onClick={() => handleIncrement(pack.id)}
                        aria-label={`Increase ${pack.weightLabel}`}
                        className="w-9 h-9 rounded-xl flex items-center justify-center bg-coffee-solid hover:bg-coffee-solid-hover text-coffee-solid-fg shadow-xs active:scale-95 transition-all cursor-pointer font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Sticky Bottom Order Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-warm-white/95 backdrop-blur-xl border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-6px_25px_rgba(0,0,0,0.08)]">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <span>{t("totalWeight")}:</span>
              <span className="font-bold text-dark bg-soft-beige px-2 py-0.5 rounded-md text-[11px]">
                {totalItemsCount > 0 ? formattedWeight : "0g"}
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xs font-semibold text-text-muted">₹</span>
              <span className="text-2xl font-bold font-serif text-coffee">
                {totalItemsCount > 0 && !selectedCoffeeType
                  ? `${minTotalAmount}–${maxTotalAmount}`
                  : totalAmount}
              </span>
            </div>
          </div>

          <button
            onClick={handleCheckoutClick}
            className={`flex-1 max-w-xs py-3.5 px-4 sm:px-6 rounded-2xl font-bold text-xs sm:text-base flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp ${
              isOrderValid
                ? "bg-whatsapp hover:bg-whatsapp-hover text-white shadow-md shadow-whatsapp/30 active:scale-[0.98] cursor-pointer"
                : "bg-muted text-text-secondary border border-border-strong hover:bg-soft-beige cursor-pointer shadow-none"
            }`}
          >
            {isOrderValid && (
              <i className="ph-fill ph-whatsapp-logo text-base sm:text-xl shrink-0"></i>
            )}
            <span className="whitespace-nowrap">
              {totalItemsCount === 0
                ? t("addItemNotice")
                : !selectedCoffeeType && !selectedPowderType
                ? t("selectionRequiredNotice")
                : !selectedCoffeeType
                ? t("coffeeTypeRequired")
                : !selectedPowderType
                ? t("powderTypeRequired")
                : !customerName.trim()
                ? t("yourNameRequired")
                : t("orderViaWhatsApp")}
            </span>
          </button>
        </div>
      </div>

      {/* Order Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-warm-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-border max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-coffee-soft flex items-center justify-center text-coffee border border-coffee-border">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-dark">
                    {t("confirmTitle")}
                  </h3>
                  <p className="text-xs text-text-muted">
                    Host Athula Rao K (+91 {HOST_PHONE_NUMBER})
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-text-secondary mb-4 leading-relaxed">
              {t("confirmSubtitle")}
            </p>

            {/* Order Review List */}
            <div className="bg-soft-beige/65 rounded-2xl p-4 border border-border mb-4 flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2.5 border-b border-border text-xs text-text-secondary">
                <span>Guest: <strong className="text-dark font-semibold">{customerName}</strong></span>
                <span>Total Weight: <strong className="text-dark font-semibold">{formattedWeight}</strong></span>
              </div>

              {/* Selections Summary */}
              <div className="grid grid-cols-2 gap-2 pb-2.5 border-b border-border">
                <div className="bg-warm-white rounded-xl p-2.5 border border-border shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-0.5">
                    {t("coffeeTypeLabel")}
                  </span>
                  <span className="text-xs font-bold text-coffee block truncate">
                    {selectedCoffeeType === "arabica" ? t("arabicaTitle") : t("robustaTitle")}
                  </span>
                  <span className="text-[10px] text-text-muted block">
                    {selectedCoffeeType === "arabica" ? t("arabicaRatio") : t("robustaRatio")}
                  </span>
                </div>

                <div className="bg-warm-white rounded-xl p-2.5 border border-border shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-0.5">
                    {t("powderTypeLabel")}
                  </span>
                  <span className="text-xs font-bold text-coffee block truncate">
                    {selectedPowderType === "filter" ? t("filterPowderTitle") : t("nicePowderTitle")}
                  </span>
                  <span className="text-[10px] text-text-muted block">
                    {selectedPowderType === "filter" ? t("filterPowderSubtitle") : t("nicePowderSubtitle")}
                  </span>
                </div>
              </div>

              {/* Packs */}
              {selectedCoffeeType &&
                COFFEE_PACKS.map((pack) => {
                  const qty = quantities[pack.id] || 0;
                  if (qty === 0) return null;
                  const unitPrice = getPackPrice(pack, selectedCoffeeType);
                  return (
                    <div key={pack.id} className="flex justify-between items-center text-sm">
                      <span className="font-semibold text-dark">
                        {qty}x {pack.weightLabel}
                      </span>
                      <span className="font-bold text-coffee">
                        ₹{unitPrice * qty}
                      </span>
                    </div>
                  );
                })}

              <div className="flex justify-between items-center pt-2.5 mt-1 border-t border-border font-bold">
                <span className="text-sm text-dark">{t("totalAmount")}</span>
                <span className="text-lg text-coffee">₹{totalAmount}</span>
              </div>
            </div>

            <p className="text-[11px] text-text-muted italic text-center mb-4 tracking-wide">
              {t("packagingDisclaimer")}
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsConfirmModalOpen(false)}
                className="flex-1 py-3 px-3 sm:px-4 rounded-xl border border-border-strong text-xs sm:text-sm font-semibold text-text-secondary hover:bg-soft-beige transition-colors whitespace-nowrap text-center cursor-pointer"
              >
                {t("cancelButton")}
              </button>
              <button
                onClick={handleConfirmOrder}
                className="flex-1 py-3 px-3 sm:px-4 rounded-xl bg-whatsapp hover:bg-whatsapp-hover text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 shadow-md shadow-whatsapp/25 transition-all active:scale-[0.98] whitespace-nowrap text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
              >
                <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg shrink-0"></i>
                <span className="whitespace-nowrap">{t("confirmButton")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
