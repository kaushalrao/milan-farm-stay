"use client";

import Link from "next/link";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

export type ButtonVariant =
  | "primary"
  | "whatsapp"
  | "secondary"
  | "dark"
  | "forest"
  | "coffee"
  | "danger"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";
export type ButtonShape = "rounded" | "pill";

const BASE_INTERACTIVE =
  "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,background-color,border-color,box-shadow,opacity] duration-150 ease-[var(--ease-out)] cursor-pointer disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-solid text-white hover:bg-accent-solid-hover shadow-xs focus-visible:outline-airbnb-coral",
  whatsapp:
    "bg-whatsapp text-white hover:bg-whatsapp-hover shadow-sm focus-visible:outline-whatsapp",
  secondary:
    "bg-control text-dark border border-control-border hover:bg-control-hover hover:border-dark/40 shadow-[0_1px_2px_rgba(30,29,26,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] focus-visible:outline-airbnb-coral",
  dark: "bg-inverted text-inverted-fg hover:opacity-90 shadow-xs focus-visible:outline-airbnb-coral",
  forest:
    "bg-forest-solid text-white hover:bg-forest-solid-hover shadow-xs focus-visible:outline-forest-solid",
  coffee:
    "bg-coffee-solid text-coffee-solid-fg hover:bg-coffee-solid-hover shadow-xs focus-visible:outline-coffee",
  danger:
    "bg-danger-solid text-white hover:opacity-90 shadow-xs focus-visible:outline-danger",
  ghost:
    "bg-transparent text-text-secondary hover:text-dark hover:bg-soft-beige focus-visible:outline-airbnb-coral",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3.5 py-1.5 text-xs",
  md: "min-h-[44px] px-4 py-2.5 text-sm",
  lg: "min-h-[48px] px-5 py-3 text-sm sm:text-base",
};

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  rounded: "rounded-xl sm:rounded-2xl",
  pill: "rounded-full",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  shape = "rounded",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return [
    BASE_INTERACTIVE,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    SHAPE_CLASSES[shape],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

/** Semantic `<button>` primitive for in-page actions, form submits, and modal triggers. */
export function Button({
  variant = "primary",
  size = "md",
  shape = "rounded",
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, shape, fullWidth, className })}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  external?: boolean;
}

/** Semantic link styled as a CTA button. Uses Next.js `<Link>` for internal routes and `<a>` for external/tel/mailto links. */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  shape = "rounded",
  fullWidth = false,
  leftIcon,
  rightIcon,
  external,
  className = "",
  children,
  ...props
}: ButtonLinkProps) {
  const classes = buttonClasses({ variant, size, shape, fullWidth, className });
  const isExternal =
    external ??
    (href.startsWith("http") || href.startsWith("tel:") || href.startsWith("mailto:"));

  if (isExternal) {
    const isHttp = href.startsWith("http");
    return (
      <a
        href={href}
        target={props.target ?? (isHttp ? "_blank" : undefined)}
        rel={props.rel ?? (isHttp ? "noopener noreferrer" : undefined)}
        className={classes}
        {...props}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...props}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  );
}

export type IconButtonTone = "subtle" | "control" | "ghost" | "danger";
export type IconButtonSize = "sm" | "md";

const ICON_TONE_CLASSES: Record<IconButtonTone, string> = {
  subtle: "bg-soft-beige text-dark hover:bg-muted",
  control:
    "bg-control text-dark border border-control-border hover:bg-control-hover shadow-xs",
  ghost: "bg-transparent text-text-muted hover:text-dark hover:bg-soft-beige",
  danger: "bg-danger-soft text-danger hover:bg-danger-border/40",
};

const ICON_SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "relative w-9 h-9 after:absolute after:-inset-1 after:content-['']",
  md: "w-11 h-11",
};

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  "aria-label": string;
  tone?: IconButtonTone;
  size?: IconButtonSize;
}

/** Accessible circular icon-only `<button>` with guaranteed >= 44x44px touch target. */
export function IconButton({
  tone = "subtle",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-full shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${ICON_SIZE_CLASSES[size]} ${ICON_TONE_CLASSES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export interface IconLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "aria-label"> {
  href: string;
  "aria-label": string;
  tone?: IconButtonTone;
  size?: IconButtonSize;
}

/** Accessible circular icon-only link with guaranteed >= 44x44px touch target. */
export function IconLink({
  href,
  tone = "subtle",
  size = "md",
  className = "",
  children,
  ...props
}: IconLinkProps) {
  const isHttp = href.startsWith("http");
  return (
    <a
      href={href}
      target={props.target ?? (isHttp ? "_blank" : undefined)}
      rel={props.rel ?? (isHttp ? "noopener noreferrer" : undefined)}
      className={`inline-flex items-center justify-center rounded-full shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-airbnb-coral ${ICON_SIZE_CLASSES[size]} ${ICON_TONE_CLASSES[tone]} ${className}`}
      {...props}
    >
      {children}
    </a>
  );
}
