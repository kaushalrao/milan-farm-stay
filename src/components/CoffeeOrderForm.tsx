"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Coffee, User, Sparkles, Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Coffee3DHero from "./Coffee3DHero";
import SubpageHeader from "./ui/SubpageHeader";
import QuantityStepper from "./ui/QuantityStepper";
import Modal from "./ui/Modal";
import { STORAGE_KEYS } from "@/config/site";
import { openWhatsApp, safeLocalStorageGet, safeLocalStorageSet } from "@/utils/browser";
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
  const [nameTouched, setNameTouched] = useState(false);

  // Section refs for smooth scrolling to unselected requirements
  const nameSectionRef = useRef<HTMLElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const coffeeTypeRef = useRef<HTMLElement>(null);
  const powderTypeRef = useRef<HTMLElement>(null);
  const packsSectionRef = useRef<HTMLElement>(null);

  // Load guest name from local storage on mount (shared with FoodOrderForm)
  useEffect(() => {
    const savedName = safeLocalStorageGet(STORAGE_KEYS.customerName);
    if (savedName) {
      const timer = window.setTimeout(() => setCustomerName(savedName), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Sync back to local storage
  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEYS.customerName, customerName);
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
  const showNameError = nameTouched && customerName.trim() === "";

  const handleCheckoutClick = () => {
    if (!isOrderValid) {
      // Guide user to the missing requirement
      if (!customerName.trim()) {
        setNameTouched(true);
        nameSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => nameInputRef.current?.focus(), 250);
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

    openWhatsApp(`91${HOST_PHONE_NUMBER}`, message);
  };

  const coffeeOptionCards = COFFEE_TYPES.map((option) => {
    const isArabica = option.id === "arabica";
    return {
      id: option.id,
      badge: isArabica ? t("arabicaBadge") : t("robustaBadge"),
      title: isArabica ? t("arabicaTitle") : t("robustaTitle"),
      ratio: isArabica ? t("arabicaRatio") : t("robustaRatio"),
      desc: isArabica ? t("arabicaDesc") : t("robustaDesc"),
      priceSummary: COFFEE_PACKS.map((p) => `${p.weightLabel} ₹${p.prices[option.id]}`).join(" · "),
      notes: isArabica ? [t("note1"), t("note2"), t("note4")] : option.tastingNotes,
      badgeClass: isArabica
        ? "bg-coffee-soft text-coffee border-coffee-border"
        : "bg-soft-beige text-dark border-border-strong",
      priceClass: "text-coffee",
    };
  });

  const powderOptionCards = POWDER_TYPES.map((option) => {
    const isFilter = option.id === "filter";
    return {
      id: option.id,
      badge: isFilter ? "Traditional Drip" : "Fine Grind",
      badgeClass: isFilter
        ? "bg-coffee-soft text-coffee border-coffee-border"
        : "bg-soft-beige text-dark border-border-strong",
      title: isFilter ? t("filterPowderTitle") : t("nicePowderTitle"),
      subtitle: isFilter ? t("filterPowderSubtitle") : t("nicePowderSubtitle"),
      desc: isFilter ? t("filterPowderDesc") : t("nicePowderDesc"),
      idealFor: isFilter
        ? "Brass/Steel Filter, French Press"
        : "Stovetop Boil, Instant Decoction, Moka Pot",
    };
  });

  return (
    <div className="min-h-screen bg-cream text-text-main font-sans pb-36 transition-colors duration-300">
      <SubpageHeader
        useHistoryBack
        backHref="/"
        title={t("title")}
        subtitle={t("subtitle")}
        maxWidthClass="max-w-2xl"
        accentHoverClass="hover:text-coffee"
        focusOutlineClass="focus-visible:outline-coffee"
        titleColorClass="text-coffee"
        surfaceClass="bg-cream/95"
        showLanguageSelect
        leadingIcon={
          <div className="w-8 h-8 rounded-full bg-coffee-soft flex items-center justify-center border border-coffee-border p-1">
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
        }
      />

      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 relative">
        {/* Hero Section */}
        <div className="pt-7 sm:pt-10 pb-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-coffee-soft text-coffee text-xs font-semibold uppercase tracking-wider mb-3.5 border border-coffee-border shadow-2xs">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t("directFromFarm")}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-dark mb-2.5 tracking-tight">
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
              ? "ring-2 ring-danger/40 shadow-md"
              : ""
          }`}
          aria-label="Guest details"
        >
          <div className="bg-warm-white rounded-3xl p-4 sm:p-6 border border-border shadow-xs">
            <h3 className="text-[15px] sm:text-lg font-serif font-bold text-dark mb-1">
              {t("guestDetailsTitle")}
            </h3>
            <p className="text-[11px] sm:text-xs text-text-muted mb-3.5">
              Enter your name so Host Athula Rao K can prepare your order.
            </p>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="coffee-customer-name"
                className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1 whitespace-nowrap"
              >
                Your Name <span className="text-accent" aria-hidden="true">*</span>
              </label>
              <div
                className={`flex items-center bg-soft-beige/70 rounded-2xl px-3 sm:px-3.5 min-h-[42px] sm:min-h-[48px] border transition-all ${
                  highlightSection === "name" || showNameError
                    ? "border-danger bg-danger-soft/20 ring-2 ring-danger/20"
                    : "border-border focus-within:border-coffee focus-within:bg-warm-white focus-within:ring-2 focus-within:ring-coffee/15"
                }`}
              >
                <User className="w-4 h-4 text-coffee mr-2.5 sm:mr-3 shrink-0" aria-hidden="true" />
                <input
                  ref={nameInputRef}
                  id="coffee-customer-name"
                  name="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="done"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onBlur={() => setNameTouched(true)}
                  aria-invalid={showNameError ? "true" : undefined}
                  aria-describedby={showNameError ? "coffee-name-error" : undefined}
                  placeholder="e.g., Priya Sharma"
                  className="bg-transparent border-none outline-none text-text-main w-full text-sm sm:text-base font-semibold placeholder:text-text-muted/80"
                />
              </div>
              {showNameError && (
                <p id="coffee-name-error" role="alert" className="text-xs font-semibold text-danger pl-1">
                  {t("yourNameRequired")}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Step 1: Select Coffee Type (Arabica vs Robusta) */}
        <section
          ref={coffeeTypeRef}
          className={`mb-8 transition-all duration-300 rounded-3xl ${
            highlightSection === "coffee"
              ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
              : ""
          }`}
          aria-label="Select Coffee Type"
        >
          <div className="flex items-center justify-between gap-2 mb-3.5">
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
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-success bg-success-soft border border-success-border px-2.5 py-1 rounded-full shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Selected</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Coffee Blend Type">
            {coffeeOptionCards.map((card) => {
              const isSelected = selectedCoffeeType === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCoffeeType(card.id)}
                  role="radio"
                  aria-checked={isSelected}
                  className={`relative rounded-2xl p-4 sm:p-5 text-left cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                    isSelected
                      ? "bg-warm-white border-2 border-coffee shadow-md ring-2 ring-coffee/15"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${card.badgeClass}`}
                      >
                        {card.badge}
                      </span>
                      <div
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all shrink-0 ${
                          isSelected
                            ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                            : "border-2 border-border-strong"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>

                    <h4 className="text-lg sm:text-xl font-serif font-bold text-dark mb-1">
                      {card.title}
                    </h4>
                    <div
                      className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold mb-2 border ${card.badgeClass}`}
                    >
                      {card.ratio}
                    </div>
                    <p className={`text-[11px] font-bold mb-2 tabular-nums ${card.priceClass}`}>
                      {card.priceSummary}
                    </p>

                    <p className="text-xs text-text-secondary leading-relaxed mb-3">
                      {card.desc}
                    </p>
                  </div>

                  {/* Tasting Notes */}
                  <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-border w-full">
                    {card.notes.map((note) => (
                      <span
                        key={note}
                        className="text-[10px] font-medium px-2.5 py-0.5 rounded-md bg-soft-beige text-coffee border border-coffee-border/70"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Select Powder Type (Filter vs Nice Powder) */}
        <section
          ref={powderTypeRef}
          className={`mb-8 transition-all duration-300 rounded-3xl ${
            highlightSection === "powder"
              ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
              : ""
          }`}
          aria-label="Select Powder Type"
        >
          <div className="flex items-center justify-between gap-2 mb-3.5">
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
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-success bg-success-soft border border-success-border px-2.5 py-1 rounded-full shrink-0">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Selected</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Powder Grind Type">
            {powderOptionCards.map((card) => {
              const isSelected = selectedPowderType === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedPowderType(card.id)}
                  role="radio"
                  aria-checked={isSelected}
                  className={`relative rounded-2xl p-4 sm:p-5 text-left cursor-pointer transition-all duration-200 border flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                    isSelected
                      ? "bg-warm-white border-2 border-coffee shadow-md ring-2 ring-coffee/15"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${card.badgeClass}`}
                      >
                        {card.id === "filter" ? (
                          <Coffee className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{card.badge}</span>
                      </span>
                      <div
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all shrink-0 ${
                          isSelected
                            ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                            : "border-2 border-border-strong"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>

                    <h4 className="text-base sm:text-lg font-serif font-bold text-dark mb-0.5">
                      {card.title}
                    </h4>
                    <p className="text-[11px] font-semibold text-coffee mb-2">
                      {card.subtitle}
                    </p>

                    <p className="text-xs text-text-secondary leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div className="mt-3.5 pt-2.5 border-t border-border w-full">
                    <span className="text-[11px] text-text-muted">
                      Ideal for: <strong className="text-dark font-semibold">{card.idealFor}</strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 3: Pack Selection */}
        <section
          ref={packsSectionRef}
          className={`mb-10 transition-all duration-300 rounded-3xl ${
            highlightSection === "packs"
              ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
              : ""
          }`}
          aria-label="Pack size and quantity selection"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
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
              <span className="text-xs font-bold text-text-secondary bg-soft-beige px-2.5 py-1 rounded-full border border-border shrink-0">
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
                  className={`rounded-2xl p-4 sm:p-5 transition-all duration-200 border ${
                    isSelected
                      ? "bg-warm-white border-2 border-coffee shadow-md ring-1 ring-coffee/15"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <h4 className="text-xl sm:text-2xl font-serif font-bold text-dark">
                        {pack.weightLabel}
                      </h4>
                      <span className="text-lg sm:text-xl font-bold text-coffee tabular-nums">
                        {unitPrice !== null
                          ? `₹${unitPrice}`
                          : `₹${priceRange.min}–₹${priceRange.max}`}
                      </span>
                    </div>

                    {pack.badge && (
                      <span
                        className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shrink-0 ${
                          pack.isPopular
                            ? "bg-coffee-solid text-coffee-solid-fg shadow-xs"
                            : pack.id === "1kg"
                            ? "bg-success-soft text-success border border-success-border"
                            : "bg-soft-beige text-text-secondary border border-border"
                        }`}
                      >
                        {pack.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {desc}
                  </p>

                  {/* Stepper Controls */}
                  <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between gap-3">
                    <div className="text-xs font-medium text-text-muted">
                      {qty > 0 ? (
                        <span className="text-coffee font-bold bg-coffee-soft px-2.5 py-1 rounded-md border border-coffee-border tabular-nums">
                          {unitPrice !== null
                            ? `Subtotal: ₹${unitPrice * qty}`
                            : `Subtotal: ₹${priceRange.min * qty}–₹${priceRange.max * qty}`}
                        </span>
                      ) : (
                        <span className="text-text-muted">Tap + to add</span>
                      )}
                    </div>

                    <QuantityStepper
                      value={qty}
                      onIncrement={() => handleIncrement(pack.id)}
                      onDecrement={() => handleDecrement(pack.id)}
                      itemLabel={pack.weightLabel}
                      tone="coffee"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Sticky Bottom Order Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-warm-white/95 backdrop-blur-xl border-t border-border px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_25px_rgba(0,0,0,0.08)]">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-text-muted whitespace-nowrap">
              <span>{t("totalWeight")}:</span>
              <span className="font-bold text-dark bg-soft-beige px-2 py-0.5 rounded-md tabular-nums">
                {totalItemsCount > 0 ? formattedWeight : "0g"}
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5 whitespace-nowrap">
              <span className="text-xs font-semibold text-text-muted">₹</span>
              <span className="text-xl sm:text-2xl font-bold font-serif text-coffee tabular-nums">
                {totalItemsCount > 0 && !selectedCoffeeType
                  ? `${minTotalAmount}–${maxTotalAmount}`
                  : totalAmount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckoutClick}
            className={`py-3 px-4 sm:px-5 rounded-2xl font-bold text-[13px] sm:text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp ${
              isOrderValid
                ? "bg-whatsapp hover:bg-whatsapp-hover text-white shadow-md shadow-whatsapp/30 active:scale-[0.98] cursor-pointer"
                : "bg-soft-beige text-text-secondary border border-border-strong hover:bg-muted cursor-pointer shadow-xs"
            }`}
          >
            {isOrderValid && (
              <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg shrink-0" aria-hidden="true"></i>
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
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        ariaLabelledBy="coffee-confirm-title"
        align="bottom-sheet"
        maxWidthClass="max-w-lg"
        className="p-6"
      >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-coffee-soft flex items-center justify-center text-coffee border border-coffee-border shrink-0">
                  <Coffee className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 id="coffee-confirm-title" className="text-lg font-serif font-bold text-dark truncate">
                    {t("confirmTitle")}
                  </h3>
                  <p className="text-xs text-text-muted truncate">
                    Host Athula Rao K (+91 {HOST_PHONE_NUMBER})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                aria-label="Close confirmation dialog"
                className="p-1.5 rounded-full bg-soft-beige text-text-secondary hover:text-text-main hover:bg-muted transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-text-secondary mb-4 leading-relaxed">
              {t("confirmSubtitle")}
            </p>

            {/* Order Review List */}
            <div className="bg-soft-beige/65 rounded-2xl p-4 border border-border mb-4 flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2.5 border-b border-border text-xs text-text-secondary gap-2">
                <span className="truncate">Guest: <strong className="text-dark font-semibold">{customerName.trim()}</strong></span>
                <span className="whitespace-nowrap">Total Weight: <strong className="text-dark font-semibold tabular-nums">{formattedWeight}</strong></span>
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
                      <span className="font-bold text-coffee tabular-nums">
                        ₹{unitPrice * qty}
                      </span>
                    </div>
                  );
                })}

              <div className="flex justify-between items-center pt-2.5 mt-1 border-t border-border font-bold">
                <span className="text-sm text-dark">{t("totalAmount")}</span>
                <span className="text-lg text-coffee tabular-nums">₹{totalAmount}</span>
              </div>
            </div>

            <p className="text-[11px] text-text-muted italic text-center mb-4 tracking-wide">
              {t("packagingDisclaimer")}
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="flex-1 py-3 px-3 sm:px-4 rounded-xl border border-border-strong text-xs sm:text-sm font-semibold text-text-secondary hover:bg-soft-beige transition-colors whitespace-nowrap text-center cursor-pointer"
              >
                {t("cancelButton")}
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                className="flex-1 py-3 px-3 sm:px-4 rounded-xl bg-whatsapp hover:bg-whatsapp-hover text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 shadow-md shadow-whatsapp/25 transition-all active:scale-[0.98] whitespace-nowrap text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
              >
                <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg shrink-0" aria-hidden="true"></i>
                <span className="whitespace-nowrap">{t("confirmButton")}</span>
              </button>
            </div>
      </Modal>
    </div>
  );
}
