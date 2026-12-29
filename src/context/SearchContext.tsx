"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { SearchCategory } from "@/types/search";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface SearchContextValue {
  isOpen: boolean;
  openSearch: (category?: SearchCategory) => void;
  closeSearch: () => void;
  toggleSearch: () => void;
  query: string;
  setQuery: (q: string) => void;
  activeCategory: SearchCategory;
  setActiveCategory: (cat: SearchCategory) => void;
}

const SearchContext = createContext<SearchContextValue | undefined>(undefined);

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<SearchCategory>("all");

  const openSearch = useCallback((category?: SearchCategory) => {
    if (category) {
      setActiveCategory(category);
    }
    setIsOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setActiveCategory("all");
  }, []);

  const toggleSearch = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  // Global keyboard shortcut listener for Cmd+K, Ctrl+K, and '/'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in another input/textarea or editable element (unless it's Cmd+K)
      const target = e.target as HTMLElement;
      const isInput = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleSearch();
        return;
      }

      if (e.key === "/" && !isInput && !isOpen) {
        e.preventDefault();
        openSearch();
        return;
      }

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closeSearch();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, toggleSearch, openSearch, closeSearch]);

  useBodyScrollLock(isOpen);

  const value = useMemo(
    () => ({
      isOpen,
      openSearch,
      closeSearch,
      toggleSearch,
      query,
      setQuery,
      activeCategory,
      setActiveCategory,
    }),
    [isOpen, openSearch, closeSearch, toggleSearch, query, activeCategory]
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearch() {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("useSearch must be used within a SearchProvider");
  }
  return context;
}

