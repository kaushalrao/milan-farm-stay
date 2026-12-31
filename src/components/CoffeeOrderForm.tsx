"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Coffee, User, Sparkles, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import Coffee3DHero from "./Coffee3DHero";
import SubpageHeader from "./ui/SubpageHeader";
import FloatingBottomBar from "./ui/FloatingBottomBar";
import QuantityStepper from "./ui/QuantityStepper";
import { Button } from "./ui/Button";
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
  getStartingPrice,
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

  // Load guest name & blend preferences from local storage on mount
  useEffect(() => {
    const savedName = safeLocalStorageGet(STORAGE_KEYS.customerName);
    const savedCoffee = safeLocalStorageGet(STORAGE_KEYS.coffeeType);
    const savedPowder = safeLocalStorageGet(STORAGE_KEYS.powderType);

    if (!savedName && !savedCoffee && !savedPowder) return;
    const timer = window.setTimeout(() => {
      if (savedName) setCustomerName(savedName);
      if (savedCoffee === "arabica" || savedCoffee === "robusta") {
        setSelectedCoffeeType(savedCoffee);
      }
      if (savedPowder === "filter" || savedPowder === "nice") {
        setSelectedPowderType(savedPowder);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync back to local storage
  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEYS.customerName, customerName);
  }, [customerName]);

  useEffect(() => {
    if (selectedCoffeeType) safeLocalStorageSet(STORAGE_KEYS.coffeeType, selectedCoffeeType);
  }, [selectedCoffeeType]);

  useEffect(() => {
    if (selectedPowderType) safeLocalStorageSet(STORAGE_KEYS.powderType, selectedPowderType);
  }, [selectedPowderType]);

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
      title: isArabica ? t("arabicaTitle") : t("robustaTitle"),
      ratio: isArabica ? t("arabicaRatio") : t("robustaRatio"),
      desc: isArabica ? t("arabicaDesc") : t("robustaDesc"),
      startingPrice: getStartingPrice(option.id),
      image: isArabica ? "/images/coffee/arabica-branded.jpg" : "/images/coffee/robusta-branded.jpg",
    };
  });

  const powderOptionCards = POWDER_TYPES.map((option) => {
    const isFilter = option.id === "filter";
    return {
      id: option.id,
      title: isFilter ? t("filterPowderTitle") : t("nicePowderTitle"),
      subtitle: isFilter ? t("filterPowderSubtitle") : t("nicePowderSubtitle"),
      desc: isFilter ? t("filterPowderDesc") : t("nicePowderDesc"),
      image: isFilter ? "/images/coffee/filter-powder-branded.jpg" : "/images/coffee/nice-powder-branded.jpg",
    };
  });

  return (
    <div className="min-h-dvh flex flex-col bg-cream text-text-main font-sans transition-colors duration-300">
      <SubpageHeader
        useHistoryBack
        backHref="/"
        title={t("title")}
        subtitle={t("subtitle")}
        maxWidthClass="max-w-2xl lg:max-w-5xl"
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

      <div className="max-w-2xl lg:max-w-5xl mx-auto w-full px-4 sm:px-6 pb-4 lg:pt-5 lg:pb-8 lg:grid lg:grid-cols-12 lg:gap-10 lg:items-start relative">
        {/* Left Column (Sticky on Desktop: Hero + Guest Details) */}
        <div className="lg:col-span-5 lg:sticky lg:top-16 flex flex-col">
          {/* Hero Section */}
          <div className="pt-7 sm:pt-10 lg:pt-0 pb-6 lg:pb-3 text-center lg:text-left">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-coffee-soft text-coffee text-xs font-semibold uppercase tracking-wider mb-3.5 lg:mb-2.5 border border-coffee-border shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t("directFromFarm")}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[32px] font-serif font-bold text-dark mb-2.5 lg:mb-1.5 tracking-tight">
              {t("title")}
            </h2>

            <p className="text-text-secondary text-sm sm:text-base lg:text-sm max-w-lg mx-auto lg:mx-0 leading-relaxed mb-6 lg:mb-2 font-normal">
              {t("tagline")}
            </p>

            {/* 3D Floating Coffee Pack & Beans Animation */}
            <div className="lg:scale-[0.86] lg:-my-5 origin-center">
              <Coffee3DHero />
            </div>

            <p className="text-[11px] sm:text-xs text-text-muted italic text-center mt-2.5 lg:mt-1 tracking-wide">
              {t("packagingDisclaimer")}
            </p>
          </div>

          {/* Guest Details: Name First */}
          <section
            ref={nameSectionRef}
            className={`mb-8 lg:mb-0 transition-[box-shadow,border-color] duration-200 rounded-3xl ${highlightSection === "name"
                ? "ring-2 ring-danger/40 shadow-md"
                : ""
              }`}
            aria-label="Guest details"
          >
            <div className="bg-warm-white rounded-3xl p-4 sm:p-5 lg:p-4 border border-border shadow-xs">
              <h3 className="text-[15px] sm:text-lg lg:text-base font-serif font-bold text-dark mb-1">
                {t("guestDetailsTitle")}
              </h3>
              <p className="form-hint text-text-muted mb-3.5 lg:mb-2.5">
                {t("guestDetailsSubtitle")}
              </p>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="coffee-customer-name"
                  className="form-label flex items-center gap-1 whitespace-nowrap"
                >
                  {t("yourNameFieldLabel")} <span className="text-accent" aria-hidden="true">*</span>
                </label>
                <div
                  className={`flex items-center bg-soft-beige/70 form-control border transition-[border-color,background-color,box-shadow] duration-150 ${highlightSection === "name" || showNameError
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
                    className="form-input w-full"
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
        </div>

        {/* Right Column (3-Step Blend & Pack Configurator) */}
        <div className="lg:col-span-7 flex flex-col">
          {/* Step 1: Select Coffee Type (Arabica vs Robusta) */}
          <section
            ref={coffeeTypeRef}
            className={`mb-8 transition-[box-shadow] duration-200 rounded-3xl ${highlightSection === "coffee"
                ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
                : ""
              }`}
            aria-label="Select Coffee Type"
          >
          <div className="mb-3.5">
            <div className="flex items-center justify-between gap-2 min-h-[28px]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                  1
                </span>
                <h3 className="text-[17px] sm:text-xl font-serif font-bold text-dark leading-tight truncate">
                  {t("selectCoffeeType")}
                </h3>
              </div>
              {selectedCoffeeType && (
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-[11.5px] font-semibold text-success bg-success-soft/80 border border-success-border px-2 sm:px-2.5 py-0.5 rounded-full shrink-0 max-w-[135px] sm:max-w-[185px]">
                  <Check className="w-3 h-3 stroke-[2.75] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {coffeeOptionCards.find((c) => c.id === selectedCoffeeType)?.title}
                  </span>
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted mt-0.5 pl-[34px] leading-snug">
              {t("selectCoffeeTypeSubtitle")}
            </p>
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
                  className={`group relative overflow-hidden rounded-2xl text-left cursor-pointer transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-out)] active:scale-[0.99] border flex flex-row sm:flex-col items-stretch focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                    isSelected
                      ? "bg-warm-white border-2 border-coffee shadow-md ring-2 ring-coffee/15"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  <div className="relative w-28 sm:w-full shrink-0 min-h-[108px] sm:min-h-0 sm:aspect-[4/3] overflow-hidden bg-soft-beige border-r sm:border-r-0 sm:border-b border-border/60">
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      sizes="(max-width: 640px) 112px, 320px"
                      className="object-cover object-[38%_50%] sm:object-center transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                    />
                  </div>

                  <div
                    aria-hidden="true"
                    className={`absolute top-2.5 right-2.5 z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-[transform,background-color,border-color,box-shadow] duration-150 ${
                      isSelected
                        ? "bg-coffee-solid text-coffee-solid-fg sm:ring-2 sm:ring-warm-white shadow-sm sm:shadow-md scale-105"
                        : "border-2 border-border-strong sm:bg-black/25 sm:border-white/85 sm:backdrop-blur-xs sm:group-hover:bg-black/35"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />}
                  </div>

                  <div className="p-3 sm:p-4 pr-9 sm:pr-4 flex flex-col justify-center gap-1 sm:gap-1.5 min-w-0 flex-1 w-full">
                    <div>
                      <h4 className="text-[16px] sm:text-xl font-serif font-bold text-dark leading-snug">
                        {card.title}
                      </h4>
                      <p className="text-[11.5px] sm:text-xs font-semibold text-coffee mt-0.5 tabular-nums">
                        {card.ratio} · {t("fromPrice", { price: card.startingPrice })}
                      </p>
                    </div>

                    <p className="text-[11.5px] sm:text-xs text-text-secondary leading-snug sm:leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

                    {/* Step 2: Select Powder Type (Filter vs Nice Powder) */}
                    <section
                      ref={powderTypeRef}
                      className={`mb-8 transition-all duration-300 rounded-3xl ${highlightSection === "powder"
                          ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
                          : ""
                        }`}
                      aria-label="Select Powder Type"
                    >
                      <div className="mb-3.5">
                        <div className="flex items-center justify-between gap-2 min-h-[28px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                              2
                            </span>
                            <h3 className="text-[17px] sm:text-xl font-serif font-bold text-dark leading-tight truncate">
                              {t("selectPowderType")}
                            </h3>
                          </div>
                          {selectedPowderType && (
                            <span className="inline-flex items-center gap-1 text-[11px] sm:text-[11.5px] font-semibold text-success bg-success-soft/80 border border-success-border px-2 sm:px-2.5 py-0.5 rounded-full shrink-0 max-w-[135px] sm:max-w-[185px]">
                              <Check className="w-3 h-3 stroke-[2.75] shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {powderOptionCards.find((c) => c.id === selectedPowderType)?.title}
                              </span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-muted mt-0.5 pl-[34px] leading-snug">
                          {t("selectPowderTypeSubtitle")}
                        </p>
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
                  className={`group relative overflow-hidden rounded-2xl text-left cursor-pointer transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-out)] active:scale-[0.99] border flex flex-row sm:flex-col items-stretch focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                    isSelected
                      ? "bg-warm-white border-2 border-coffee shadow-md ring-2 ring-coffee/15"
                      : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                  }`}
                >
                  <div className="relative w-28 sm:w-full shrink-0 min-h-[108px] sm:min-h-0 sm:aspect-[4/3] overflow-hidden bg-soft-beige border-r sm:border-r-0 sm:border-b border-border/60">
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      sizes="(max-width: 640px) 112px, 320px"
                      className="object-cover transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                    />
                  </div>

                  <div
                    aria-hidden="true"
                    className={`absolute top-2.5 right-2.5 z-10 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-[transform,background-color,border-color,box-shadow] duration-150 ${
                      isSelected
                        ? "bg-coffee-solid text-coffee-solid-fg sm:ring-2 sm:ring-warm-white shadow-sm sm:shadow-md scale-105"
                        : "border-2 border-border-strong sm:bg-black/25 sm:border-white/85 sm:backdrop-blur-xs sm:group-hover:bg-black/35"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />}
                  </div>

                  <div className="p-3 sm:p-4 pr-9 sm:pr-4 flex flex-col justify-center gap-1 sm:gap-1.5 min-w-0 flex-1 w-full">
                    <div>
                      <h4 className="text-[15px] sm:text-lg font-serif font-bold text-dark leading-snug">
                        {card.title}
                      </h4>
                      <p className="text-[11.5px] sm:text-xs font-semibold text-coffee mt-0.5">
                        {card.subtitle}
                      </p>
                    </div>

                    <p className="text-[11.5px] sm:text-xs text-text-secondary leading-snug sm:leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

                              {/* Step 3: Pack Selection */}
                              <section
                                ref={packsSectionRef}
                                className={`mb-10 transition-all duration-300 rounded-3xl ${highlightSection === "packs"
                                    ? "ring-2 ring-danger/40 shadow-md p-2 -m-2"
                                    : ""
                                  }`}
                                aria-label="Pack size and quantity selection"
                              >
                                <div className="mb-4">
                                  <div className="flex items-center justify-between gap-2 min-h-[28px]">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="w-6 h-6 rounded-full bg-coffee-solid text-coffee-solid-fg text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs">
                                        3
                                      </span>
                                      <h3 className="text-[17px] sm:text-xl font-serif font-bold text-dark leading-tight truncate">
                                        {t("selectQuantity")}
                                      </h3>
                                    </div>
                                    {totalItemsCount > 0 && (
                                      <span className="text-[11px] sm:text-xs font-bold text-text-secondary bg-soft-beige px-2.5 py-0.5 rounded-full border border-border shrink-0">
                                        {t("packCount", { count: totalItemsCount })}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-text-muted mt-0.5 pl-[34px] leading-snug">
                                    {selectedCoffeeType && selectedPowderType ? (
                                      <span className="inline-flex items-center gap-1.5 bg-coffee-soft text-coffee border border-coffee-border px-2 py-0.5 rounded-md font-semibold text-[11px]">
                                        {selectedCoffeeType === "arabica" ? "Arabica 80/20" : "Robusta 80/20"} • {selectedPowderType === "filter" ? "Filter Grind" : "Nice Grind"}
                                      </span>
                                    ) : (
                                      <span>{t("selectPackSizesPrompt")}</span>
                                    )}
                                  </p>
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
                                              className={`rounded-2xl p-3.5 sm:p-4 transition-[border-color,box-shadow] duration-200 ease-[var(--ease-out)] border flex items-center justify-between gap-4 ${isSelected
                                                  ? "bg-warm-white border-2 border-coffee shadow-md ring-1 ring-coffee/15"
                                                  : "bg-warm-white border border-border hover:border-coffee/50 hover:shadow-sm"
                                                }`}
                                            >
                                              <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2.5 flex-wrap">
                                                  <h4 className="text-xl sm:text-2xl font-serif font-bold text-dark">
                                                    {pack.weightLabel}
                                                  </h4>
                                                  <span className="text-lg sm:text-xl font-bold text-coffee tabular-nums">
                                                    {unitPrice !== null
                                                      ? `₹${unitPrice}`
                                                      : `₹${priceRange.min}–₹${priceRange.max}`}
                                                  </span>
                                                  {pack.isPopular && pack.badge && (
                                                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-coffee-solid text-coffee-solid-fg shadow-xs shrink-0">
                                                      {pack.badge}
                                                    </span>
                                                  )}
                                                </div>

                                                <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-snug">
                                                  {desc}
                                                </p>
                                              </div>

                                              <QuantityStepper
                                                value={qty}
                                                onIncrement={() => handleIncrement(pack.id)}
                                                onDecrement={() => handleDecrement(pack.id)}
                                                itemLabel={pack.weightLabel}
                                                tone="coffee"
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </section>
                                  </div>
                                </div>

                                {/* Sticky Floating Bottom Order Bar */}
                                <FloatingBottomBar maxWidthClass="max-w-2xl lg:max-w-5xl" compact={totalItemsCount === 0}>
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex flex-col min-w-0 shrink-0">
                                      <div className="flex items-center gap-1.5 text-[11px] text-text-muted whitespace-nowrap">
                                        <span>{t("totalWeight")}:</span>
                                        <span className="font-bold text-dark bg-soft-beige px-2 py-0.5 rounded-md tabular-nums">
                                          {totalItemsCount > 0 ? formattedWeight : "0g"}
                                        </span>
                                      </div>
                                      <div className="flex items-baseline gap-1 mt-0.5 whitespace-nowrap">
                                        <span className="text-xs font-semibold text-text-muted">₹</span>
                                        <span className="text-xl sm:text-2xl font-bold text-coffee tabular-nums">
                                          {totalItemsCount > 0 && !selectedCoffeeType
                                            ? `${minTotalAmount}–${maxTotalAmount}`
                                            : totalAmount}
                                        </span>
                                      </div>
                                    </div>

                                    <Button
                                      variant={isOrderValid ? "whatsapp" : "secondary"}
                                      onClick={handleCheckoutClick}
                                      leftIcon={
                                        isOrderValid ? (
                                          <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg shrink-0" aria-hidden="true"></i>
                                        ) : undefined
                                      }
                                      className={`py-3 px-3.5 sm:px-5 rounded-2xl font-bold text-xs sm:text-sm min-w-0 max-w-[60%] sm:max-w-none text-center leading-tight sm:whitespace-nowrap ${isOrderValid
                                          ? "shadow-md shadow-whatsapp/30"
                                          : "bg-soft-beige text-text-secondary border-border-strong hover:bg-muted shadow-xs"
                                        }`}
                                    >
                                      <span>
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
                                    </Button>
                                  </div>
                                </FloatingBottomBar>

                                {/* Order Confirmation Modal */}
                                <Modal
                                  isOpen={isConfirmModalOpen}
                                  onClose={() => setIsConfirmModalOpen(false)}
                                  ariaLabelledBy="coffee-confirm-title"
                                  align="bottom-sheet"
                                  maxWidthClass="max-w-lg"
                                  className="p-5 sm:p-6"
                                >
                                  {/* Mobile bottom-sheet drag handle */}
                                  <div
                                    className="w-10 h-1 rounded-full bg-border-strong mx-auto -mt-1.5 mb-3 sm:hidden"
                                    aria-hidden="true"
                                  />

                                  <Modal.Header
                                    title={t("confirmTitle")}
                                    subtitle="WhatsApp · Athula Rao K"
                                    titleId="coffee-confirm-title"
                                    icon={
                                      selectedCoffeeType ? (
                                        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-coffee-soft border border-coffee-border shrink-0 shadow-2xs">
                                          <Image
                                            src={
                                              selectedCoffeeType === "arabica"
                                                ? "/images/coffee/arabica-branded.jpg"
                                                : "/images/coffee/robusta-branded.jpg"
                                            }
                                            alt={
                                              selectedCoffeeType === "arabica"
                                                ? t("arabicaTitle")
                                                : t("robustaTitle")
                                            }
                                            fill
                                            sizes="40px"
                                            className="object-cover object-[38%_50%]"
                                          />
                                        </div>
                                      ) : (
                                        <div className="w-10 h-10 rounded-full bg-coffee-soft flex items-center justify-center text-coffee border border-coffee-border shrink-0">
                                          <Coffee className="w-5 h-5" aria-hidden="true" />
                                        </div>
                                      )
                                    }
                                    onClose={() => setIsConfirmModalOpen(false)}
                                    closeLabel={t("closeConfirmationDialog")}
                                    className="mb-4"
                                  />

                                  {/* Order Review List */}
                                  <div className="bg-soft-beige/65 rounded-2xl p-4 border border-border mb-4 flex flex-col gap-3">
                                    <div className="flex justify-between items-center pb-2.5 border-b border-border text-xs text-text-secondary gap-2">
                                      <span className="truncate">{t("guestLabel")} <strong className="text-dark font-semibold">{customerName.trim()}</strong></span>
                                      <span className="whitespace-nowrap">{t("totalWeightColon")} <strong className="text-dark font-semibold tabular-nums">{formattedWeight}</strong></span>
                                    </div>

                                    {/* Selections Summary */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2.5 border-b border-border">
                                      <div className="bg-warm-white rounded-xl p-2.5 border border-border shadow-2xs flex items-center gap-2.5 min-w-0">
                                        {selectedCoffeeType && (
                                          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-border/80 bg-soft-beige">
                                            <Image
                                              src={
                                                selectedCoffeeType === "arabica"
                                                  ? "/images/coffee/arabica-branded.jpg"
                                                  : "/images/coffee/robusta-branded.jpg"
                                              }
                                              alt={
                                                selectedCoffeeType === "arabica"
                                                  ? t("arabicaTitle")
                                                  : t("robustaTitle")
                                              }
                                              fill
                                              sizes="40px"
                                              className="object-cover object-[38%_50%]"
                                            />
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-0.5">
                                            {t("coffeeTypeLabel")}
                                          </span>
                                          <span className="text-xs font-bold text-coffee block truncate">
                                            {selectedCoffeeType === "arabica" ? t("arabicaTitle") : t("robustaTitle")}
                                          </span>
                                          <span className="text-[10px] text-text-muted block truncate">
                                            {selectedCoffeeType === "arabica" ? t("arabicaRatio") : t("robustaRatio")}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="bg-warm-white rounded-xl p-2.5 border border-border shadow-2xs flex items-center gap-2.5 min-w-0">
                                        {selectedPowderType && (
                                          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-border/80 bg-soft-beige">
                                            <Image
                                              src={
                                                selectedPowderType === "filter"
                                                  ? "/images/coffee/filter-powder-branded.jpg"
                                                  : "/images/coffee/nice-powder-branded.jpg"
                                              }
                                              alt={
                                                selectedPowderType === "filter"
                                                  ? t("filterPowderTitle")
                                                  : t("nicePowderTitle")
                                              }
                                              fill
                                              sizes="40px"
                                              className="object-cover"
                                            />
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-0.5">
                                            {t("powderTypeLabel")}
                                          </span>
                                          <span className="text-xs font-bold text-coffee block truncate">
                                            {selectedPowderType === "filter" ? t("filterPowderTitle") : t("nicePowderTitle")}
                                          </span>
                                          <span className="text-[10px] text-text-muted block truncate">
                                            {selectedPowderType === "filter" ? t("filterPowderSubtitle") : t("nicePowderSubtitle")}
                                          </span>
                                        </div>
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

                                  <Modal.Footer className="mt-0 flex-row items-center gap-3">
                                    <Button
                                      variant="secondary"
                                      onClick={() => setIsConfirmModalOpen(false)}
                                      className="flex-1 py-3 px-3 sm:px-4 text-xs sm:text-sm leading-tight text-center"
                                    >
                                      {t("cancelButton")}
                                    </Button>
                                    <Button
                                      variant="whatsapp"
                                      onClick={handleConfirmOrder}
                                      leftIcon={
                                        <i className="ph-fill ph-whatsapp-logo text-base sm:text-lg shrink-0" aria-hidden="true"></i>
                                      }
                                      className="flex-[1.5] py-3 px-3 sm:px-4 text-xs sm:text-sm font-bold shadow-md shadow-whatsapp/25 leading-tight text-center"
                                    >
                                      <span className="leading-tight text-center">{t("confirmButton")}</span>
                                    </Button>
                                  </Modal.Footer>
                                </Modal>
                            </div>
                            );
}
