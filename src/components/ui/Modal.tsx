"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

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

export default function Modal({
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

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useBodyScrollLock(isOpen);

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

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const containerAlign =
    align === "bottom-sheet"
      ? "items-end sm:items-center p-0 sm:p-4"
      : "items-center p-4";

  const cardShape =
    align === "bottom-sheet"
      ? "rounded-t-3xl sm:rounded-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6"
      : "rounded-3xl";

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex justify-center bg-black/60 backdrop-blur-xs overscroll-contain touch-none ${containerAlign}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div
        className={`w-full ${maxWidthClass} bg-warm-white border border-border ${cardShape} shadow-2xl relative max-h-[90dvh] overflow-y-auto overscroll-contain touch-auto ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

