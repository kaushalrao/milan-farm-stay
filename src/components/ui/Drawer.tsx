"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { IconButton } from "./Button";

export type DrawerPlacement = "bottom" | "right" | "left";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  placement?: DrawerPlacement;
  maxWidthClass?: string;
  className?: string;
  children: ReactNode;
}

const PLACEMENT_CONTAINER: Record<DrawerPlacement, string> = {
  bottom: "items-end sm:items-center justify-center p-0 sm:p-4",
  right: "items-stretch justify-end p-0",
  left: "items-stretch justify-start p-0",
};

const PLACEMENT_PANEL: Record<DrawerPlacement, string> = {
  bottom:
    "w-full rounded-t-3xl sm:rounded-3xl max-h-[90dvh] pb-[env(safe-area-inset-bottom)] sm:pb-0",
  right: "w-full h-dvh rounded-none sm:rounded-l-3xl max-h-dvh",
  left: "w-full h-dvh rounded-none sm:rounded-r-3xl max-h-dvh",
};

/**
 * Accessible slide-over Drawer / mobile Bottom Sheet primitive.
 * Provides portal rendering, body scroll lock, focus trap, Escape dismissal, and reduced-motion transitions.
 */
export function Drawer({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  placement = "bottom",
  maxWidthClass = "max-w-lg",
  className = "",
  children,
}: DrawerProps) {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useBodyScrollLock(isOpen);
  useFocusTrap(isOpen && mounted, panelRef);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  const hiddenTransform =
    placement === "bottom"
      ? { y: 40, opacity: 0 }
      : placement === "right"
        ? { x: "100%", opacity: 0.6 }
        : { x: "-100%", opacity: 0.6 };

  const visibleTransform = { x: 0, y: 0, opacity: 1 };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 z-[100] flex overscroll-contain touch-none ${PLACEMENT_CONTAINER[placement]}`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
          />

          <m.div
            ref={panelRef}
            tabIndex={-1}
            initial={shouldReduceMotion ? { opacity: 0 } : hiddenTransform}
            animate={shouldReduceMotion ? { opacity: 1 } : visibleTransform}
            exit={shouldReduceMotion ? { opacity: 0 } : hiddenTransform}
            transition={{
              duration: shouldReduceMotion ? 0.1 : 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`relative z-10 flex flex-col bg-warm-white border border-border shadow-2xl overflow-hidden overscroll-contain touch-auto focus:outline-none ${maxWidthClass} ${PLACEMENT_PANEL[placement]} ${className}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

interface DrawerHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  titleId?: string;
  icon?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  actions?: ReactNode;
  className?: string;
}

export function DrawerHeader({
  title,
  subtitle,
  titleId,
  icon,
  onClose,
  closeLabel = "Close",
  actions,
  className = "",
}: DrawerHeaderProps) {
  return (
    <div
      className={`shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-border bg-warm-white/95 backdrop-blur-md ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icon}
        <div className="min-w-0">
          <h2
            id={titleId}
            className="font-serif text-base sm:text-lg font-semibold text-dark leading-tight truncate"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-text-muted leading-snug mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {actions}
        {onClose && (
          <IconButton
            onClick={onClose}
            aria-label={closeLabel}
            tone="subtle"
            size="md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        )}
      </div>
    </div>
  );
}

export function DrawerBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

export function DrawerFooter({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`shrink-0 border-t border-border bg-warm-white/95 px-4 sm:px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-3.5 ${className}`}
    >
      {children}
    </div>
  );
}

export default Object.assign(Drawer, {
  Header: DrawerHeader,
  Body: DrawerBody,
  Footer: DrawerFooter,
});
