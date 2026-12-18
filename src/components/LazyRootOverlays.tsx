"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSearch } from "@/context/SearchContext";
import { isIOSDevice, isStandalonePWA } from "@/utils/browser";

const SearchModal = dynamic(() => import("./search/SearchModal"), { ssr: false });
const InstallPrompt = dynamic(() => import("./InstallPrompt"), { ssr: false });

export interface BeforeInstallPromptEvent extends Event {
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
      const timer = window.setTimeout(() => setHasOpenedSearch(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, hasOpenedSearch]);

  useEffect(() => {
    if (isStandalonePWA()) return;

    if (isIOSDevice()) {
      const timer = window.setTimeout(() => setShouldShowInstall(true), 2000);
      return () => window.clearTimeout(timer);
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
