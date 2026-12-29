import type { ReactNode } from "react";

export interface FloatingBottomBarProps {
  children: ReactNode;
  /** Max width container class, e.g. "max-w-3xl" or "max-w-2xl". */
  maxWidthClass?: string;
  /** Docks flush to the bottom edge on mobile when an expandable sheet is open. */
  expanded?: boolean;
  /** Compact pill padding when idle or empty. */
  compact?: boolean;
  /** Additional classes on the inner floating card surface. */
  cardClassName?: string;
}

/**
 * Shared sticky floating bottom bar used across order/concierge pages.
 * Uses `sticky bottom-0` + `mt-auto` so iOS Safari never clips it below dynamic toolbars.
 */
export default function FloatingBottomBar({
  children,
  maxWidthClass = "max-w-3xl",
  expanded = false,
  compact = false,
  cardClassName = "",
}: FloatingBottomBarProps) {
  const outerPadding = expanded
    ? "px-0 sm:px-4 pt-3 pb-0 sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    : "px-3 sm:px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]";

  const surfaceLayout = compact
    ? "rounded-3xl px-3.5 py-2.5 sm:px-4 sm:py-3 gap-0"
    : expanded
      ? "rounded-t-3xl rounded-b-none sm:rounded-3xl p-3.5 sm:p-4 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-4 gap-2.5 sm:gap-3 max-h-[80dvh]"
      : "rounded-3xl p-3.5 sm:p-4 gap-2.5";

  return (
    <div className={`sticky bottom-0 left-0 right-0 z-50 mt-auto pointer-events-none ${outerPadding}`}>
      <div className={`${maxWidthClass} mx-auto pointer-events-auto`}>
        <div
          className={`bg-warm-white/95 backdrop-blur-sm border border-border-strong shadow-[0_-8px_28px_rgba(0,0,0,0.10)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.45)] transition-[padding,border-radius,box-shadow] duration-200 ease-[var(--ease-out)] flex flex-col ${surfaceLayout} ${cardClassName}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
