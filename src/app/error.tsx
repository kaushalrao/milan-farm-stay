"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useTranslations } from "next-intl";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("UI");

  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-cream text-text-main flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-warm-white border border-border rounded-3xl p-6 sm:p-8 shadow-sm text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-danger-soft text-danger border border-danger-border flex items-center justify-center">
          <i className="ph-fill ph-warning-circle text-3xl" aria-hidden="true"></i>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-dark mb-2">
          {t("errorTitle")}
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed mb-6">
          {t("errorDesc")}
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="flex-1 py-3 px-4 rounded-xl bg-accent-solid hover:bg-accent-solid-hover text-white font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            {t("tryAgain")}
          </button>
          <Link
            href="/"
            className="flex-1 py-3 px-4 rounded-xl bg-soft-beige hover:bg-muted text-dark border border-border-strong font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral"
          >
            {t("backToHome")}
          </Link>
        </div>
      </div>
    </main>
  );
}

