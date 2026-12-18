"use client";

import React, { useState, useEffect, useRef } from "react";
import { Plus, Minus, Calendar, Send, Leaf, ArrowLeft, Info, Search, Users, ChevronUp, ChevronDown, User, Sun, Moon } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import PageShareButton from "./PageShareButton";
import { useTranslations, useLocale } from "next-intl";
import { MENU_DATA, CATEGORIES, VENDOR_PHONE_NUMBER } from "@/data/foodMenu";

export default function FoodOrderForm() {
  const [date, setDate] = useState("");
  const dateInputRef = useRef<HTMLInputElement>(null);

  // Set default date to today to avoid native placeholder quirks
  useEffect(() => {
    setDate(new Date().toISOString().split("T")[0]);
  }, []);
  const [meal, setMeal] = useState<"Lunch" | "Dinner" | "">("Dinner");
  const [cart, setCart] = useState<{ [itemName: string]: number }>({});
  const [activeCategory, setActiveCategory] = useState<string>(CATEGORIES[0]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const locale = useLocale();
  const t = useTranslations("FoodOrderForm");

  // Initialize with empty state to prevent hydration mismatch
  const [customerName, setCustomerName] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  // Load from local storage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedName = localStorage.getItem("mfs_customerName");
      const savedMeal = localStorage.getItem("mfs_meal");
      const savedInstructions = localStorage.getItem("mfs_instructions");

      if (savedName) setCustomerName(savedName);
      if (savedMeal === "Lunch" || savedMeal === "Dinner") setMeal(savedMeal as "Lunch" | "Dinner");
      if (savedInstructions) setSpecialInstructions(savedInstructions);
    }
  }, []);

  // Save to local storage when values change
  useEffect(() => {
    localStorage.setItem("mfs_customerName", customerName);
  }, [customerName]);

  useEffect(() => {
    localStorage.setItem("mfs_meal", meal);
  }, [meal]);

  useEffect(() => {
    localStorage.setItem("mfs_instructions", specialInstructions);
  }, [specialInstructions]);

  // Refs for scrollspy
  const sectionRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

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
          const distance = Math.abs(rect.top - 150);

          if (rect.top <= 200 && distance < minDistance) {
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
        const top = element.getBoundingClientRect().top + window.scrollY - 130;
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

  const allItems = Object.values(MENU_DATA).flat();
  const getPrice = (name: string) => allItems.find(item => item.name === name)?.price || 0;

  const subTotal = Object.entries(cart).reduce((sum, [name, qty]) => sum + (getPrice(name) * qty), 0);
  const deliveryFee = (subTotal > 0 && subTotal < 600) ? 100 : 0;
  const totalAmount = subTotal + deliveryFee;
  const isOrderValid = customerName.trim() !== "" && date !== "" && meal !== "" && Object.keys(cart).length > 0;

  const getCheckoutButtonText = () => {
    if (!customerName.trim()) return t("enterYourName");
    if (!date) return t("selectDate");
    if (!meal) return t("selectMealType");
    if (Object.keys(cart).length === 0) return t("addItemsToCart");
    return t("orderViaWhatsApp");
  };

  const handleCheckoutClick = () => {
    setIsConfirmModalOpen(true);
  };

  const handleConfirmOrder = () => {
    setIsConfirmModalOpen(false);
    let message = `*New Food Order - Milan Farm Stay*\n`;
    message += `Name: ${customerName.trim()}\n`;
    message += `Date: ${date}\n`;
    message += `Meal: ${meal}\n\n`;
    message += `*Items:*\n`;

    Object.entries(cart).forEach(([itemName, qty]) => {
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

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${VENDOR_PHONE_NUMBER}?text=${encodedMessage}`;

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
    <>
      <div className="max-w-3xl mx-auto w-full relative">
        {/* Fixed Top Navigation */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-cream/95 backdrop-blur-xl border-b border-border shadow-sm">
          <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
              <button
                onClick={() => window.history.back()}
                className="p-1.5 sm:p-2 -ml-1 sm:-ml-2 hover:bg-soft-beige rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5 text-text-main" />
              </button>

              <div className="w-8 h-8 rounded-full bg-forest-soft flex items-center justify-center border border-forest-border shrink-0 hidden sm:flex">
                <Leaf className="w-4 h-4 text-forest-text" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-forest-text leading-tight truncate">
                  {t("title")}
                </h1>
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
                className="bg-warm-white text-text-main font-medium border border-border-strong/70 hover:border-border-strong rounded-md px-1 sm:px-1.5 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text text-[11px] sm:text-xs cursor-pointer transition-colors"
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
        </div>

        {/* Streamlined Hero Header */}
        <header className="pt-28 pb-8 px-6 text-center relative">
          <div className="inline-flex items-center justify-center p-3 bg-forest-soft text-forest-text rounded-full mb-4 shadow-sm border border-forest-border">
            <Leaf className="w-6 h-6" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-forest-text mb-3">{t("title")}</h1>
          <p className="text-text-secondary text-sm md:text-base max-w-lg mx-auto leading-relaxed font-medium">
            Fresh, organic vegetarian meals are prepared and delivered by an independent local caterer, <span className="text-airbnb-coral font-bold px-1">Prasad Home Made Food</span>.
          </p>
        </header>

        {/* Elegant Scheduling Form */}
        <div className="px-4 md:px-6 mb-8 mt-2">
          <div className="bg-warm-white rounded-3xl p-5 md:p-6 shadow-sm border border-border flex flex-col gap-4">
            
            <div className="flex items-center gap-2 mb-1 text-xs md:text-sm text-text-secondary font-medium">
              <Info className="w-4 h-4 text-forest-text shrink-0" />
              <span>{t("mandatoryNote")}</span>
            </div>

            {/* Name Input */}
            <div className="w-full flex items-center bg-soft-beige/80 rounded-2xl px-4 py-3 border border-border focus-within:bg-warm-white focus-within:border-forest-text focus-within:ring-2 focus-within:ring-forest-text/15 transition-all">
              <User className="w-5 h-5 text-forest-text mr-3 shrink-0" />
              <input
                type="text"
                placeholder={t("yourNamePlaceholder")}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="bg-transparent border-none outline-none text-text-main w-full text-base font-semibold placeholder:text-text-muted"
              />
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-center">
              {/* Date Pill */}
              <div
                onClick={() => {
                  try {
                    if (dateInputRef.current && 'showPicker' in HTMLInputElement.prototype) {
                      dateInputRef.current.showPicker();
                    } else {
                      dateInputRef.current?.focus();
                    }
                  } catch (e) {
                    dateInputRef.current?.focus();
                  }
                }}
                className="flex-1 w-full flex items-center justify-between bg-soft-beige/80 rounded-2xl px-4 py-3 border border-border relative cursor-pointer hover:border-border-strong transition-colors"
              >
                <div className="flex items-center gap-3 pointer-events-none">
                  <Calendar className="w-5 h-5 text-forest-text shrink-0" />
                  <span className="text-sm font-semibold text-text-main shrink-0">{t("dateLabel")}</span>
                </div>

                <div className="relative flex items-center justify-end flex-1 ml-2">
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-transparent border-none outline-none text-right text-base font-semibold cursor-pointer text-text-main"
                    min={new Date().toISOString().split("T")[0]}
                    onClick={(e) => {
                      e.stopPropagation();
                      try {
                        if ('showPicker' in HTMLInputElement.prototype) {
                          e.currentTarget.showPicker();
                        }
                      } catch (err) { }
                    }}
                  />
                </div>
              </div>

              {/* Meal Type Pill Toggle */}
              <div className="flex-1 w-full bg-soft-beige/80 rounded-2xl p-1.5 flex relative border border-border">
                <div className="absolute inset-y-1.5 left-1.5 w-[calc(50%-6px)] bg-warm-white rounded-xl shadow-sm transition-transform duration-300 ease-in-out"
                  style={{ transform: meal === "Dinner" ? "translateX(100%)" : "translateX(0)" }}
                />
                <button
                  onClick={() => setMeal("Lunch")}
                  className={`flex-1 relative z-10 py-2.5 text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${meal === "Lunch" ? "text-forest-text" : "text-text-muted hover:text-text-main"}`}
                >
                  <Sun className="w-4 h-4" />
                  {t("lunch")}
                </button>
                <button
                  onClick={() => setMeal("Dinner")}
                  className={`flex-1 relative z-10 py-2.5 text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${meal === "Dinner" ? "text-forest-text" : "text-text-muted hover:text-text-main"}`}
                >
                  <Moon className="w-4 h-4" />
                  {t("dinner")}
                </button>
              </div>
            </div>
            
            {/* Advance Notice Note */}
            <div className="mt-2 flex items-start gap-2.5 text-xs md:text-sm font-medium text-text-secondary">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-forest-text" />
              <p>{t("advanceNotice")}</p>
            </div>
          </div>
        </div>

        {/* Sticky Search & Category Navigation */}
        <div className="sticky top-[60px] z-40 bg-cream/95 backdrop-blur-md border-b border-border shadow-sm pt-3 pb-2 px-4 md:px-6 w-full">
          {/* Search Bar */}
          <div className="mb-2">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted group-focus-within:text-forest-text transition-colors" />
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-warm-white rounded-xl py-2.5 pl-10 pr-4 shadow-2xs border border-border focus:outline-none focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 transition-all text-text-main placeholder:text-text-muted font-medium text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth -mx-4 px-4 md:mx-0 md:px-0">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => scrollToCategory(category)}
                className={`shrink-0 whitespace-nowrap px-4 py-1.5 rounded-full text-[13px] font-bold transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-text ${activeCategory === category
                    ? "bg-forest-solid text-white shadow-md"
                    : "bg-soft-beige text-text-secondary hover:text-forest-text hover:bg-forest-soft"
                  }`}
              >
                {category}
              </button>
            ))}
            <div className="w-2 shrink-0" aria-hidden="true" />
          </div>
        </div>

        {/* Menu Items */}
        <div className="px-4 md:px-6 pt-6 space-y-10 pb-24">
          {Object.entries(MENU_DATA).map(([category, items]) => {
            const filteredItems = items.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));
            if (filteredItems.length === 0) return null;

            return (
              <div
                key={category}
                id={category}
                ref={(el) => {
                  sectionRefs.current[category] = el;
                }}
                className="scroll-mt-36"
              >
                <h3 className="text-2xl font-serif font-bold text-text-main mb-5 pl-2">{category}</h3>
                <div className="grid grid-cols-1 gap-4">
                  {filteredItems.map((item) => {
                    const qty = getItemQuantity(item.name);
                    const isActive = qty > 0;

                    return (
                      <div
                        key={item.name}
                        id={`food-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                        className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 md:p-6 rounded-3xl transition-all duration-300 scroll-mt-28 ${isActive
                          ? "bg-warm-white border-forest-text/40 shadow-lg ring-1 ring-forest-text/25 transform scale-[1.01] z-10 relative"
                          : "bg-warm-white border-border hover:border-border-strong hover:shadow-md"
                        } border`}
                      >

                        {/* Details */}
                        <div className="flex-1 flex flex-col py-1">
                          <h4 className="font-bold text-text-main text-lg md:text-xl leading-tight mb-1.5">{item.name}</h4>
                          {item.description && (
                            <p className="text-sm text-text-secondary mb-3 md:mb-4 line-clamp-2 leading-relaxed pr-2">
                              {item.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 mt-auto">
                            <span className="font-black text-forest-text text-lg">₹{item.price}</span>
                            <div className="w-1 h-1 rounded-full bg-border-strong hidden sm:block"></div>
                            <span className="flex items-center gap-1.5 text-xs font-bold text-text-secondary bg-soft-beige px-2.5 py-1 rounded-lg">
                              <Users className="w-3.5 h-3.5" /> Serves {item.serves}
                            </span>
                            {item.minOrder && (
                              <>
                                <div className="w-1 h-1 rounded-full bg-border-strong hidden sm:block"></div>
                                <span className="flex items-center gap-1.5 text-xs font-bold text-warning bg-warning-soft border border-warning-border px-2.5 py-1 rounded-lg">
                                  <Info className="w-3.5 h-3.5" /> Min order: {item.minOrder}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Quantity Controls */}
                        <div className="sm:self-center self-start mt-2 sm:mt-0">
                          <div className={`flex items-center rounded-2xl p-1 transition-all duration-300 border shadow-sm ${isActive
                              ? "bg-forest-solid text-white border-forest-solid"
                              : "bg-soft-beige text-text-secondary border-border-strong/70"
                            }`}>
                            <button
                              onClick={() => handleDecrement(item.name)}
                              disabled={qty === 0}
                              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${isActive ? "hover:bg-black/20 cursor-pointer" : "opacity-50 cursor-not-allowed"
                                }`}
                            >
                              <Minus className="w-5 h-5" />
                            </button>

                            <span className={`w-8 text-center font-bold text-base ${isActive ? "text-white" : "text-text-main"}`}>
                              {qty}
                            </span>

                            <button
                              onClick={() => handleIncrement(item.name)}
                              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${isActive ? "hover:bg-black/20" : "hover:bg-muted text-text-main"
                                }`}
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {Object.values(MENU_DATA).flat().filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
            <div className="text-center py-12 text-text-muted">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-lg">No items found for "{searchQuery}"</p>
              <button
                onClick={() => setSearchQuery("")}
                className="mt-4 text-forest-green font-semibold hover:underline"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating Checkout Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-[100] px-4 pb-6 pt-4 pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <div className={`bg-warm-white/95 backdrop-blur-xl border border-border-strong p-4 rounded-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transition-all duration-300 flex flex-col ${isCartOpen && Object.keys(cart).length > 0 ? 'gap-4 max-h-[70vh]' : 'gap-0'}`}>

            {/* Expanded Content */}
            <div className={`overflow-hidden transition-all duration-300 ${isCartOpen && Object.keys(cart).length > 0 ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
              <div className="pt-2 pb-4 border-b border-border px-2">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-text-main text-lg">Your Order</h4>
                  <button onClick={() => setIsCartOpen(false)} className="text-text-secondary hover:text-text-main p-1.5 bg-soft-beige rounded-full hover:bg-muted transition-colors cursor-pointer">
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 mb-5 max-h-[25vh] overflow-y-auto pr-2 no-scrollbar">
                  {Object.entries(cart).map(([name, qty]) => (
                    <div key={name} className="flex justify-between items-start text-sm">
                      <span className="font-medium text-text-main leading-tight pr-4">
                        <span className="text-forest-text font-bold bg-forest-soft px-1.5 py-0.5 rounded mr-2">{qty}x</span>
                        {name}
                      </span>
                      <span className="text-text-secondary font-bold whitespace-nowrap mt-0.5">₹{getPrice(name) * qty}</span>
                    </div>
                  ))}
                  {deliveryFee > 0 && (
                    <div className="flex justify-between items-start text-sm pt-2 border-t border-border mt-2">
                      <span className="font-medium text-text-main leading-tight pr-4">Delivery Fee</span>
                      <span className="text-text-secondary font-bold whitespace-nowrap mt-0.5">₹{deliveryFee}</span>
                    </div>
                  )}
                  <div className="text-[11px] text-text-secondary mt-3 mb-1 bg-forest-soft p-2 rounded-lg flex items-start gap-2 border border-forest-border">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-forest-text" />
                    <span>A delivery fee of ₹100 is applicable for orders below ₹600.</span>
                  </div>
                </div>

                <div className="mt-2">
                  <label htmlFor="instructions" className="flex items-center gap-1.5 text-[11px] font-bold text-text-muted mb-2.5 uppercase tracking-wider">
                    <Info className="w-3 h-3" /> Special Instructions
                  </label>
                  <textarea
                    id="instructions"
                    rows={2}
                    placeholder="e.g., No onion/garlic, less spicy..."
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    className="w-full bg-soft-beige/80 rounded-2xl p-3.5 text-sm border border-border focus:outline-none focus:bg-warm-white focus:border-forest-text focus:ring-2 focus:ring-forest-text/15 resize-none text-text-main placeholder:text-text-muted transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Bar (Always visible) */}
            <div className={`flex items-center justify-between gap-4 ${isCartOpen && Object.keys(cart).length > 0 ? 'pt-2' : ''}`}>
              <div
                className={`pl-2 transition-opacity ${Object.keys(cart).length > 0 ? 'cursor-pointer hover:opacity-80' : ''}`}
                onClick={() => {
                  if (Object.keys(cart).length > 0) setIsCartOpen(!isCartOpen);
                }}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-xs font-bold text-text-muted uppercase tracking-wider">Total</p>
                  {Object.keys(cart).length > 0 && (
                    <div className="bg-soft-beige rounded-full p-0.5 text-text-secondary animate-bounce-subtle">
                      {isCartOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                    </div>
                  )}
                </div>
                <p className="text-2xl font-black text-forest-text">₹{totalAmount}</p>
              </div>

              <button
                onClick={handleCheckoutClick}
                disabled={!isOrderValid}
                className={`flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-bold text-sm md:text-base transition-all duration-300 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp ${isOrderValid
                    ? `bg-whatsapp hover:bg-whatsapp-hover text-white hover:-translate-y-0.5 shadow-whatsapp/30 cursor-pointer ${isAnimating ? 'scale-105' : 'scale-100'}`
                    : "bg-muted text-text-muted border border-border opacity-70 cursor-not-allowed shadow-none"
                  }`}
              >
                <Send className="w-5 h-5" />
                <span>{getCheckoutButtonText()}</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Confirmation Modal */}
      {isConfirmModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto touch-auto"
          style={{ zIndex: 9999 }}
          onClick={() => setIsConfirmModalOpen(false)}
        >
          <div
            className="bg-warm-white border border-border rounded-3xl p-5 md:p-6 w-full max-w-md shadow-2xl transform transition-all relative pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-black text-forest-text mb-4">Confirm Your Order</h3>

            <div className="space-y-4 mb-6">
              <div className="bg-soft-beige/65 rounded-2xl p-4 text-sm border border-border">
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 mb-4 text-[13px]">
                  <div className="text-text-muted font-medium">Name</div>
                  <div className="font-bold text-text-main text-right truncate">{customerName}</div>
                  <div className="text-text-muted font-medium">Date</div>
                  <div className="font-bold text-text-main text-right">{date}</div>
                  <div className="text-text-muted font-medium">Meal</div>
                  <div className="font-bold text-text-main flex items-center justify-end gap-1.5">
                    {meal === "Lunch" ? <Sun className="w-3.5 h-3.5 text-warning" /> : meal === "Dinner" ? <Moon className="w-3.5 h-3.5 text-info" /> : null}
                    {meal}
                  </div>
                </div>

                <div className="border-t border-border pt-3 mt-3">
                  <div className="font-bold mb-2 text-xs uppercase tracking-wider text-text-muted">Order Details</div>
                  <div className="space-y-2.5 max-h-[30vh] overflow-y-auto pr-2 no-scrollbar">
                    {Object.entries(cart).map(([name, qty]) => (
                      <div key={name} className="flex justify-between items-start text-[13px]">
                        <span className="font-medium text-text-main pr-4">
                          <span className="text-forest-text font-bold mr-2">{qty}x</span>
                          {name}
                        </span>
                        <span className="text-text-secondary font-bold whitespace-nowrap">₹{getPrice(name) * qty}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-border pt-3 mt-3 space-y-2">
                  <div className="flex justify-between items-center text-[13px] font-medium text-text-secondary">
                    <span>Subtotal</span>
                    <span>₹{subTotal}</span>
                  </div>
                  {deliveryFee > 0 && (
                    <div className="flex justify-between items-center text-[13px] font-medium text-text-secondary">
                      <span>Delivery Fee</span>
                      <span>₹{deliveryFee}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-lg font-black text-forest-text pt-2">
                    <span>Total</span>
                    <span>₹{totalAmount}</span>
                  </div>

                  <div className="text-[11px] text-text-secondary mt-3 bg-forest-soft p-2 rounded-lg flex items-start gap-2 border border-forest-border">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-forest-text" />
                    <span>A delivery fee of ₹100 is applicable for orders below ₹600.</span>
                  </div>
                </div>

                {specialInstructions.trim() && (
                  <div className="border-t border-border pt-3 mt-3">
                    <div className="font-bold text-xs uppercase mb-1 tracking-wider text-text-muted">Instructions</div>
                    <div className="text-[13px] text-text-main italic">{specialInstructions}</div>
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
                <Send className="w-5 h-5" />
                Confirm & Send
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
