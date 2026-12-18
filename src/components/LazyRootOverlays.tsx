"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSearch } from "@/context/SearchContext";

const SearchModal = dynamic(() => import("./search/SearchModal"), { ssr: false });
const InstallPrompt = dynamic(() => import("./InstallPrompt"), { ssr: false });

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Code-splits SearchModal and InstallPrompt out of the root layout initial JS bundle.
 */
export default function LazyRootOverlays() {
  const { isOpen } = useSearch();
  const [hasOpenedSearch, setHasOpenedSearch] = useState(false);
  const [capturedPrompt, setCapturedPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [shouldShowInstall, setShouldShowInstall] = useState(false);

  useEffect(() => {
    if (isOpen && !hasOpenedSearch) {
      setTimeout(() => setHasOpenedSearch(true), 0);
    }
  }, [isOpen, hasOpenedSearch]);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone));
    if (isStandalone) return;

    const isIOSDevice = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    if (isIOSDevice) {
      const timer = setTimeout(() => setShouldShowInstall(true), 2000);
      return () => clearTimeout(timer);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setCapturedPrompt(e as BeforeInstallPromptEvent);
      setShouldShowInstall(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  return (
    <>
      {hasOpenedSearch && <SearchModal />}
      {shouldShowInstall && <InstallPrompt initialPrompt={capturedPrompt} />}
    </>
  );
}
