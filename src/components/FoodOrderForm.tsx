"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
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
  Pencil,
  Trash2,
  Star,
  UtensilsCrossed,
  ChefHat,
  Soup,
} from "lucide-react";
import { m, AnimatePresence, LayoutGroup, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { MENU_DATA, CATEGORIES, VENDOR_PHONE_NUMBER, type MenuItem } from "@/data/foodMenu";
import { CONTACTS, STORAGE_KEYS } from "@/config/site";
import {
  getLocalDateString,
  openWhatsApp,
  safeLocalStorageGet,
  safeLocalStorageSet,
  slugify,
} from "@/utils/browser";
import { useScrolled } from "@/hooks/useScrolled";
import SubpageHeader from "./ui/SubpageHeader";
import QuantityStepper from "./ui/QuantityStepper";
import Modal from "./ui/Modal";

const ALL_MENU_ITEMS = Object.values(MENU_DATA).flat();
const MENU_ITEM_MAP: Record<string, MenuItem> = Object.fromEntries(
  ALL_MENU_ITEMS.map((item) => [item.name, item])
);
const FREE_DELIVERY_THRESHOLD = 600;
const DELIVERY_FEE_AMOUNT = 100;
const REVIEW_KEYS = ["review1", "review2", "review3"] as const;

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => {
  const colors = ["#157347", "#E05A47", "#D97706", "#2563EB", "#68B98D", "#F59E0B"];
  const leftPct = 6 + ((idx * 3.85) % 88);
  const driftX = ((idx % 2 === 0 ? 1 : -1) * (24 + ((idx * 17) % 64)));
  const riseY = -(190 + ((idx * 29) % 180));
  const rotate = (idx % 2 === 0 ? 1 : -1) * (160 + ((idx * 37) % 220));
  const delay = (idx % 6) * 0.035;
  return {
    id: idx,
    color: colors[idx % colors.length],
    leftPct,
    driftX,
    riseY,
    rotate,
    delay,
    isCircle: idx % 3 === 0,
  };
});

