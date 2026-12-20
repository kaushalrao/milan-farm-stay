"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Calendar,
  Send,
  Leaf,
  Info,
  Search,
  Users,
  ChevronUp,
  ChevronDown,
  User,
  Sun,
  Moon,
  X,
  Clock,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Minus,
  Plus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { MENU_DATA, CATEGORIES, VENDOR_PHONE_NUMBER } from "@/data/foodMenu";
import { STORAGE_KEYS } from "@/config/site";
import {
  getLocalDateString,
  openWhatsApp,
  safeLocalStorageGet,
  safeLocalStorageSet,
  slugify,
} from "@/utils/browser";
import SubpageHeader from "./ui/SubpageHeader";
import QuantityStepper from "./ui/QuantityStepper";
import Modal from "./ui/Modal";

const ALL_MENU_ITEMS = Object.values(MENU_DATA).flat();
const FREE_DELIVERY_THRESHOLD = 600;
const DELIVERY_FEE_AMOUNT = 100;

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function FoodOrderForm() {
  const [date, setDate] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const dateInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const mealSectionRef = useRef<HTMLDivElement>(null);
  const menuSectionRef = useRef<HTMLDivElement>(null);

  // Set default date to local today after mount to avoid UTC shift & SSR hydration mismatch
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const localToday = getLocalDateString();
      setTodayDate(localToday);
      setDate(localToday);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [meal, setMeal] = useState<"Lunch" | "Dinner" | "">("Dinner");
  const [cart, setCart] = useState<{ [itemName: string]: number }>({});
  const [activeCategory, setActiveCategory] = useState<string>(CATEGORIES[0]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [highlightField, setHighlightField] = useState<"name" | "date" | "meal" | "menu" | null>(null);
  const [nameTouched, setNameTouched] = useState(false);
  const t = useTranslations("FoodOrderForm");

  // Initialize with empty state to prevent hydration mismatch
  const [customerName, setCustomerName] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Load from local storage on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedName = safeLocalStorageGet(STORAGE_KEYS.customerName);
      const savedMeal = safeLocalStorageGet(STORAGE_KEYS.meal);
      const savedInstructions = safeLocalStorageGet(STORAGE_KEYS.instructions);

      if (savedName) setCustomerName(savedName);
      if (savedMeal === "Lunch" || savedMeal === "Dinner") setMeal(savedMeal);
      if (savedInstructions) setSpecialInstructions(savedInstructions);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Save to local storage when values change
  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEYS.customerName, customerName);
  }, [customerName]);

  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEYS.meal, meal);
  }, [meal]);

  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEYS.instructions, specialInstructions);
  }, [specialInstructions]);

  // Refs for scrollspy
  const sectionRefs = useRef<{ [key: string]: HTMLElement | null }>({});

  useEffect(() => {
    const handleScroll = () => {
      // Don't scrollspy if searching, as layout jumps
      if (searchQuery) return;

      let currentActive = CATEGORIES[0];
      let minDistance = Infinity;

      CATEGORIES.forEach((category) => {
        const element = sectionRefs.current[category];
        if (element) {
          const rect = element.getBoundingClientRect();
          const distance = Math.abs(rect.top - 180);

          if (rect.top <= 230 && distance < minDistance) {
            minDistance = distance;
            currentActive = category;
          }
        }
      });
      setActiveCategory(currentActive);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [searchQuery]);

  const scrollToCategory = (category: string) => {
    setSearchQuery(""); // Clear search when clicking category
    setTimeout(() => {
      const element = sectionRefs.current[category];
      if (element) {
        const top = element.getBoundingClientRect().top + window.scrollY - 168;
        window.scrollTo({ top, behavior: "smooth" });
      }
    }, 100);
  };

  const handleIncrement = (itemName: string) => {
    setCart((prev) => {
      const current = prev[itemName] || 0;
      let next = current + 1;

      if (itemName === "South Indian Meals" && current === 0) {
        next = 3;
      }

      return {
        ...prev,
        [itemName]: next,
      };
    });
    triggerCartAnimation();
  };

  const handleDecrement = (itemName: string) => {
    setCart((prev) => {
      const current = prev[itemName] || 0;
      let next = current - 1;

      if (itemName === "South Indian Meals" && current <= 3) {
        next = 0;
      }

      if (next <= 0) {
        const newCart = { ...prev };
        delete newCart[itemName];
        if (Object.keys(newCart).length === 0) {
          setIsCartOpen(false);
        }
        return newCart;
      }

      return {
        ...prev,
        [itemName]: next,
      };
    });
  };

  const triggerCartAnimation = () => {
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300);
  };

  const getItemQuantity = (itemName: string) => cart[itemName] || 0;

  const getPrice = (name: string) => ALL_MENU_ITEMS.find((item) => item.name === name)?.price || 0;

  const cartEntries = Object.entries(cart);
  const totalItemsCount = cartEntries.reduce((sum, [, qty]) => sum + qty, 0);
  const subTotal = cartEntries.reduce((sum, [name, qty]) => sum + getPrice(name) * qty, 0);
  const deliveryFee = subTotal > 0 && subTotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE_AMOUNT : 0;
  const amountForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subTotal);
  const freeDeliveryProgress = Math.min(100, Math.round((subTotal / FREE_DELIVERY_THRESHOLD) * 100));
  const totalAmount = subTotal + deliveryFee;
  const isOrderValid = customerName.trim() !== "" && date !== "" && meal !== "" && cartEntries.length > 0;
  const showNameError = nameTouched && customerName.trim() === "";

  const getCheckoutButtonText = () => {
    if (!customerName.trim()) return t("enterYourName");
    if (!date) return t("selectDate");
    if (!meal) return t("selectMealType");
    if (cartEntries.length === 0) return t("addItemsToCart");
    return t("orderViaWhatsApp");
  };

  const triggerFieldHighlight = (field: "name" | "date" | "meal" | "menu") => {
    setHighlightField(field);
    window.setTimeout(() => setHighlightField(null), 2400);
  };

  const handleCheckoutClick = () => {
    if (!customerName.trim()) {
      setNameTouched(true);
      nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => nameInputRef.current?.focus(), 250);
      triggerFieldHighlight("name");
      return;
    }
    if (!date) {
      dateInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => dateInputRef.current?.focus(), 250);
      triggerFieldHighlight("date");
      return;
    }
    if (!meal) {
      mealSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      triggerFieldHighlight("meal");
      return;
    }
    if (cartEntries.length === 0) {
      menuSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      triggerFieldHighlight("menu");
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const handleConfirmOrder = () => {
    setIsConfirmModalOpen(false);
    let message = `*New Food Order - Milan Farm Stay*\n`;
    message += `Name: ${customerName.trim()}\n`;
    message += `Date: ${date}\n`;
    message += `Meal: ${meal}\n\n`;
    message += `*Items:*\n`;

    cartEntries.forEach(([itemName, qty]) => {
      const itemTotal = getPrice(itemName) * qty;
      message += `\n${qty}x ${itemName} (₹${itemTotal})`;
    });

    if (deliveryFee > 0) {
      message += `\n\n*Subtotal: ₹${subTotal}*`;
      message += `\n*Delivery Fee: ₹${deliveryFee}*`;
    }

    message += `\n\n*Total Payable: ₹${totalAmount}*`;

    if (specialInstructions.trim()) {
      message += `\n\n*Special Instructions:*\n${specialInstructions.trim()}`;
    }

    openWhatsApp(VENDOR_PHONE_NUMBER, message);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasMatchingItems = ALL_MENU_ITEMS.some(
    (item) =>
      item.name.toLowerCase().includes(normalizedQuery) ||
      (item.description && item.description.toLowerCase().includes(normalizedQuery))
  );

  return (
    <>
      <SubpageHeader
        useHistoryBack
        backHref="/"
        title={t("title")}
        maxWidthClass="max-w-3xl"
        accentHoverClass="hover:text-forest-text"
        focusOutlineClass="focus-visible:outline-forest-text"
        titleColorClass="text-forest-text"
        surfaceClass="bg-cream/95"
        showLanguageSelect
        leadingIcon={
          <div className="w-8 h-8 rounded-full bg-forest-soft flex items-center justify-center border border-forest-border">
            <Leaf className="w-4 h-4 text-forest-text" />
          </div>
        }
      />

      <div className="max-w-3xl mx-auto w-full relative">
        {/* Hero Header */}
        <header className="pt-7 sm:pt-10 pb-6 px-4 md:px-6 text-center relative">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-soft text-forest-text border border-forest-border text-xs font-semibold tracking-wide mb-3.5">
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            <span>100% Vegetarian • Freshly Made</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-forest-text tracking-tight mb-2.5">
            {t("title")}
          </h1>
          <p className="text-text-secondary text-sm md:text-base max-w-lg mx-auto leading-relaxed">
            Homemade meals prepared and delivered by{" "}
            <span className="font-semibold text-forest-text underline decoration-forest-border decoration-2 underline-offset-4">
              Prasad Home Made Food
            </span>
            .
          </p>
        </header>

        {/* Scheduling & Guest Details Card */}
        <section aria-label="Order details" className="px-4 md:px-6 mb-7">
          <div className="bg-warm-white rounded-3xl p-4 sm:p-6 shadow-xs border border-border flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-border/70">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-text-secondary">
                <Info className="w-3.5 h-3.5 text-forest-text shrink-0" aria-hidden="true" />
                <span>{t("mandatoryNote")}</span>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-forest-text bg-forest-soft px-2.5 py-0.5 rounded-full border border-forest-border/60">
                <Clock className="w-3 h-3" aria-hidden="true" />
                4h advance
              </span>
            </div>

            {/* Guest Name Field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="food-customer-name"
                className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1"
              >
                {t("yourNamePlaceholder")} <span className="text-accent" aria-hidden="true">*</span>
              </label>
              <div
                className={`w-full flex items-center bg-soft-beige/70 rounded-2xl px-3 sm:px-3.5 min-h-[42px] sm:min-h-[48px] border transition-all ${
                  highlightField === "name" || showNameError
                    ? "border-danger bg-danger-soft/20 ring-2 ring-danger/20"
                    : "border-border focus-within:bg-warm-white focus-within:border-forest-text focus-within:ring-2 focus-within:ring-forest-text/15"
                }`}
              >
                <User className="w-4 h-4 text-forest-text mr-2.5 sm:mr-3 shrink-0" aria-hidden="true" />
                <input
                  ref={nameInputRef}
                  id="food-customer-name"
                  name="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="done"
                  placeholder={t("yourNamePlaceholder")}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  onBlur={() => setNameTouched(true)}
                  aria-invalid={showNameError ? "true" : undefined}
                  aria-describedby={showNameError ? "food-name-error" : undefined}
                  className="bg-transparent border-none outline-none text-text-main w-full text-sm sm:text-base font-semibold placeholder:text-text-muted/80"
                />
              </div>
              {showNameError && (
                <p id="food-name-error" role="alert" className="text-xs font-semibold text-danger pl-1">
                  {t("enterYourName")}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {/* Date Field */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="food-order-date"
                  className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1"
                >
                  {t("dateLabel")} <span className="text-accent" aria-hidden="true">*</span>
                </label>
                <div
                  className={`w-full flex items-center justify-between bg-soft-beige/70 rounded-2xl px-3 sm:px-3.5 min-h-[42px] sm:min-h-[48px] border transition-all ${
                    highlightField === "date"
                      ? "border-danger ring-2 ring-danger/20"
                      : "border-border focus-within:bg-warm-white focus-within:border-forest-text focus-within:ring-2 focus-within:ring-forest-text/15 hover:border-border-strong"
                  }`}
                >
                  <Calendar className="w-4 h-4 text-forest-text mr-2.5 sm:mr-3 shrink-0 pointer-events-none" aria-hidden="true" />
                  <input
                    ref={dateInputRef}
                    id="food-order-date"
                    name="orderDate"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    min={todayDate || undefined}
                    onClick={(e) => {
                      try {
                        if ("showPicker" in HTMLInputElement.prototype) {
                          e.currentTarget.showPicker();
                        }
                      } catch {
                        // Fallback to native browser date input click
                      }
                    }}
                    className="w-full bg-transparent border-none outline-none text-sm sm:text-base font-semibold cursor-pointer text-text-main"
                  />
                </div>
              </div>

              {/* Meal Type Segmented Toggle */}
              <div ref={mealSectionRef} className="flex flex-col gap-1.5">
                <span
                  id="food-meal-label"
                  className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1"
                >
                  Meal <span className="text-accent" aria-hidden="true">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="food-meal-label"
                  className={`w-full bg-soft-beige/70 rounded-2xl p-1 flex relative border min-h-[42px] sm:min-h-[48px] ${
                    highlightField === "meal"
                      ? "border-danger ring-2 ring-danger/20"
                      : "border-border"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-warm-white rounded-xl shadow-xs border border-border/60 transition-transform duration-300 ease-out"
                    style={{ transform: meal === "Dinner" ? "translateX(100%)" : "translateX(0)" }}
                  />
                  <button
                    type="button"
                    role="radio"
                    aria-checked={meal === "Lunch"}
                    onClick={() => setMeal("Lunch")}
                    className={`flex-1 relative z-10 py-1.5 sm:py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
                      meal === "Lunch" ? "text-forest-text" : "text-text-muted hover:text-text-main"
                    }`}
                  >
                    <Sun className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${meal === "Lunch" ? "text-warning" : ""}`} aria-hidden="true" />
                    {t("lunch")}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={meal === "Dinner"}
                    onClick={() => setMeal("Dinner")}
                    className={`flex-1 relative z-10 py-1.5 sm:py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
                      meal === "Dinner" ? "text-forest-text" : "text-text-muted hover:text-text-main"
                    }`}
                  >
                    <Moon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${meal === "Dinner" ? "text-info" : ""}`} aria-hidden="true" />
                    {t("dinner")}
                  </button>
                </div>
              </div>
            </div>

            {/* Advance Notice Callout */}
            <div className="flex items-start gap-2.5 text-[11px] sm:text-[13px] font-medium text-text-secondary bg-forest-soft/50 border border-forest-border/60 rounded-2xl px-3 sm:px-3.5 py-2 sm:py-2.5">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
              <p className="leading-snug">{t("advanceNotice")}</p>
            </div>
          </div>
        </section>

        {/* Sticky Search & Category Navigation (top-14 aligns flush below h-14 SubpageHeader) */}
        <div className="sticky top-14 z-30 bg-cream/95 backdrop-blur-md border-y border-border/80 shadow-[0_4px_16px_rgba(0,0,0,0.04)] pt-3 pb-2.5 px-4 md:px-6 w-full">
          {/* Search Bar */}
          <search className="mb-2.5 block">
            <label htmlFor="food-menu-search" className="sr-only">
              {t("searchPlaceholder")}
            </label>
            <div className="relative group">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted group-focus-within:text-forest-text transition-colors pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="food-menu-search"
                type="search"
                enterKeyHint="search"
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-warm-white rounded-xl py-2.5 pl-10 pr-10 shadow-2xs border border-border focus:outline-none focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 transition-all text-text-main placeholder:text-text-muted font-medium text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("clearSearch")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-soft-beige transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest-text"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </search>

          <nav aria-label="Menu categories" className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth -mx-4 px-4 md:mx-0 md:px-0 py-0.5">
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category && !searchQuery;
              return (
                <button
                  key={category}
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => scrollToCategory(category)}
                  className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[13px] font-bold transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
                    isSelected
                      ? "bg-forest-solid text-white shadow-sm"
                      : "bg-soft-beige text-text-secondary border border-border/70 hover:text-forest-text hover:bg-forest-soft hover:border-forest-border"
                  }`}
                >
                  {category}
                </button>
              );
            })}
            <div className="w-2 shrink-0" aria-hidden="true" />
          </nav>
        </div>

        {/* Menu Items */}
        <div
          ref={menuSectionRef}
          className={`px-4 md:px-6 pt-6 space-y-9 pb-32 transition-colors ${
            highlightField === "menu" ? "ring-2 ring-danger/30 rounded-3xl" : ""
          }`}
        >
          {Object.entries(MENU_DATA).map(([category, items]) => {
            const filteredItems = items.filter(
              (item) =>
                item.name.toLowerCase().includes(normalizedQuery) ||
                (item.description && item.description.toLowerCase().includes(normalizedQuery))
            );
            if (filteredItems.length === 0) return null;

            return (
              <section
                key={category}
                id={category}
                ref={(el) => {
                  sectionRefs.current[category] = el;
                }}
                className="scroll-mt-44"
              >
                <div className="flex items-baseline justify-between mb-4 px-1">
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-text-main tracking-tight">
                    {category}
                  </h2>
                  <span className="text-xs font-semibold text-text-muted">
                    {filteredItems.length} {filteredItems.length === 1 ? "dish" : "dishes"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  {filteredItems.map((item) => {
                    const qty = getItemQuantity(item.name);
                    const isActive = qty > 0;

                    return (
                      <article
                        key={item.name}
                        id={`food-${slugify(item.name)}`}
                        className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-5 p-4 sm:p-5 rounded-3xl transition-all duration-200 scroll-mt-40 border ${
                          isActive
                            ? "bg-warm-white border-forest-text/50 shadow-md ring-1 ring-forest-text/20"
                            : "bg-warm-white border-border hover:border-border-strong hover:shadow-sm"
                        }`}
                      >
                        {/* Dish Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2.5 mb-1">
                            {/* Vegetarian mark */}
                            <span
                              title="Vegetarian"
                              aria-hidden="true"
                              className="mt-1.5 w-4 h-4 rounded-[4px] border-[1.5px] border-success bg-success-soft flex items-center justify-center shrink-0"
                            >
                              <span className="w-2 h-2 rounded-full bg-success" />
                            </span>
                            <h3 className="font-bold text-text-main text-base sm:text-lg leading-snug">
                              {item.name}
                            </h3>
                          </div>

                          {item.description && (
                            <p className="text-[13px] sm:text-sm text-text-secondary pl-6 line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}

                          {/* Desktop price & tags */}
                          <div className="hidden sm:flex flex-wrap items-center gap-2.5 mt-3 pl-6">
                            <span className="font-extrabold text-forest-text text-lg tabular-nums">
                              ₹{item.price}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-border-strong" aria-hidden="true" />
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary bg-soft-beige px-2.5 py-1 rounded-full">
                              <Users className="w-3.5 h-3.5 text-text-muted" aria-hidden="true" />
                              Serves {item.serves}
                            </span>
                            {item.minOrder && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning bg-warning-soft border border-warning-border px-2.5 py-1 rounded-full">
                                <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Min order: {item.minOrder}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile bottom bar (price/tags left, stepper right) + Desktop right stepper */}
                        <div className="flex items-center justify-between gap-3 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-border/60 pl-6 sm:pl-0 shrink-0">
                          <div className="flex sm:hidden flex-wrap items-center gap-2">
                            <span className="font-extrabold text-forest-text text-lg tabular-nums">
                              ₹{item.price}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary bg-soft-beige px-2 py-0.5 rounded-full">
                              <Users className="w-3 h-3 text-text-muted" aria-hidden="true" />
                              {item.serves}
                            </span>
                            {item.minOrder && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-warning bg-warning-soft border border-warning-border px-2 py-0.5 rounded-full">
                                Min {item.minOrder}
                              </span>
                            )}
                          </div>

                          <QuantityStepper
                            value={qty}
                            onIncrement={() => handleIncrement(item.name)}
                            onDecrement={() => handleDecrement(item.name)}
                            itemLabel={item.name}
                            tone="forest"
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {!hasMatchingItems && (
            <div className="text-center py-14 px-4 bg-warm-white rounded-3xl border border-border">
              <div className="w-12 h-12 rounded-2xl bg-soft-beige flex items-center justify-center mx-auto mb-3 text-text-muted">
                <Search className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="font-bold text-text-main text-base sm:text-lg mb-1">
                No dishes found for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-sm text-text-secondary mb-4">
                Try searching for Paneer, Manchurian, Rice, or Chapathi.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-soft text-forest-text border border-forest-border font-bold text-sm hover:bg-forest-solid hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                {t("clearSearch")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating Checkout Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-40 px-3 sm:px-4 pb-4 sm:pb-5 pt-3 pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <div
            className={`bg-warm-white/95 backdrop-blur-xl border border-border-strong p-3.5 sm:p-4 rounded-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transition-all duration-300 flex flex-col ${
              isCartOpen && cartEntries.length > 0 ? "gap-3.5 max-h-[75vh]" : "gap-0"
            }`}
          >
            {/* Expandable Cart Drawer */}
            <div
              id="food-cart-drawer"
              className={`overflow-hidden transition-all duration-300 ${
                isCartOpen && cartEntries.length > 0 ? "max-h-[520px] opacity-100" : "max-h-0 opacity-0"
              }`}
              aria-hidden={!(isCartOpen && cartEntries.length > 0)}
            >
              <div className="pt-1 pb-3 border-b border-border">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-forest-text" aria-hidden="true" />
                    <h2 className="font-bold text-text-main text-base sm:text-lg">{t("yourOrder")}</h2>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-forest-soft text-forest-text">
                      {totalItemsCount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    aria-label="Collapse order details"
                    className="text-text-secondary hover:text-text-main p-1.5 bg-soft-beige rounded-full hover:bg-muted transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                  >
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Free Delivery Progress Bar */}
                <div className="mb-3.5 px-3 py-2.5 rounded-2xl bg-soft-beige/70 border border-border/80">
                  {deliveryFee > 0 ? (
                    <>
                      <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1.5">
                        <span>Add ₹{amountForFreeDelivery} more for free delivery</span>
                        <span className="tabular-nums text-forest-text">
                          ₹{subTotal} / ₹{FREE_DELIVERY_THRESHOLD}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-forest-solid transition-all duration-300"
                          style={{ width: `${freeDeliveryProgress}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-bold text-success">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Free delivery unlocked (orders ₹{FREE_DELIVERY_THRESHOLD}+)</span>
                    </div>
                  )}
                </div>

                {/* Cart Line Items with inline quick stepper */}
                <div className="space-y-2.5 mb-4 max-h-[24vh] overflow-y-auto pr-1 no-scrollbar">
                  {cartEntries.map(([name, qty]) => (
                    <div key={name} className="flex items-center justify-between gap-3 text-sm py-1 px-1">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-text-main truncate">{name}</p>
                        <p className="text-xs text-text-muted tabular-nums">₹{getPrice(name)} each</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="flex items-center rounded-xl bg-soft-beige border border-border p-0.5">
                          <button
                            type="button"
                            onClick={() => handleDecrement(name)}
                            aria-label={`Decrease quantity for ${name}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-muted hover:text-text-main transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums text-text-main">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleIncrement(name)}
                            aria-label={`Increase quantity for ${name}`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-muted hover:text-text-main transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="text-text-main font-bold whitespace-nowrap tabular-nums w-14 text-right">
                          ₹{getPrice(name) * qty}
                        </span>
                      </div>
                    </div>
                  ))}
                  {deliveryFee > 0 && (
                    <div className="flex justify-between items-center text-xs sm:text-sm pt-2 border-t border-border/80 px-1">
                      <span className="font-medium text-text-secondary">Delivery Fee</span>
                      <span className="text-text-main font-bold tabular-nums">₹{deliveryFee}</span>
                    </div>
                  )}
                </div>

                {/* Special Instructions */}
                <div>
                  <label
                    htmlFor="instructions"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-text-muted mb-1.5 uppercase tracking-wider px-1"
                  >
                    <Sparkles className="w-3 h-3 text-forest-text" aria-hidden="true" />
                    {t("specialInstructions")}
                  </label>
                  <textarea
                    id="instructions"
                    rows={2}
                    placeholder={t("specialInstructionsPlaceholder")}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    className="w-full bg-soft-beige/80 rounded-2xl p-3 text-sm border border-border focus:outline-none focus:bg-warm-white focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 resize-none text-text-main placeholder:text-text-muted transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Bar (Always visible) */}
            <div className="flex items-center justify-between gap-2.5 sm:gap-3">
              {cartEntries.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setIsCartOpen(!isCartOpen)}
                  aria-expanded={isCartOpen}
                  aria-controls="food-cart-drawer"
                  className="pl-1.5 pr-2 py-1 rounded-2xl text-left hover:bg-soft-beige/70 transition-colors cursor-pointer min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                >
                  <div className="flex items-center gap-1.5 mb-0.5 whitespace-nowrap">
                    <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
                      {t("total")} ({totalItemsCount})
                    </span>
                    <span className="bg-soft-beige rounded-full p-0.5 text-text-secondary shrink-0">
                      {isCartOpen ? (
                        <ChevronDown className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="w-3 h-3" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 whitespace-nowrap">
                    <span className="text-xl sm:text-2xl font-black text-forest-text tabular-nums">
                      ₹{totalAmount}
                    </span>
                    {deliveryFee === 0 && (
                      <span className="text-[11px] font-bold text-success hidden sm:inline">Free delivery</span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="pl-2 min-w-0">
                  <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-0.5 whitespace-nowrap">
                    {t("total")}
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-forest-text tabular-nums">₹0</p>
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckoutClick}
                className={`flex items-center justify-center gap-2 py-3 px-4 sm:px-5 rounded-2xl font-bold text-[13px] sm:text-sm whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp ${
                  isOrderValid
                    ? `bg-whatsapp hover:bg-whatsapp-hover text-white shadow-lg shadow-whatsapp/25 hover:-translate-y-0.5 ${
                        isAnimating ? "scale-105" : "scale-100"
                      }`
                    : "bg-soft-beige hover:bg-muted text-text-secondary border border-border-strong shadow-xs"
                }`}
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{getCheckoutButtonText()}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        ariaLabelledBy="food-confirm-title"
        maxWidthClass="max-w-md"
        className="p-5 md:p-6"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id="food-confirm-title" className="text-xl font-black text-forest-text">
            Confirm Your Order
          </h2>
          <button
            type="button"
            onClick={() => setIsConfirmModalOpen(false)}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-full bg-soft-beige text-text-secondary hover:text-text-main hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div className="bg-soft-beige/65 rounded-2xl p-4 text-sm border border-border">
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 mb-4 text-[13px]">
              <div className="text-text-muted font-medium">Name</div>
              <div className="font-bold text-text-main text-right truncate">{customerName.trim()}</div>
              <div className="text-text-muted font-medium">{t("dateLabel")}</div>
              <div className="font-bold text-text-main text-right">{formatDisplayDate(date)}</div>
              <div className="text-text-muted font-medium">Meal</div>
              <div className="font-bold text-text-main flex items-center justify-end gap-1.5">
                {meal === "Lunch" ? (
                  <Sun className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
                ) : meal === "Dinner" ? (
                  <Moon className="w-3.5 h-3.5 text-info" aria-hidden="true" />
                ) : null}
                {meal}
              </div>
            </div>

            <div className="border-t border-border pt-3 mt-3">
              <div className="font-bold mb-2 text-xs uppercase tracking-wider text-text-muted">
                Order Details
              </div>
              <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1 no-scrollbar">
                {cartEntries.map(([name, qty]) => (
                  <div key={name} className="flex justify-between items-start text-[13px]">
                    <span className="font-medium text-text-main pr-4">
                      <span className="text-forest-text font-bold mr-2 tabular-nums">{qty}x</span>
                      {name}
                    </span>
                    <span className="text-text-secondary font-bold whitespace-nowrap tabular-nums">
                      ₹{getPrice(name) * qty}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-3 mt-3 space-y-2">
              <div className="flex justify-between items-center text-[13px] font-medium text-text-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{subTotal}</span>
              </div>
              {deliveryFee > 0 ? (
                <div className="flex justify-between items-center text-[13px] font-medium text-text-secondary">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums">₹{deliveryFee}</span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-[13px] font-semibold text-success">
                  <span>Delivery Fee</span>
                  <span>Free</span>
                </div>
              )}
              <div className="flex justify-between items-center text-lg font-black text-forest-text pt-2 border-t border-border/70">
                <span>{t("total")}</span>
                <span className="tabular-nums">₹{totalAmount}</span>
              </div>

              {deliveryFee > 0 && (
                <div className="text-[11px] text-text-secondary mt-2 bg-forest-soft p-2.5 rounded-xl flex items-start gap-2 border border-forest-border">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
                  <span>A delivery fee of ₹{DELIVERY_FEE_AMOUNT} applies for orders below ₹{FREE_DELIVERY_THRESHOLD}.</span>
                </div>
              )}
            </div>

            {specialInstructions.trim() && (
              <div className="border-t border-border pt-3 mt-3">
                <div className="font-bold text-xs uppercase mb-1 tracking-wider text-text-muted">
                  {t("specialInstructions")}
                </div>
                <div className="text-[13px] text-text-main italic">{specialInstructions.trim()}</div>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setIsConfirmModalOpen(false)}
            className="flex-1 py-3.5 rounded-xl font-bold text-text-secondary bg-soft-beige hover:bg-muted border border-border transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmOrder}
            className="flex-[2] flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-white bg-whatsapp hover:bg-whatsapp-hover shadow-lg shadow-whatsapp/30 transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            Confirm &amp; Send
          </button>
        </div>
      </Modal>
    </>
  );
}
