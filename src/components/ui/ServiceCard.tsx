"use client";

import { useState, type ReactNode } from "react";
import { m, AnimatePresence } from "framer-motion";

export type ServiceCardTone = "success" | "warning" | "info" | "coffee" | "default";

const TONE_CLASSES: Record<
  ServiceCardTone,
  {
    border: string;
    watermark: string;
    iconBox: string;
    subtitleIcon: string;
    subtitleText: string;
    mobilePanel: string;
    divider: string;
    detailRowBorder: string;
  }
> = {
  success: {
    border: "border-success-border",
    watermark: "text-success/[0.04]",
    iconBox: "bg-success-soft text-success border border-success-border",
    subtitleIcon: "text-success",
    subtitleText: "text-text-muted",
    mobilePanel: "bg-success-soft border border-success-border",
    divider: "border-success-border",
    detailRowBorder: "border-success-border",
  },
  warning: {
    border: "border-warning-border",
    watermark: "text-warning/[0.04]",
    iconBox: "bg-warning-soft text-warning border border-warning-border",
    subtitleIcon: "text-warning",
    subtitleText: "text-text-muted",
    mobilePanel: "bg-warning-soft border border-warning-border",
    divider: "border-warning-border",
    detailRowBorder: "border-warning-border",
  },
  info: {
    border: "border-info-border",
    watermark: "text-info/[0.04]",
    iconBox: "bg-info-soft text-info border border-info-border",
    subtitleIcon: "text-info",
    subtitleText: "text-text-muted",
    mobilePanel: "bg-info-soft border border-info-border",
    divider: "border-info-border",
    detailRowBorder: "border-info-border",
  },
  coffee: {
    border: "border-coffee-border",
    watermark: "text-coffee/[0.04]",
    iconBox: "bg-coffee-soft text-coffee border border-coffee-border",
    subtitleIcon: "text-coffee",
    subtitleText: "text-coffee",
    mobilePanel: "bg-coffee-soft border border-coffee-border",
    divider: "border-coffee-border",
    detailRowBorder: "border-coffee-border",
  },
  default: {
    border: "border-border",
    watermark: "text-dark/[0.03]",
    iconBox: "bg-soft-beige text-dark border border-border",
    subtitleIcon: "text-airbnb-coral",
    subtitleText: "text-text-muted",
    mobilePanel: "bg-soft-beige/60 border border-border",
    divider: "border-border",
    detailRowBorder: "border-border",
  },
};

export interface ServiceCardDetailItem {
  icon: string;
  label: string;
  value: string;
  valueHighlight?: boolean;
  mobileBadge?: string;
}

interface ServiceCardProps {
  id: string;
  tone?: ServiceCardTone;
  watermarkIcon?: string;
  icon: ReactNode;
  iconContainerClassName?: string;
  title: string;
  subtitleIcon?: string;
  subtitle: string;
  subtitleBadge?: ReactNode;
  headerBadges?: ReactNode;
  details?: ServiceCardDetailItem[];
  mobileContent?: ReactNode;
  expandable?: boolean;
  actions: ReactNode;
  children?: ReactNode;
}