function formatDisplayDate(isoDate: string, locale: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale || "en-IN", {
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
  const hasHydratedRef = useRef(false);

  const [meal, setMeal] = useState<"Lunch" | "Dinner" | "">("Dinner");
  const [cart, setCart] = useState<{ [itemName: string]: number }>({});
  const [activeCategory, setActiveCategory] = useState<string>(CATEGORIES[0]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [highlightField, setHighlightField] = useState<"name" | "date" | "meal" | "menu" | null>(null);
  const [nameTouched, setNameTouched] = useState(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(true);
  const [confettiBurstId, setConfettiBurstId] = useState<number | null>(null);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [isReviewPaused, setIsReviewPaused] = useState(false);
  const prevSubTotalRef = useRef<number | null>(null);
  const confettiStartTimerRef = useRef<number | null>(null);
  const confettiEndTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isScrolled = useScrolled(88);
  const t = useTranslations("FoodOrderForm");
  const locale = useLocale();

  // Initialize with empty state to prevent hydration mismatch
  const [customerName, setCustomerName] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Load from local storage on mount and set default date to local today to avoid UTC shift
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const localToday = getLocalDateString();
      setTodayDate(localToday);
      setDate(localToday);

      const savedName = safeLocalStorageGet(STORAGE_KEYS.customerName);
      const savedMeal = safeLocalStorageGet(STORAGE_KEYS.meal);
      const savedInstructions = safeLocalStorageGet(STORAGE_KEYS.instructions);
      const savedCartRaw = safeLocalStorageGet(STORAGE_KEYS.foodCart);

      if (savedName) setCustomerName(savedName);
      const resolvedMeal = savedMeal === "Lunch" || savedMeal === "Dinner" ? savedMeal : "Dinner";
      if (savedMeal === "Lunch" || savedMeal === "Dinner") setMeal(savedMeal);
      if (savedInstructions) setSpecialInstructions(savedInstructions);

      if (savedCartRaw) {
        try {
          const parsed = JSON.parse(savedCartRaw) as unknown;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            const validatedCart: { [itemName: string]: number } = {};
            for (const [itemName, qty] of Object.entries(parsed)) {
              const menuItem = MENU_ITEM_MAP[itemName];
              if (menuItem && typeof qty === "number" && Number.isInteger(qty) && qty > 0) {
                const minOrder = menuItem.minOrder ?? 1;
                validatedCart[itemName] = Math.max(qty, minOrder);
              }
            }
            setCart(validatedCart);
          }
        } catch {
          // Ignore malformed saved cart JSON
        }
      }

      if ((savedName ?? "").trim().length > 0 && localToday && resolvedMeal) {
        setIsDetailsExpanded(false);
      }

      hasHydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Save to local storage when values change
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    safeLocalStorageSet(STORAGE_KEYS.customerName, customerName);
  }, [customerName]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    safeLocalStorageSet(STORAGE_KEYS.meal, meal);
  }, [meal]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    safeLocalStorageSet(STORAGE_KEYS.instructions, specialInstructions);
  }, [specialInstructions]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    safeLocalStorageSet(STORAGE_KEYS.foodCart, JSON.stringify(cart));
  }, [cart]);

  // Refs for scrollspy
  const sectionRefs = useRef<{ [key: string]: HTMLElement | null }>({});

  useEffect(() => {
    const handleScroll = () => {
      // Don't scrollspy if searching, as layout jumps
      if (searchQuery) return;

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActiveCategory(CATEGORIES[CATEGORIES.length - 1]);
        return;
      }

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
    const minOrder = MENU_ITEM_MAP[itemName]?.minOrder ?? 1;
    setCart((prev) => {
      const current = prev[itemName] || 0;
      const next = current === 0 ? minOrder : current + 1;

      return {
        ...prev,
        [itemName]: next,
      };
    });
    triggerCartAnimation();
  };

  const handleDecrement = (itemName: string) => {
    const minOrder = MENU_ITEM_MAP[itemName]?.minOrder ?? 1;
    setCart((prev) => {
      const current = prev[itemName] || 0;
      const next = current <= minOrder ? 0 : current - 1;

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

  const handleClearCart = () => {
    setIsClearModalOpen(true);
  };

  const handleConfirmClearCart = () => {
    setCart({});
    setIsCartOpen(false);
    setIsClearModalOpen(false);
  };

  const triggerCartAnimation = () => {
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300);
  };

  const getItemQuantity = (itemName: string) => cart[itemName] || 0;

  const getPrice = (name: string) => MENU_ITEM_MAP[name]?.price || 0;

  const cartEntries = Object.entries(cart);
  const totalItemsCount = cartEntries.reduce((sum, [, qty]) => sum + qty, 0);
  const subTotal = cartEntries.reduce((sum, [name, qty]) => sum + getPrice(name) * qty, 0);
  const deliveryFee = subTotal > 0 && subTotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE_AMOUNT : 0;
  const amountForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subTotal);
  const freeDeliveryProgress = Math.min(100, Math.round((subTotal / FREE_DELIVERY_THRESHOLD) * 100));
  const totalAmount = subTotal + deliveryFee;

  useEffect(() => {
    return () => {
      if (confettiStartTimerRef.current !== null) {
        window.clearTimeout(confettiStartTimerRef.current);
      }
      if (confettiEndTimerRef.current !== null) {
        window.clearTimeout(confettiEndTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) {
      prevSubTotalRef.current = subTotal;
      return;
    }
    const prev = prevSubTotalRef.current ?? 0;
    prevSubTotalRef.current = subTotal;

    if (prev < FREE_DELIVERY_THRESHOLD && subTotal >= FREE_DELIVERY_THRESHOLD) {
      if (confettiStartTimerRef.current !== null) {
        window.clearTimeout(confettiStartTimerRef.current);
      }
      if (confettiEndTimerRef.current !== null) {
        window.clearTimeout(confettiEndTimerRef.current);
      }
      confettiStartTimerRef.current = window.setTimeout(() => {
        setConfettiBurstId(Date.now());
        confettiStartTimerRef.current = null;
      }, 0);
      confettiEndTimerRef.current = window.setTimeout(() => {
        setConfettiBurstId(null);
        confettiEndTimerRef.current = null;
      }, 1700);
    }
  }, [subTotal]);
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
      setIsDetailsExpanded(true);
      setNameTouched(true);
      window.setTimeout(() => {
        nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => nameInputRef.current?.focus(), 250);
      }, 50);
      triggerFieldHighlight("name");
      return;
    }
    if (!date) {
      setIsDetailsExpanded(true);
      window.setTimeout(() => {
        dateInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => dateInputRef.current?.focus(), 250);
      }, 50);
      triggerFieldHighlight("date");
      return;
    }
    if (!meal) {
      setIsDetailsExpanded(true);
      window.setTimeout(() => {
        mealSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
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
    let message = `Hi Prasad, new food order from *Milan Farm Stay*:\n\n`;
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

    message += `\n\n*Total: ₹${totalAmount}*`;

    if (specialInstructions.trim()) {
      message += `\n\n*Note:*\n${specialInstructions.trim()}`;
    }

    openWhatsApp(VENDOR_PHONE_NUMBER, message);
  };

  useEffect(() => {
    if (isReviewPaused || shouldReduceMotion) return;
    const timer = window.setInterval(() => {
      setReviewIndex((prev) => (prev + 1) % REVIEW_KEYS.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isReviewPaused, shouldReduceMotion]);

  const activeReviewKey = REVIEW_KEYS[reviewIndex];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCategories = useMemo(
    () =>
      Object.entries(MENU_DATA)
        .map(([category, items]) => ({
          category,
          items: items.filter(
            (item) =>
              item.name.toLowerCase().includes(normalizedQuery) ||
              (item.description && item.description.toLowerCase().includes(normalizedQuery))
          ),
        }))
        .filter((entry) => entry.items.length > 0),
    [normalizedQuery]
  );
  const hasMatchingItems = filteredCategories.length > 0;

  return (
    <>
      <LayoutGroup id="chef-avatar-flip">
        <SubpageHeader
          useHistoryBack
          backHref="/"
          title={t("title")}
          subtitle={t("vegetarian")}
          maxWidthClass="max-w-3xl"
          accentHoverClass="hover:text-forest-text"
          focusOutlineClass="focus-visible:outline-forest-text"
          titleColorClass="text-forest-text"
          surfaceClass="bg-cream/95"
          showLanguageSelect
          showLeadingIconOnMobile={isScrolled}
          leadingIcon={
            isScrolled ? (
              <m.div
                layoutId={shouldReduceMotion ? undefined : "chef-prasad-avatar"}
                layoutDependency={isScrolled}
                transition={{ type: "spring", stiffness: 260, damping: 24, mass: 0.7 }}
                className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-forest-border ring-offset-1 ring-offset-cream relative shrink-0 isolate transform-gpu"
              >
                <Image
                  src="/images/prasad_chef.jpg"
                  alt={CONTACTS.prasadFood.name}
                  fill
                  sizes="(max-width: 640px) 96px, 112px"
                  quality={80}
                  loading="eager"
                  className="object-cover object-[52%_32%] scale-[1.45]"
                />
              </m.div>
            ) : (
              <div className="w-8 h-8 rounded-full bg-forest-soft flex items-center justify-center border border-forest-border">
                <Leaf className="w-4 h-4 text-forest-text" />
              </div>
            )
          }
        />

      <div className="max-w-3xl mx-auto w-full relative flex-1">
        {/* Independent Food Vendor Hero Card */}
        <div className="px-4 md:px-6 pt-3 sm:pt-5">
          <div className="relative bg-warm-white rounded-3xl border border-border px-3.5 pb-3.5 pt-14 sm:px-5 sm:pb-5 sm:pt-16 shadow-xs mb-3.5 mt-12 sm:mt-14">
            {/* Subtle floating food watermarks on left & right (paused when scrolled) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
            >
              <m.div
                animate={shouldReduceMotion || isScrolled ? undefined : { y: [0, -4, 0] }}
                transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-3 left-3 sm:top-4 sm:left-6 text-forest-text/[0.07] dark:text-forest-text/[0.11] -rotate-12"
              >
                <UtensilsCrossed className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={1.5} />
              </m.div>
              <m.div
                animate={shouldReduceMotion || isScrolled ? undefined : { y: [0, 4, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                className="hidden sm:block absolute top-20 left-5 text-forest-text/[0.06] dark:text-forest-text/[0.09] rotate-12"
              >
                <Leaf className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={1.5} />
              </m.div>
              <m.div
                animate={shouldReduceMotion || isScrolled ? undefined : { y: [0, -4, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
                className="absolute top-3 right-3 sm:top-4 sm:right-6 text-forest-text/[0.07] dark:text-forest-text/[0.11] rotate-12"
              >
                <Soup className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={1.5} />
              </m.div>
              <m.div
                animate={shouldReduceMotion || isScrolled ? undefined : { y: [0, 4, 0] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
                className="hidden sm:block absolute top-20 right-5 text-forest-text/[0.06] dark:text-forest-text/[0.09] -rotate-12"
              >
                <ChefHat className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={1.5} />
              </m.div>
            </div>

            {/* Overlapping Chef Portrait with FLIP transition to sticky header */}
            <div className="absolute -top-12 sm:-top-14 left-1/2 -translate-x-1/2 w-24 h-24 sm:w-28 sm:h-28 shrink-0 z-10">
              {(!isScrolled || shouldReduceMotion) && (
                <m.div
                  layoutId={shouldReduceMotion ? undefined : "chef-prasad-avatar"}
                  layoutDependency={isScrolled}
                  transition={{ type: "spring", stiffness: 260, damping: 24, mass: 0.7 }}
                  className="w-full h-full rounded-full overflow-hidden ring-4 ring-warm-white border-2 border-forest-border shadow-md relative isolate transform-gpu"
                >
                  <Image
                    src="/images/prasad_chef.jpg"
                    alt={CONTACTS.prasadFood.name}
                    fill
                    sizes="(max-width: 640px) 96px, 112px"
                    quality={80}
                    priority
                    fetchPriority="high"
                    className="object-cover object-[52%_32%] scale-[1.45]"
                  />
                </m.div>
              )}
            </div>

            <div className="relative z-10 flex flex-col items-center text-center gap-2">
              <div className="min-w-0">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-dark leading-tight">
                  {t("chefTitle")}
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  {t("independentKitchen")}
                </p>
              </div>
              <div className="flex items-center justify-center gap-1.5 shrink-0">
                <span className="bg-forest-soft text-forest-text border border-forest-border text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                  {t("vegBadge")}
                </span>
                <span
                  aria-label="5 out of 5 stars"
                  className="inline-flex items-center gap-1 bg-warning-soft text-warning border border-warning-border text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums"
                >
                  <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-2.5 h-2.5 fill-warning text-warning shrink-0" />
                    ))}
                  </span>
                  <span>5.0</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              aria-label="Guest review, tap to read next"
              onClick={() => setReviewIndex((prev) => (prev + 1) % REVIEW_KEYS.length)}
              onMouseEnter={() => setIsReviewPaused(true)}
              onMouseLeave={() => setIsReviewPaused(false)}
              onFocus={() => setIsReviewPaused(true)}
              onBlur={() => setIsReviewPaused(false)}
              className="mt-3.5 w-full text-left bg-soft-beige/90 hover:bg-soft-beige px-3.5 py-2.5 rounded-2xl border border-border hover:border-border-strong flex items-center justify-between gap-2.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-forest-text focus-visible:outline-offset-2"
            >
              <span className="flex items-center gap-2 min-w-0 flex-1">
                <Star
                  className="w-3.5 h-3.5 fill-warning text-warning shrink-0"
                  aria-hidden="true"
                />
                <span className="grid min-w-0 flex-1 items-center">
                  {REVIEW_KEYS.map((key) => (
                    <span
                      key={key}
                      aria-hidden="true"
                      className="col-start-1 row-start-1 invisible pointer-events-none select-none block min-w-0 text-xs text-text-secondary leading-snug"
                    >
                      {t(key)}
                    </span>
                  ))}
                  <AnimatePresence mode="wait" initial={false}>
                    <m.span
                      key={activeReviewKey}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: "easeOut" }}
                      className="col-start-1 row-start-1 block min-w-0 text-xs text-text-secondary leading-snug"
                    >
                      {t(activeReviewKey)}
                    </m.span>
                  </AnimatePresence>
                </span>
              </span>
              <span className="inline-flex items-center gap-1 shrink-0 pl-1" aria-hidden="true">
                {REVIEW_KEYS.map((key, idx) => (
                  <span
                    key={key}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === reviewIndex ? "w-3 bg-forest-solid" : "w-1.5 bg-border-strong"
                    }`}
                  />
                ))}
              </span>
            </button>
          </div>
        </div>

        {/* Scheduling & Guest Details Card */}
        <section aria-label={t("orderDetailsLabel")} className="px-4 md:px-6 mb-5 sm:mb-6">
          {!isDetailsExpanded && customerName.trim().length > 0 && date && meal ? (
            <div className="bg-warm-white rounded-2xl px-4 py-3 shadow-xs border border-border flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-forest-soft border border-forest-border/60 flex items-center justify-center shrink-0">
                  {meal === "Lunch" ? (
                    <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-info" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs sm:text-sm font-semibold text-text-main truncate">
                  {meal === "Lunch" ? t("lunch") : t("dinner")} · {formatDisplayDate(date, locale)} ·{" "}
                  {customerName.trim()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailsExpanded(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-soft-beige hover:bg-muted text-forest-text font-bold text-xs border border-control-border transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                {t("editDetails")}
              </button>
            </div>
          ) : (
            <div className="bg-warm-white rounded-3xl p-4 sm:p-6 shadow-xs border border-border flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-border/70">
                <div className="flex items-center gap-2 form-hint font-semibold text-text-secondary">
                  <Info className="w-3.5 h-3.5 text-forest-text shrink-0" aria-hidden="true" />
                  <span>{t("mandatoryNote")}</span>
                </div>
                {customerName.trim().length > 0 && date && meal && (
                  <button
                    type="button"
                    onClick={() => setIsDetailsExpanded(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-forest-soft text-forest-text font-bold text-xs border border-forest-border/60 hover:bg-forest-solid hover:text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                  >
                    {t("doneEditing")}
                  </button>
                )}
              </div>

              {/* Guest Name Field */}
              <div className="flex flex-col gap-1.5 scroll-mt-44">
                <label
                  htmlFor="food-customer-name"
                  className="form-label flex items-center gap-1"
                >
                  {t("yourNamePlaceholder")} <span className="text-accent" aria-hidden="true">*</span>
                </label>
                <div
                  className={`w-full flex items-center bg-soft-beige/70 form-control border transition-all ${
                    highlightField === "name" || showNameError
                      ? "border-danger bg-danger-soft/20 ring-2 ring-danger/20"
                      : "border-control-border focus-within:bg-warm-white focus-within:border-forest-text focus-within:ring-2 focus-within:ring-forest-text/15"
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
                    className="form-input w-full"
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
                <div className="flex flex-col gap-1.5 scroll-mt-44">
                  <label
                    htmlFor="food-order-date"
                    className="form-label flex items-center gap-1"
                  >
                    {t("dateLabel")} <span className="text-accent" aria-hidden="true">*</span>
                  </label>
                  <div
                    className={`w-full flex items-center justify-between bg-soft-beige/70 form-control border transition-all ${
                      highlightField === "date"
                        ? "border-danger ring-2 ring-danger/20"
                        : "border-control-border focus-within:bg-warm-white focus-within:border-forest-text focus-within:ring-2 focus-within:ring-forest-text/15 hover:border-border-strong"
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
                      className="form-input w-full cursor-pointer"
                    />
                  </div>
                </div>

                {/* Meal Type Segmented Toggle */}
                <div ref={mealSectionRef} className="flex flex-col gap-1.5">
                  <span
                    id="food-meal-label"
                    className="form-label flex items-center gap-1"
                  >
                    {t("mealLabel")} <span className="text-accent" aria-hidden="true">*</span>
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="food-meal-label"
                    className={`w-full bg-soft-beige/70 rounded-2xl p-1 flex relative border min-h-[42px] sm:min-h-[48px] ${
                      highlightField === "meal"
                        ? "border-danger ring-2 ring-danger/20"
                        : "border-control-border"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-control rounded-xl shadow-xs border border-control-border transition-transform duration-300 ease-out"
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

              {/* Compact Advance Notice */}
              <div className="flex items-center gap-2 text-xs font-medium text-text-secondary bg-forest-soft/50 border border-forest-border/60 rounded-xl px-3 py-2">
                <Clock className="w-3.5 h-3.5 shrink-0 text-forest-text" aria-hidden="true" />
                <p className="leading-snug">{t("advanceNotice")}</p>
              </div>
            </div>
          )}
        </section>

        {/* Sticky Search & Category Navigation (top-14 aligns flush below h-14 SubpageHeader) */}
        <div className="sticky top-14 z-30 bg-cream/95 backdrop-blur-md border-y border-border/80 shadow-[0_4px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35)] pt-2.5 pb-2 px-4 md:px-6 w-full">
          {/* Search Bar */}
          <search className="mb-2 sm:mb-2.5 block">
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
                className="w-full bg-warm-white rounded-xl py-2.5 pl-10 pr-10 shadow-2xs border border-control-border focus:outline-none focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 transition-all text-text-main placeholder:text-text-muted font-medium text-base sm:text-sm appearance-none [&::-webkit-search-cancel-button]:hidden"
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

          <nav aria-label="Menu categories" className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-proximity scroll-px-4 md:scroll-px-0 -mx-4 px-4 md:mx-0 md:px-0 py-0.5">
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category && !searchQuery;
              return (
                <button
                  key={category}
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => scrollToCategory(category)}
                  className={`snap-start shrink-0 whitespace-nowrap min-h-[36px] sm:min-h-[40px] px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-bold transition-all duration-200 active:scale-[0.98] touch-manipulation select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${
                    isSelected
                      ? "bg-forest-solid text-white border border-forest-border shadow-sm dark:ring-1 dark:ring-forest-text/60 dark:border-forest-text/50"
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
          className={`px-4 md:px-6 pt-4 sm:pt-6 space-y-6 sm:space-y-8 pb-6 sm:pb-8 transition-colors ${
            highlightField === "menu" ? "ring-2 ring-danger/30 rounded-3xl" : ""
          }`}
        >
          {filteredCategories.map(({ category, items: filteredItems }) => {

            return (
              <section
                key={category}
                id={category}
                ref={(el) => {
                  sectionRefs.current[category] = el;
                }}
                className="scroll-mt-44"
              >
                <div className="flex items-center justify-between mb-3 sm:mb-4 px-0.5 sm:px-1">
                  <h2 className="text-lg sm:text-2xl font-serif font-bold text-text-main tracking-tight">
                    {category}
                  </h2>
                  <span className="text-[11px] sm:text-xs font-bold text-text-secondary bg-soft-beige border border-border/70 px-2.5 py-0.5 rounded-full tabular-nums">
                    {t("dishCount", { count: filteredItems.length })}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
                  {filteredItems.map((item) => {
                    const qty = getItemQuantity(item.name);
                    const isActive = qty > 0;

                    return (
                      <article
                        key={item.name}
                        id={`food-${slugify(item.name)}`}
                        className={`group flex flex-col justify-between gap-2.5 sm:gap-3.5 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl transition-all duration-200 scroll-mt-40 border ${
                          isActive
                            ? "bg-warm-white border-forest-text/50 shadow-md ring-1 ring-forest-text/20"
                            : "bg-warm-white border-border hover:border-border-strong hover:shadow-sm"
                        }`}
                      >
                        {/* Dish Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 sm:gap-2.5 mb-1">
                            {/* Vegetarian mark */}
                            <span
                              title={t("vegetarian")}
                              className="mt-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[3px] sm:rounded-[4px] border-[1.5px] border-success bg-success-soft flex items-center justify-center shrink-0"
                            >
                              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-success" aria-hidden="true" />
                              <span className="sr-only">{t("vegetarian")}</span>
                            </span>
                            <h3 className="font-bold text-text-main text-[15px] sm:text-lg leading-snug">
                              {item.name}
                            </h3>
                          </div>

                          {item.description && (
                            <p className="text-xs sm:text-sm text-text-secondary pl-5 sm:pl-6 line-clamp-2 leading-snug sm:leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        {/* Unified metadata row + stepper */}
                        <div className="flex items-center justify-between gap-2.5 pt-2 sm:pt-2.5 border-t border-border/60 pl-5 sm:pl-6">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                            <span className="font-extrabold text-forest-text text-base sm:text-lg tabular-nums">
                              ₹{item.price}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary bg-soft-beige px-2 py-0.5 rounded-full">
                              <Users className="w-3 h-3 text-text-muted" aria-hidden="true" />
                              {t("serves", { count: item.serves })}
                            </span>
                            {item.minOrder && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-warning bg-warning-soft border border-warning-border px-2 py-0.5 rounded-full">
                                {t("minOrder", { count: item.minOrder })}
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
                {t("noDishesFound", { query: searchQuery })}
              </p>
              <p className="text-sm text-text-secondary mb-4">
                {t("searchHint")}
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

      {/* Dimmed Backdrop when Bottom-Sheet Cart Drawer is Open */}
      {isCartOpen && cartEntries.length > 0 && (
        <div
          onClick={() => setIsCartOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 z-45 bg-black/40 backdrop-blur-[2px] overscroll-contain touch-none transition-opacity"
        />
      )}

      {/* Sticky Checkout Footer / Bottom Sheet (uses sticky bottom-0 so iOS Safari never clips it below dynamic toolbars) */}
      </LayoutGroup>
      <div
        className={`sticky bottom-0 left-0 right-0 z-50 mt-auto pointer-events-none ${
          isCartOpen && cartEntries.length > 0
            ? "px-0 sm:px-4 pt-3 pb-0 sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            : "px-3 sm:px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        }`}
      >
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <div
            className={`bg-warm-white/95 backdrop-blur-sm border border-border-strong shadow-[0_-8px_28px_rgba(0,0,0,0.10)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.45)] transition-all duration-300 flex flex-col ${
              cartEntries.length === 0
                ? "rounded-3xl px-3 py-2 sm:px-4 sm:py-2.5 gap-0"
                : isCartOpen
                ? "rounded-t-3xl rounded-b-none sm:rounded-3xl p-3.5 sm:p-4 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-4 gap-2.5 sm:gap-3 max-h-[80dvh]"
                : "rounded-3xl p-3.5 sm:p-4 gap-2.5"
            }`}
          >
            {/* Native drag-handle pill at the very top of the mobile bottom sheet */}
            {isCartOpen && cartEntries.length > 0 && (
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Collapse order details"
                className="w-full flex justify-center -mt-1 pb-0.5 sm:hidden cursor-pointer touch-manipulation"
              >
                <span className="w-10 h-1 rounded-full bg-border-strong" aria-hidden="true" />
              </button>
            )}

            {/* Slim free-delivery nudge strip (with progress bar only while below ₹600) */}
            {cartEntries.length > 0 && (
              <div
                className={`flex flex-col gap-1.5 text-xs font-semibold px-3 py-2 rounded-2xl border ${
                  deliveryFee > 0
                    ? "bg-soft-beige/80 border-border text-text-secondary"
                    : "bg-success-soft/60 border-success/30 text-success"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {deliveryFee === 0 && (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      {deliveryFee > 0
                        ? t("freeDeliveryNudge", { amount: amountForFreeDelivery })
                        : t("freeDeliveryUnlocked")}
                    </span>
                  </div>
                  {deliveryFee > 0 && (
                    <span className="tabular-nums text-[11px] font-bold text-forest-text shrink-0">
                      ₹{subTotal} / ₹{FREE_DELIVERY_THRESHOLD}
                    </span>
                  )}
                </div>
                {deliveryFee > 0 && (
                  <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-forest-solid dark:bg-success transition-all duration-300"
                      style={{ width: `${freeDeliveryProgress}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Expandable Cart Drawer */}
            <div
              id="food-cart-drawer"
              className={`transition-all duration-300 ${
                isCartOpen && cartEntries.length > 0
                  ? "max-h-[540px] opacity-100 overflow-y-auto overscroll-contain"
                  : "max-h-0 opacity-0 overflow-hidden"
              }`}
              aria-hidden={!(isCartOpen && cartEntries.length > 0)}
            >
              <div className="pt-0.5 pb-3 border-b border-border">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-forest-text" aria-hidden="true" />
                    <h2 className="font-bold text-text-main text-base sm:text-lg">{t("yourOrder")}</h2>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-forest-soft text-forest-text tabular-nums">
                      {totalItemsCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearCart}
                      className="inline-flex items-center gap-1 text-xs font-bold text-danger hover:bg-danger-soft/50 active:scale-[0.98] px-2.5 py-1.5 rounded-xl transition-all cursor-pointer touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t("clearCart")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCartOpen(false)}
                      aria-label="Collapse order details"
                      className="text-text-secondary hover:text-text-main p-1.5 bg-soft-beige rounded-full hover:bg-muted active:scale-[0.96] transition-all cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                    >
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Cart Line Items with inline quick stepper */}
                <div className="space-y-2.5 mb-4 max-h-[24dvh] overflow-y-auto overscroll-contain pr-1 no-scrollbar">
                  {cartEntries.map(([name, qty]) => (
                    <div key={name} className="flex items-center justify-between gap-3 text-sm py-1 px-1">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-text-main truncate">{name}</p>
                        <p className="text-xs text-text-muted tabular-nums">
                          {t("eachPrice", { price: getPrice(name) })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="flex items-center rounded-xl bg-soft-beige border border-border p-0.5">
                          <button
                            type="button"
                            onClick={() => handleDecrement(name)}
                            aria-label={`Decrease quantity for ${name}`}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:bg-muted hover:text-text-main transition-colors cursor-pointer"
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
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:bg-muted hover:text-text-main transition-colors cursor-pointer"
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
                      <span className="font-medium text-text-secondary">{t("deliveryFee")}</span>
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
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      window.setTimeout(() => {
                        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
                      }, 250);
                    }}
                    className="w-full bg-soft-beige/80 rounded-2xl p-3 text-base sm:text-sm border border-control-border focus:outline-none focus:bg-warm-white focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 resize-none text-text-main placeholder:text-text-muted transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Bar (Always visible) */}
            <div className="flex items-center justify-between gap-2.5 sm:gap-3">
              {cartEntries.length > 0 ? (
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(!isCartOpen)}
                    aria-expanded={isCartOpen}
                    aria-controls="food-cart-drawer"
                    className="pl-1.5 pr-2 py-1 rounded-2xl text-left hover:bg-soft-beige/70 active:scale-[0.98] transition-all cursor-pointer touch-manipulation select-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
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
                        <span className="text-[11px] font-bold text-success hidden sm:inline">
                          {t("freeDeliveryLabel")}
                        </span>
                      )}
                    </div>
                  </button>

                  {!isCartOpen && (
                    <button
                      type="button"
                      onClick={handleClearCart}
                      aria-label={t("clearCart")}
                      title={t("clearCart")}
                      className="w-9 h-9 rounded-xl bg-danger-soft/50 hover:bg-danger-soft text-danger border border-danger/25 active:scale-[0.96] flex items-center justify-center transition-all cursor-pointer touch-manipulation shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="pl-2 flex items-baseline gap-2 min-w-0">
                  <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider whitespace-nowrap">
                    {t("total")}
                  </span>
                  <span className="text-base sm:text-lg font-black text-forest-text tabular-nums">₹0</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckoutClick}
                className={`flex items-center justify-center gap-2 font-bold text-center leading-tight shrink-0 transition-all duration-200 active:scale-[0.98] touch-manipulation select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  cartEntries.length === 0
                    ? "py-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm"
                    : "py-3 px-4 sm:px-5 rounded-2xl text-[13px] sm:text-sm flex-1 sm:flex-initial"
                } ${
                  isOrderValid
                    ? `bg-whatsapp hover:bg-whatsapp-hover text-white shadow-lg shadow-whatsapp/25 hover:-translate-y-0.5 focus-visible:outline-whatsapp ${
                        isAnimating ? "scale-105" : "scale-100"
                      }`
                    : "bg-soft-beige hover:bg-muted text-text-secondary border border-border-strong shadow-xs focus-visible:outline-forest-text"
                }`}
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{getCheckoutButtonText()}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Cart Confirmation Modal */}
      <Modal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        ariaLabelledBy="food-clear-title"
        align="bottom-sheet"
        maxWidthClass="max-w-sm"
        className="p-5 md:p-6"
      >
        <div className="flex items-start gap-3.5 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-danger-soft text-danger border border-danger/20 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="food-clear-title" className="text-lg font-black text-text-main leading-snug">
              {t("clearCartTitle")}
            </h2>
            <p className="text-sm text-text-secondary mt-1 leading-relaxed">
              {t("clearCartConfirm", { count: totalItemsCount })}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setIsClearModalOpen(false)}
            className="btn-cta-secondary flex-1 py-3 rounded-xl font-bold text-sm"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={handleConfirmClearCart}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl font-bold text-sm text-white bg-danger hover:opacity-90 active:scale-[0.98] shadow-sm transition-all cursor-pointer touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{t("clearCart")}</span>
          </button>
        </div>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        ariaLabelledBy="food-confirm-title"
        align="bottom-sheet"
        maxWidthClass="max-w-md"
        className="p-5 md:p-6"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id="food-confirm-title" className="text-xl font-black text-forest-text">
            {t("confirmOrderTitle")}
          </h2>
          <button
            type="button"
            onClick={() => setIsConfirmModalOpen(false)}
            aria-label="Close confirmation dialog"
            className="w-10 h-10 flex items-center justify-center rounded-full bg-soft-beige text-text-secondary hover:text-text-main hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div className="bg-soft-beige/65 rounded-2xl p-4 text-sm border border-border">
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 mb-4 text-[13px]">
              <div className="text-text-muted font-medium">{t("nameLabel")}</div>
              <div className="font-bold text-text-main text-right truncate">{customerName.trim()}</div>
              <div className="text-text-muted font-medium">{t("dateLabel")}</div>
              <div className="font-bold text-text-main text-right">{formatDisplayDate(date, locale)}</div>
              <div className="text-text-muted font-medium">{t("mealLabel")}</div>
              <div className="font-bold text-text-main flex items-center justify-end gap-1.5">
                {meal === "Lunch" ? (
                  <Sun className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
                ) : meal === "Dinner" ? (
                  <Moon className="w-3.5 h-3.5 text-info" aria-hidden="true" />
                ) : null}
                {meal === "Lunch" ? t("lunch") : meal === "Dinner" ? t("dinner") : meal}
              </div>
            </div>

            <div className="border-t border-border pt-3 mt-3">
              <div className="font-bold mb-2 text-xs uppercase tracking-wider text-text-muted">
                {t("orderDetailsLabel")}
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
                <span>{t("subtotal")}</span>
                <span className="tabular-nums">₹{subTotal}</span>
              </div>
              {deliveryFee > 0 ? (
                <div className="flex justify-between items-center text-[13px] font-medium text-text-secondary">
                  <span>{t("deliveryFee")}</span>
                  <span className="tabular-nums">₹{deliveryFee}</span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-[13px] font-semibold text-success">
                  <span>{t("deliveryFee")}</span>
                  <span>{t("free")}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-lg font-black text-forest-text pt-2 border-t border-border/70">
                <span>{t("total")}</span>
                <span className="tabular-nums">₹{totalAmount}</span>
              </div>

              {deliveryFee > 0 && (
                <div className="text-[11px] text-text-secondary mt-2 bg-forest-soft p-2.5 rounded-xl flex items-start gap-2 border border-forest-border">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-forest-text" aria-hidden="true" />
                  <span>{t("deliveryFeeNotice")}</span>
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
            className="flex-1 py-3.5 rounded-xl font-bold text-text-main bg-control hover:bg-control-hover border border-control-border transition-colors cursor-pointer"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={handleConfirmOrder}
            className="flex-[2] flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-white bg-whatsapp hover:bg-whatsapp-hover shadow-lg shadow-whatsapp/30 transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            {t("confirmAndSend")}
          </button>
        </div>
      </Modal>

      {/* Bottom Confetti Celebration when Free Delivery (₹600+) is Unlocked */}
      {confettiBurstId !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            key={confettiBurstId}
            className="fixed inset-x-0 bottom-0 h-[65vh] pointer-events-none z-[90] overflow-hidden"
            style={{ transform: "translateZ(0)" }}
            aria-hidden="true"
          >
            {CONFETTI_PIECES.map((piece) => (
              <span
                key={piece.id}
                style={
                  {
                    left: `${piece.leftPct}%`,
                    bottom: "calc(env(safe-area-inset-bottom, 0px) + 64px)",
                    backgroundColor: piece.color,
                    "--confetti-x": `${shouldReduceMotion ? Math.round(piece.driftX * 0.45) : piece.driftX}px`,
                    "--confetti-y": `${shouldReduceMotion ? Math.round(piece.riseY * 0.55) : piece.riseY}px`,
                    "--confetti-rot": `${shouldReduceMotion ? 0 : piece.rotate}deg`,
                    "--confetti-delay": `${piece.delay}s`,
                    "--confetti-duration": shouldReduceMotion ? "0.95s" : "1.35s",
                  } as React.CSSProperties
                }
                className={`absolute block animate-confetti-burst ${
                  piece.isCircle ? "w-2.5 h-2.5 rounded-full" : "w-2 h-3.5 rounded-[2px]"
                }`}
              />
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
