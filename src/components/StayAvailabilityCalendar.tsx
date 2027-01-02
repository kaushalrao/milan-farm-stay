"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import type { StayProperty } from "@/data/staysData";
import type { BookedRange } from "@/app/api/stays/availability/route";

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

function diffNights(startIso: string, endIso: string): number {
  const start = parseIsoDate(startIso).getTime();
  const end = parseIsoDate(endIso).getTime();
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

function isNightBooked(iso: string, events: BookedRange[]): boolean {
  return events.some((r) => iso >= r.start && iso < r.end);
}

function hasBookedNightBetween(startIso: string, endIso: string, events: BookedRange[]): boolean {
  return events.some((r) => r.start >= startIso && r.start < endIso);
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
  const [selection, setSelection] = useState<{
    stayId: string;
    checkIn: string | null;
    checkOut: string | null;
  }>({ stayId: selectedStayId, checkIn: null, checkOut: null });
  const [hoverState, setHoverState] = useState<{ stayId: string; iso: string | null }>({
    stayId: selectedStayId,
    iso: null,
  });

  const checkIn = selection.stayId === selectedStayId ? selection.checkIn : null;
  const checkOut = selection.stayId === selectedStayId ? selection.checkOut : null;
  const hoverIso = hoverState.stayId === selectedStayId ? hoverState.iso : null;

  const setCheckIn = (val: string | null) =>
    setSelection((prev) => ({
      stayId: selectedStayId,
      checkIn: val,
      checkOut: prev.stayId === selectedStayId ? prev.checkOut : null,
    }));
  const setCheckOut = (val: string | null) =>
    setSelection((prev) => ({
      stayId: selectedStayId,
      checkIn: prev.stayId === selectedStayId ? prev.checkIn : null,
      checkOut: val,
    }));
  const setHoverIso = (val: string | null) => setHoverState({ stayId: selectedStayId, iso: val });

  const [eventsByStay, setEventsByStay] = useState<
    Record<string, { events: BookedRange[]; configured: boolean }>
  >({});

  // Fetch iCal availability whenever the selected stay changes (cached in state per stay)
  useEffect(() => {
    if (!selectedStay) return;
    if (eventsByStay[selectedStay.id]) return;

    let cancelled = false;

    fetch(`/api/stays/availability?stayId=${encodeURIComponent(selectedStay.id)}`)
      .then((res) => res.json())
      .then((data: { events?: BookedRange[]; configured?: boolean }) => {
        if (cancelled) return;
        setEventsByStay((prev) => ({
          ...prev,
          [selectedStay.id]: {
            events: Array.isArray(data.events) ? data.events : [],
            configured: Boolean(data.configured),
          },
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setEventsByStay((prev) => ({
          ...prev,
          [selectedStay.id]: { events: [], configured: false },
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

  const handleDayClick = (iso: string, disabled: boolean) => {
    if (disabled) return;

    // Starting a fresh selection
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut(null);
      setHoverIso(null);
      return;
    }

    // Clicking a date on or before checkIn restarts checkIn
    if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut(null);
      return;
    }

    // Enforce hard stop: cannot span across a booked night
    if (hasBookedNightBetween(checkIn, iso, bookedEvents)) {
      setCheckIn(iso);
      setCheckOut(null);
      return;
    }

    setCheckOut(iso);
    setHoverIso(null);
  };

  const nights = checkIn && checkOut ? diffNights(checkIn, checkOut) : 0;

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

    // Preview end date when hovering during check-out selection
    const previewEnd =
      checkIn && !checkOut && hoverIso && hoverIso > checkIn && !hasBookedNightBetween(checkIn, hoverIso, bookedEvents)
        ? hoverIso
        : null;
    const activeEnd = checkOut ?? previewEnd;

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

        {/* Day Grid */}
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-10 sm:h-10" aria-hidden="true" />;
            }

            const { iso, day } = cell;
            const isPast = iso < todayIso;
            const isBooked = isNightBooked(iso, bookedEvents);
            const isPickingCheckout = Boolean(checkIn && !checkOut);
            const crossesBooked =
              isPickingCheckout && checkIn && iso > checkIn && hasBookedNightBetween(checkIn, iso, bookedEvents);

            // In check-out mode, the check-in day of a *future* booking IS selectable as check-out
            // unless it's past or crosses an earlier booked night.
            const isDisabled =
              isPast ||
              (isPickingCheckout
                ? iso <= (checkIn ?? "")
                  ? isBooked
                  : Boolean(crossesBooked)
                : isBooked);

            const isStart = iso === checkIn;
            const isEnd = iso === checkOut;
            const isEndpoint = isStart || isEnd;
            const isInRange = Boolean(checkIn && activeEnd && iso > checkIn && iso < activeEnd);
            const isPreviewEnd = Boolean(previewEnd && iso === previewEnd);
            const isToday = iso === todayIso;

            return (
              <div
                key={iso}
                className={`relative flex items-center justify-center h-10 ${
                  isInRange ? "bg-soft-beige" : ""
                } ${
                  isStart && activeEnd ? "bg-gradient-to-r from-transparent via-soft-beige/50 to-soft-beige rounded-l-full" : ""
                } ${
                  (isEnd || isPreviewEnd) && checkIn ? "bg-gradient-to-l from-transparent via-soft-beige/50 to-soft-beige rounded-r-full" : ""
                }`}
              >
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleDayClick(iso, isDisabled)}
                  onMouseEnter={() => {
                    if (isPickingCheckout && !isDisabled) setHoverIso(iso);
                  }}
                  onMouseLeave={() => {
                    if (hoverIso === iso) setHoverIso(null);
                  }}
                  aria-label={`${formatShortDate(iso)}${isBooked ? ` (${t("legendBooked")})` : ""}`}
                  aria-pressed={isEndpoint}
                  className={`relative z-10 w-9 h-9 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-[13px] tabular-nums transition-colors ${
                    isEndpoint
                      ? "bg-inverted text-inverted-fg font-bold shadow-xs cursor-pointer"
                      : isPreviewEnd
                        ? "bg-inverted/80 text-inverted-fg font-semibold cursor-pointer"
                        : isDisabled
                          ? `text-text-muted/45 cursor-not-allowed ${
                              isBooked ? "line-through decoration-text-muted/60" : ""
                            }`
                          : `text-dark font-medium hover:bg-soft-beige hover:ring-1 hover:ring-border-strong cursor-pointer ${
                              isToday ? "ring-1 ring-airbnb-coral/50 font-semibold" : ""
                            }`
                  }`}
                >
                  {day}
                </button>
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
      <div className="bg-warm-white rounded-3xl p-5 sm:p-8 border border-border shadow-xs">
        {/* Header */}
        <div className="pb-5 border-b border-border/70">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-airbnb-coral">
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t("availabilityTitle")}</span>
            </span>
            {isConfigured && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-success-soft text-success">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>{t("liveCalendarSync")}</span>
              </span>
            )}
            {isLoading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-text-muted" aria-hidden="true" />
            )}
          </div>

          <h3 className="font-serif text-xl sm:text-2xl font-bold text-dark tracking-tight">
            {checkIn && checkOut
              ? `${t("nightsCount", { count: nights })} · ${formatShortDate(checkIn)} – ${formatShortDate(checkOut)}`
              : checkIn
                ? `${t("selectCheckOut")} (${formatShortDate(checkIn)} – ...)`
                : t("selectCheckIn")}
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            {t("selectedStayLabel")}{" "}
            <span className="font-semibold text-dark">
              {selectedStay.name} ({selectedStay.bhkLabel})
            </span>
          </p>
        </div>

        {/* Month Navigation Header (Month title centered between < and > on mobile) */}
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

          <div className="flex items-center justify-center gap-2 min-w-0">
            <h4 className="md:hidden font-serif text-base font-bold text-dark truncate">
              {formatMonthYear(baseMonth)}
            </h4>
            {(checkIn || checkOut) && (
              <button
                type="button"
                onClick={() => {
                  setCheckIn(null);
                  setCheckOut(null);
                  setHoverIso(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-text-secondary hover:text-dark hover:bg-soft-beige transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">{t("clearDates")}</span>
              </button>
            )}
          </div>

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
        <div className="mt-5 pt-4 border-t border-border/70 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-text-secondary">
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
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-inverted inline-block" aria-hidden="true" />
            <span>{t("legendSelected")}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
