"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { StayProperty } from "@/data/staysData";
import type { BookedRange } from "@/app/api/stays/availability/route";
import { STORAGE_KEYS } from "@/config/site";
import AppLogoLoader from "@/components/ui/AppLogoLoader";

const HALF_DAY_MS = 12 * 60 * 60 * 1000;

interface CachedStayAvailability {
  events: BookedRange[];
  configured: boolean;
  fetchedAt: number;
}

function readCachedAvailability(stayId: string): CachedStayAvailability | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.stayAvailabilityCache);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, CachedStayAvailability>;
    const entry = parsed?.[stayId];
    if (!entry || typeof entry.fetchedAt !== "number") return null;
    if (Date.now() - entry.fetchedAt >= HALF_DAY_MS) return null;
    return entry;
  } catch {
    return null;
  }
}

function writeCachedAvailability(stayId: string, entry: CachedStayAvailability) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.stayAvailabilityCache);
    const parsed = raw ? (JSON.parse(raw) as Record<string, CachedStayAvailability>) : {};
    parsed[stayId] = entry;
    window.localStorage.setItem(STORAGE_KEYS.stayAvailabilityCache, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

interface StayAvailabilityCalendarProps {
  stays: StayProperty[];
  selectedStayId: string;
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function isNightBooked(iso: string, events: BookedRange[]): boolean {
  return events.some((r) => iso >= r.start && iso < r.end);
}

export default function StayAvailabilityCalendar({
  stays,
  selectedStayId,
}: StayAvailabilityCalendarProps) {
  const t = useTranslations("Stays");
  const locale = useLocale();

  const selectedStay = useMemo(
    () => stays.find((s) => s.id === selectedStayId) ?? stays[0],
    [stays, selectedStayId]
  );

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const currentMonthStart = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, []);

  const [baseMonth, setBaseMonth] = useState<Date>(currentMonthStart);
  const [eventsByStay, setEventsByStay] = useState<Record<string, CachedStayAvailability>>({});

  // Fetch iCal availability whenever the selected stay changes (12h localStorage + server cache)
  useEffect(() => {
    if (!selectedStay) return;
    if (eventsByStay[selectedStay.id]) return;

    let cancelled = false;

    const cached = readCachedAvailability(selectedStay.id);
    if (cached) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setEventsByStay((prev) => ({ ...prev, [selectedStay.id]: cached }));
      });
      return () => {
        cancelled = true;
      };
    }

    fetch(`/api/stays/availability?stayId=${encodeURIComponent(selectedStay.id)}`)
      .then((res) => res.json())
      .then((data: { events?: BookedRange[]; configured?: boolean }) => {
        if (cancelled) return;
        const entry: CachedStayAvailability = {
          events: Array.isArray(data.events) ? data.events : [],
          configured: Boolean(data.configured),
          fetchedAt: Date.now(),
        };
        writeCachedAvailability(selectedStay.id, entry);
        setEventsByStay((prev) => ({
          ...prev,
          [selectedStay.id]: entry,
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setEventsByStay((prev) => ({
          ...prev,
          [selectedStay.id]: { events: [], configured: false, fetchedAt: Date.now() },
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [selectedStay, eventsByStay]);

  const stayAvailability = selectedStay ? eventsByStay[selectedStay.id] : undefined;
  const bookedEvents = stayAvailability?.events ?? [];
  const isConfigured = stayAvailability?.configured ?? Boolean(selectedStay?.icalUrl);
  const isLoading = Boolean(selectedStay && !stayAvailability);

  const isPrevDisabled =
    baseMonth.getFullYear() === currentMonthStart.getFullYear() &&
    baseMonth.getMonth() === currentMonthStart.getMonth();

  const formatMonthYear = (date: Date) =>
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);

  const formatShortDate = useCallback(
    (iso: string) =>
      new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(parseIsoDate(iso)),
    [locale]
  );

  const monthsToRender = useMemo(() => [baseMonth, addMonths(baseMonth, 1)], [baseMonth]);

  const renderMonth = (monthDate: Date, isSecondMonth: boolean) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ iso: toIsoDate(d), day });
    }

    return (
      <div
        key={`${year}-${month}`}
        className={isSecondMonth ? "hidden md:block" : "block"}
      >
        <h4 className="hidden md:block font-serif text-base font-bold text-dark text-center mb-3">
          {formatMonthYear(monthDate)}
        </h4>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 mb-1.5">
          {WEEKDAY_LABELS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] font-semibold text-text-muted py-1"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Read-Only Day Grid */}
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-10" aria-hidden="true" />;
            }

            const { iso, day } = cell;
            const isPast = iso < todayIso;
            const isBooked = isNightBooked(iso, bookedEvents);
            const isToday = iso === todayIso;

            return (
              <div
                key={iso}
                className="flex items-center justify-center h-10"
                aria-label={`${formatShortDate(iso)} - ${
                  isBooked ? t("legendBooked") : t("legendAvailable")
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs sm:text-[13px] tabular-nums select-none ${
                    isPast
                      ? "text-text-muted/40"
                      : isBooked
                        ? "text-text-muted/55 line-through decoration-text-muted/60"
                        : `text-dark font-medium ${
                            isToday ? "ring-1 ring-airbnb-coral/60 font-semibold" : ""
                          }`
                  }`}
                >
                  {day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (!selectedStay) return null;

  return (
    <section
      id="availability-calendar"
      className="container mx-auto px-4 sm:px-6 max-w-5xl mb-12 sm:mb-16 scroll-mt-20"
    >
      <div className="relative overflow-hidden bg-warm-white rounded-3xl p-5 sm:p-8 border border-border shadow-xs">
        {isLoading && <AppLogoLoader overlay size="md" />}

        {/* Simple & Elegant Header */}
        <div className="pb-4 border-b border-border/70">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted">
              <CalendarDays className="w-3.5 h-3.5 text-airbnb-coral" aria-hidden="true" />
              <span>{t("availabilityTitle")}</span>
            </span>
            {isConfigured && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>{t("liveCalendarSync")}</span>
              </span>
            )}
          </div>

          <h3 className="font-serif text-lg sm:text-xl font-bold text-dark tracking-tight leading-snug">
            {selectedStay.name}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {selectedStay.bhkLabel} · {selectedStay.maxGuests} {t("guests")}
          </p>
        </div>

        {/* Month Navigation Header */}
        <div className="flex items-center justify-between pt-4 pb-2 gap-2">
          <button
            type="button"
            disabled={isPrevDisabled}
            onClick={() => setBaseMonth((m) => addMonths(m, -1))}
            aria-label="Previous month"
            className="w-10 h-10 rounded-full flex items-center justify-center border border-border bg-soft-beige/70 text-dark hover:bg-muted disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <h4 className="md:hidden font-serif text-base font-bold text-dark truncate">
            {formatMonthYear(baseMonth)}
          </h4>

          <button
            type="button"
            onClick={() => setBaseMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="w-10 h-10 rounded-full flex items-center justify-center border border-border bg-soft-beige/70 text-dark hover:bg-muted transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Dual-Month Desktop / Single-Month Mobile Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-2">
          {monthsToRender.map((mDate, idx) => renderMonth(mDate, idx === 1))}
        </div>

        {/* Clean Legend Footer */}
        <div className="mt-5 pt-4 border-t border-border/70 flex flex-wrap items-center justify-center sm:justify-start gap-5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full border border-border-strong bg-warm-white inline-block" aria-hidden="true" />
            <span>{t("legendAvailable")}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-text-muted/60 line-through font-semibold text-xs" aria-hidden="true">
              15
            </span>
            <span>{t("legendBooked")}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
