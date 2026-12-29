"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { IconButton } from "./Button";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  align?: "center" | "bottom-sheet";
  maxWidthClass?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Accessible dialog Modal primitive with portal rendering, body scroll lock,
 * keyboard focus trap, Escape dismissal, and compound Header/Body/Footer slots.
 */
function ModalRoot({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  align = "center",
  maxWidthClass = "max-w-md",
  className = "p-5 sm:p-6",
  children,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useBodyScrollLock(isOpen);
  useFocusTrap(isOpen && mounted, dialogRef);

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

  const containerAlign =
    align === "bottom-sheet"
      ? "items-end sm:items-center p-0 sm:p-4"
      : "items-center p-4";

  const cardShape =
    align === "bottom-sheet"
      ? "rounded-t-3xl sm:rounded-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6"
      : "rounded-3xl";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 z-[100] flex justify-center overscroll-contain touch-none ${containerAlign}`}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
          />
          <m.div
            ref={dialogRef}
            tabIndex={-1}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, scale: 0.96, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }
            }
            transition={{
              duration: shouldReduceMotion ? 0 : 0.18,
              ease: [0.23, 1, 0.32, 1],
            }}
            className={`relative z-10 w-full ${maxWidthClass} bg-warm-white border border-border ${cardShape} shadow-2xl max-h-[90dvh] overflow-y-auto overscroll-contain touch-auto focus:outline-none ${className}`}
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

interface ModalHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  titleId?: string;
  icon?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
}

export function ModalHeader({
  title,
  subtitle,
  titleId,
  icon,
  onClose,
  closeLabel = "Close",
  className = "",
}: ModalHeaderProps) {
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        {icon}
        <div className="min-w-0">
          <h3
            id={titleId}
            className="font-serif text-lg sm:text-xl font-semibold text-dark leading-tight"
          >
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs sm:text-sm text-text-muted mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {onClose && (
        <IconButton
          onClick={onClose}
          aria-label={closeLabel}
          tone="subtle"
          size="md"
          className="-mt-1 -mr-1"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

export function ModalBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`mt-4 ${className}`}>{children}</div>;
}

export function ModalFooter({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mt-5 flex flex-col sm:flex-row gap-2.5 ${className}`}>
      {children}
    </div>
  );
}

const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
});

export default Modal;