export default function ServiceCard({
  id,
  tone = "default",
  watermarkIcon,
  icon,
  iconContainerClassName,
  title,
  subtitleIcon,
  subtitle,
  subtitleBadge,
  headerBadges,
  details = [],
  mobileContent,
  expandable = true,
  actions,
  children,
}: ServiceCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const styles = TONE_CLASSES[tone];
  const canExpand = expandable && (details.length > 0 || Boolean(mobileContent));

  return (
    <div
      id={id}
      className={`bg-warm-white rounded-2xl md:rounded-3xl p-4 md:p-6 shadow-sm flex flex-col justify-between border ${styles.border} relative overflow-hidden group hover:shadow-md transition-shadow h-full scroll-mt-28`}
    >
      {watermarkIcon && (
        <i
          className={`ph-fill ${watermarkIcon} absolute -right-6 -bottom-6 text-[160px] md:text-[240px] ${styles.watermark} rotate-[-15deg] pointer-events-none transition-transform duration-700 group-hover:scale-110`}
          aria-hidden="true"
        />
      )}

      {/* Header (acts as accordion trigger on mobile when expandable) */}
      <div
        className={`flex flex-row md:flex-col items-center md:items-start gap-3.5 md:gap-4 mb-0 md:mb-4 relative z-10 text-left ${
          canExpand ? "cursor-pointer md:cursor-default" : ""
        }`}
        onClick={canExpand ? () => setIsExpanded((prev) => !prev) : undefined}
      >
        <div
          className={
            iconContainerClassName ||
            `w-12 h-12 md:w-16 md:h-16 ${styles.iconBox} rounded-full flex items-center justify-center text-[22px] md:text-3xl shadow-sm shrink-0`
          }
        >
          {icon}
        </div>

        <div className="flex flex-col flex-1 min-w-0 md:flex-none">
          <h4 className="font-serif text-[17px] md:text-2xl lg:text-xl font-semibold text-dark mb-0.5 md:mb-1 leading-snug md:leading-tight break-words">
            {title}
          </h4>
          <div className="flex items-center gap-1.5 min-w-0">
            {subtitleIcon && (
              <i
                className={`ph-fill ${subtitleIcon} ${styles.subtitleIcon} text-[13px] md:text-base shrink-0`}
                aria-hidden="true"
              />
            )}
            <span
              className={`text-[11px] md:text-sm lg:text-xs font-semibold md:font-medium ${styles.subtitleText} uppercase tracking-wider md:normal-case md:tracking-normal truncate`}
            >
              {subtitle}
            </span>
            {subtitleBadge}
          </div>
          {headerBadges && (
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              {headerBadges}
            </div>
          )}
        </div>

        {canExpand && (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? `Collapse ${title}` : `Expand ${title}`}
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded((prev) => !prev);
            }}
            className="md:hidden shrink-0 pl-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral rounded-full"
          >
            <div
              className={`w-8 h-8 flex items-center justify-center rounded-full bg-soft-beige text-dark transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            >
              <i className="ph-bold ph-caret-down text-[13px]" />
            </div>
          </button>
        )}
      </div>

      {/* Desktop Details (Always Visible) */}
      {details.length > 0 && (
        <div className="hidden md:flex flex-col flex-1 relative z-10 overflow-hidden mt-4">
          <div className="flex flex-col gap-3 mb-6">
            {details.map((item) => (
              <div key={item.label} className="flex items-start gap-3 text-dark">
                <i
                  className={`ph-fill ${item.icon} text-text-muted text-xl mt-0.5 shrink-0`}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span
                    className={`text-[13px] font-medium leading-tight ${
                      item.valueHighlight ? "text-success" : "text-text-muted"
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Details: Expandable accordion OR always visible when expandable={false} */}
      {canExpand ? (
        <div className="md:hidden">
          <AnimatePresence initial={false}>
            {isExpanded && (
              <m.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                className="relative z-10 overflow-hidden w-full"
              >
                <div className="pt-3">
                {mobileContent || (
                  <div className={`${styles.mobilePanel} p-3.5 rounded-xl mb-1 backdrop-blur-sm`}>
                    <ul className="space-y-2.5">
                      {details.map((item, idx) => {
                        const isLast = idx === details.length - 1;
                        return (
                          <li
                            key={item.label}
                            className={`flex justify-between items-center gap-2 text-dark ${
                              isLast ? "" : `border-b ${styles.detailRowBorder} pb-2.5`
                            }`}
                          >
                            <span className="flex items-center gap-2 text-xs sm:text-sm font-medium min-w-0">
                              <i
                                className={`ph-fill ${item.icon} ${styles.subtitleIcon} text-base shrink-0`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            <span
                              className={`text-[10px] bg-warm-white px-2 py-0.5 rounded-md shadow-sm border border-border shrink-0 ${
                                item.valueHighlight
                                  ? "text-success font-semibold uppercase tracking-wide"
                                  : "text-text-secondary font-medium"
                              }`}
                            >
                              {item.mobileBadge || item.value}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      ) : details.length > 0 ? (
        <div className="md:hidden mt-3 relative z-10 w-full">
          <div className={`${styles.mobilePanel} p-3 rounded-xl backdrop-blur-sm`}>
            <ul className="space-y-2">
              {details.map((item, idx) => {
                const isLast = idx === details.length - 1;
                return (
                  <li
                    key={item.label}
                    className={`flex justify-between items-center gap-2 text-dark ${
                      isLast ? "" : `border-b ${styles.detailRowBorder} pb-2`
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-medium min-w-0">
                      <i
                        className={`ph-fill ${item.icon} ${styles.subtitleIcon} text-base shrink-0`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`text-[10.5px] bg-warm-white px-2 py-0.5 rounded-md shadow-2xs border border-border shrink-0 ${
                        item.valueHighlight
                          ? "text-success font-semibold uppercase tracking-wide"
                          : "text-text-secondary font-medium"
                      }`}
                    >
                      {item.mobileBadge || item.value}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Action Footer */}
      <div
        className={`mt-3.5 md:mt-auto pt-3 md:pt-0 border-t ${styles.divider} md:border-t-0 relative z-10 w-full`}
      >
        {actions}
      </div>

      {children}
    </div>
  );
}

