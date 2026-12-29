"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { m, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Route,
  ShieldAlert,
  WifiOff,
  X,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import { CONTACTS } from "@/config/site";
import { CORRIDOR_RULES } from "@/data/advisoryCorridors";
import type { AdvisoryFeedStatus, AdvisorySeverity, TravelAdvisory } from "@/types/advisory";
import { decodeHtmlEntities, formatRelativeAge } from "@/utils/advisories";

type SheetFilter = "all" | "trip" | "ghats";

interface TravelAdvisorySheetProps {
  isOpen: boolean;
  onClose: () => void;
  status: AdvisoryFeedStatus;
  advisories: TravelAdvisory[];
  fetchedAt: string | null;
  isStale: boolean;
  isLoading: boolean;
  activeDay?: number;
  onRefresh?: () => void;
}

const SEVERITY_BADGE_CLASSES: Record<AdvisorySeverity, string> = {
  closed: "bg-danger-soft text-danger border-danger-border",
  warning: "bg-warning-soft text-warning border-warning-border",
  info: "bg-info-soft text-info border-info-border",
};

export default function TravelAdvisorySheet({
  isOpen,
  onClose,
  status,
  advisories,
  fetchedAt,
  isStale,
  isLoading,
  activeDay,
  onRefresh,
}: TravelAdvisorySheetProps) {
  const t = useTranslations("TravelAdvisory");
  const shouldReduceMotion = useReducedMotion();
  const [filter, setFilter] = useState<SheetFilter>(
    typeof activeDay === "number" ? "trip" : "all"
  );

  const filteredAdvisories = useMemo(() => {
    if (filter === "all") return advisories;
    if (filter === "ghats") {
      return advisories.filter(
        (item) => item.corridorId === "ghat-roads" || item.corridorId === "day1-approach"
      );
    }
    // "trip": match activeDay if provided, otherwise any Day 1-5 corridor
    if (typeof activeDay === "number") {
      return advisories.filter((item) => item.affectedDays.includes(activeDay));
    }
    return advisories.filter((item) => item.affectedDays.length > 0);
  }, [advisories, filter, activeDay]);

  const tripCount = useMemo(() => {
    if (typeof activeDay === "number") {
      return advisories.filter((item) => item.affectedDays.includes(activeDay)).length;
    }
    return advisories.filter((item) => item.affectedDays.length > 0).length;
  }, [advisories, activeDay]);

  const ghatCount = useMemo(
    () =>
      advisories.filter(
        (item) => item.corridorId === "ghat-roads" || item.corridorId === "day1-approach"
      ).length,
    [advisories]
  );

  const highestSeverity = useMemo<AdvisorySeverity | null>(() => {
    if (advisories.some((a) => a.severity === "closed")) return "closed";
    if (advisories.some((a) => a.severity === "warning")) return "warning";
    if (advisories.some((a) => a.severity === "info")) return "info";
    return null;
  }, [advisories]);

  const headerIconClass =
    status === "unavailable" || highestSeverity === "warning"
      ? "text-warning"
      : highestSeverity === "closed"
        ? "text-danger"
        : highestSeverity === "info"
          ? "text-info"
          : "text-success";

  const relativeFetchedAge = fetchedAt ? formatRelativeAge(fetchedAt) : "";

  const buildWhatsAppUrl = (advisory?: TravelAdvisory) => {
    const message = advisory
      ? t("whatsappCheckMessage", {
          title: advisory.title,
          corridor: t(advisory.corridorLabelKey),
        })
      : t("whatsappGeneralCheckMessage");
    return `https://wa.me/${CONTACTS.hostAthula.whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const getAlternativeHintKey = (corridorId: TravelAdvisory["corridorId"]) => {
    return CORRIDOR_RULES.find((r) => r.id === corridorId)?.alternativeHintKey ?? "altDistrict";
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      align="bottom-sheet"
      maxWidthClass="max-w-lg"
      ariaLabelledBy="travel-advisory-sheet-title"
      className="p-0 overflow-hidden"
    >
      {/* Sticky Sheet Header */}
      <div className="sticky top-0 z-10 bg-warm-white/95 backdrop-blur-md border-b border-border px-5 pt-4 pb-3 relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {status === "clear" && advisories.length === 0 ? (
                <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
              ) : (
                <ShieldAlert className={`w-5 h-5 shrink-0 ${headerIconClass}`} aria-hidden="true" />
              )}
              <h2
                id="travel-advisory-sheet-title"
                className="font-serif text-lg sm:text-xl font-bold text-dark leading-tight"
              >
                {t("sheetTitle")}
              </h2>
            </div>
            <p className="text-[12px] text-text-muted mt-1 flex flex-wrap items-center gap-1.5">
              {status === "unavailable" ? (
                <span>{t("offlineShort")}</span>
              ) : isStale && relativeFetchedAge ? (
                <span>{t("cachedUpdated", { age: relativeFetchedAge })}</span>
              ) : relativeFetchedAge ? (
                <span>{t("liveUpdated", { age: relativeFetchedAge })}</span>
              ) : (
                <span>{t("sheetSubtitle")}</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                aria-label={t("refreshLabel")}
                title={t("refreshLabel")}
                className="w-9 h-9 rounded-full border border-border bg-subtle hover:bg-soft-beige text-text-secondary hover:text-dark flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("closeLabel")}
              className="w-9 h-9 rounded-full border border-border bg-subtle hover:bg-soft-beige text-text-secondary hover:text-dark flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3" role="tablist" aria-label={t("filterGroupLabel")}>
          {(
            [
              { id: "all" as const, label: t("filterAll"), count: advisories.length },
              ...(typeof activeDay === "number"
                ? [
                    {
                      id: "trip" as const,
                      label: t("filterDay", { day: activeDay }),
                      count: tripCount,
                    },
                  ]
                : []),
              { id: "ghats" as const, label: t("filterGhats"), count: ghatCount },
            ]
          ).map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(chip.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors cursor-pointer border ${
                  active
                    ? "bg-inverted text-inverted-fg border-transparent shadow-xs"
                    : "bg-control text-text-secondary border-control-border hover:bg-control-hover hover:text-dark"
                }`}
              >
                <span>{chip.label}</span>
                {chip.count > 0 && (
                  <span
                    className={`text-[10.5px] font-bold px-1.5 py-0.2 rounded-full ${
                      active ? "bg-warm-white/20 text-inverted-fg" : "bg-soft-beige text-text-muted"
                    }`}
                  >
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {isLoading && (
          <div
            role="progressbar"
            aria-label={t("refreshLabel")}
            className="absolute inset-x-0 bottom-0 h-[2.5px] bg-soft-beige overflow-hidden"
          >
            {shouldReduceMotion ? (
              <div className="h-full w-full bg-forest-text/60" />
            ) : (
              <m.div
                className="h-full w-2/5 rounded-full bg-forest-text"
                initial={{ x: "-100%" }}
                animate={{ x: "260%" }}
                transition={{ repeat: Infinity, duration: 1.05, ease: "easeInOut" }}
              />
            )}
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <div
        className={`p-4 sm:p-5 pb-5 sm:pb-6 space-y-3 transition-opacity duration-200 ${
          isLoading ? "opacity-65" : "opacity-100"
        }`}
      >
        {status === "unavailable" ? (
          <div className="rounded-2xl border border-warning-border bg-warning-soft/70 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <WifiOff className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-warning leading-snug">
                  {t("unavailableTitle")}
                </p>
                <p className="text-[12.5px] text-text-secondary mt-1 leading-relaxed">
                  {t("unavailableBody")}
                </p>
              </div>
            </div>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 rounded-full bg-whatsapp hover:bg-whatsapp-hover text-white text-[12.5px] font-semibold transition-colors shadow-xs"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t("askHostWhatsApp")}</span>
            </a>
          </div>
        ) : filteredAdvisories.length === 0 ? (
          <div className="rounded-2xl border border-success-border bg-success-soft/70 p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-success leading-snug">
                {t("clearTitle")}
              </p>
              <p className="text-[12.5px] text-text-secondary mt-1 leading-relaxed">
                {filter === "all" ? t("clearBody") : t("clearFilteredBody")}
              </p>
            </div>
          </div>
        ) : (
          filteredAdvisories.map((item) => {
            const age = formatRelativeAge(item.publishedAt);
            const cleanTitle = decodeHtmlEntities(decodeHtmlEntities(item.title)).trim();
            const rawCleanSummary = item.summary
              ? decodeHtmlEntities(decodeHtmlEntities(item.summary))
                  .replace(/\s+/g, " ")
                  .trim()
              : "";
            const normTitle = cleanTitle.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
            const normSummary = rawCleanSummary.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
            const normSource = item.sourceName.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
            const cleanSummary =
              !rawCleanSummary ||
              normSummary === normTitle ||
              normSummary === `${normTitle}${normSource}` ||
              (normSummary.startsWith(normTitle) &&
                normSummary.length <= normTitle.length + normSource.length + 10)
                ? ""
                : rawCleanSummary;

            const severityLabel =
              item.severity === "closed"
                ? t("severityClosed")
                : item.severity === "warning"
                  ? t("severityWarning")
                  : t("severityInfo");

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-border/80 bg-warm-white p-4 sm:p-5 space-y-3 shadow-[0_1px_3px_rgba(30,29,26,0.04)]"
              >
                {/* Clean Status & Route Header */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${SEVERITY_BADGE_CLASSES[item.severity]}`}
                  >
                    <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{severityLabel}</span>
                  </span>

                  <span className="text-[12px] font-medium text-text-secondary">
                    {item.affectedDays.length > 0 && item.affectedDays.length <= 3 && (
                      <span className="text-text-muted">
                        {item.affectedDays.map((d) => t("dayBadge", { day: d })).join(" · ")} ·{" "}
                      </span>
                    )}
                    <span className="text-dark font-semibold">{t(item.corridorLabelKey)}</span>
                  </span>
                </div>

                {/* Headline & Non-Redundant Summary */}
                <div className="space-y-1.5">
                  <h3
                    lang={item.lang}
                    className="font-serif text-[16px] sm:text-[17px] font-semibold text-dark leading-[1.35] tracking-[-0.01em]"
                  >
                    {cleanTitle}
                  </h3>

                  {cleanSummary && (
                    <p lang={item.lang} className="text-[13px] text-text-secondary leading-relaxed">
                      {cleanSummary}
                    </p>
                  )}

                  <p className="text-[11.5px] text-text-muted">
                    {item.sourceName}
                    {age ? ` · ${t("ageAgo", { age })}` : ""}
                    {" · "}
                    <span className="uppercase">{item.lang}</span>
                  </p>
                </div>

                {/* Quiet Alternative Suggestion */}
                <div className="rounded-xl bg-soft-beige/60 px-3.5 py-2.5 flex items-start gap-2.5 text-[12px] text-text-secondary leading-relaxed">
                  <Route className="w-3.5 h-3.5 text-forest-text shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t(getAlternativeHintKey(item.corridorId))}</span>
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                  <a
                    href={buildWhatsAppUrl(item)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-whatsapp hover:bg-whatsapp-hover text-white text-[12px] font-semibold transition-colors shadow-xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("confirmWithHost")}</span>
                  </a>

                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[12px] font-medium text-text-secondary hover:text-dark hover:bg-soft-beige/70 transition-colors"
                    >
                      <span>{t("readSource")}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}

        {/* Footer Host Check CTA when alerts are present */}
        {status !== "unavailable" && filteredAdvisories.length > 0 && (
          <p className="text-[11.5px] text-text-muted text-center pt-1">
            {t("advisoryDisclaimer")}
          </p>
        )}
      </div>
    </Modal>
  );
}
