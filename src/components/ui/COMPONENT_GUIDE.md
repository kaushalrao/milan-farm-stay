# Milan Farm Stays — React Component & UI Style Guide

This guide defines the shared UI primitives in `src/components/ui/` and the React 19 / Tailwind CSS v4 conventions used across the application.

---

## 1. Design Tokens & Theming (`src/app/globals.css`)

- **Always use semantic `--app-*` Tailwind tokens** (`bg-warm-white`, `bg-cream`, `bg-control`, `text-dark`, `text-text-secondary`, `text-text-muted`, `border-border`, `bg-whatsapp`, `bg-accent-solid`, `bg-inverted`) instead of hardcoded hex colors.
- **Light & Dark Mode Parity:** Every token automatically adapts between *Warm Limestone Paper* (light) and *Warm Forest Obsidian* (dark). Verify contrast (`>= 4.5:1` for text, `>= 3:1` for UI/icons) in both themes.

---

## 2. Buttons & CTAs (`src/components/ui/Button.tsx`)

Follow **semantic HTML**: use `<Button>` (`<button>`) for in-page actions/form submissions and `<ButtonLink>` (`<Link>` or `<a>`) for navigation, `tel:`, or WhatsApp URLs. Never use a clickable `<div>` for a button.

| Variant | Use Case |
| --- | --- |
| `primary` | Main brand action (`bg-accent-solid`, e.g., Book Entry, Order Now) |
| `whatsapp` | WhatsApp order/inquiry conversion (`bg-whatsapp`) |
| `secondary` | Elevated neutral action (`bg-control` + `border-control-border`, e.g., Maps, Copy Link) |
| `dark` | High-contrast inverted CTA (`bg-inverted text-inverted-fg`) |
| `forest` | Nature / estate-themed primary action (`bg-forest-solid`) |
| `coffee` | Coffee estate primary action (`bg-coffee-solid`) |
| `danger` | Destructive confirmation (e.g., Clear Cart) |
| `ghost` | Low-emphasis inline or toolbar action |

### Icon Buttons (`IconButton` / `IconLink`)
- **Required `aria-label`:** TypeScript enforces `aria-label` on every `IconButton` and `IconLink`.
- **Touch Target Minimum (`44×44px`):** `size="md"` renders `w-11 h-11`; `size="sm"` renders `w-9 h-9` visually with `after:-inset-1` to preserve a `44×44px` hit area.
- **Decorative Icons:** Always pass `aria-hidden="true"` on icons placed inside buttons alongside visible text.

---

## 3. Modals vs. Drawers (`Modal.tsx` & `Drawer.tsx`)

| Primitive | When to Use |
| --- | --- |
| `Modal` (`src/components/ui/Modal.tsx`) | Focused confirmations, share sheets, compact forms (`align="center"` or `align="bottom-sheet"`). |
| `Drawer` (`src/components/ui/Drawer.tsx`) | Scrollable multi-item sheets, live advisories, or slide-over panels (`placement="bottom" \| "right" \| "left"`). |

### Accessibility Contract (Built Into Both)
- Rendered via `createPortal(..., document.body)` to avoid `backdrop-blur` containing-block issues.
- **Focus Trap & Restoration:** `useFocusTrap` keeps `Tab` / `Shift+Tab` inside the dialog and restores focus to the trigger element on close.
- **Scroll Lock & Escape:** `useBodyScrollLock` prevents background scrolling; `Escape` closes the dialog.
- **Compound Slots:** Prefer `<Modal.Header>`, `<Modal.Body>`, `<Modal.Footer>` (or `<Drawer.Header>`, `<Drawer.Body>`, `<Drawer.Footer>`) so spacing, typography, and the `44×44px` close button stay consistent.

---

## 4. Motion & 6-Locale i18n Rules

- **Reduced Motion:** `MotionProvider` sets `<MotionConfig reducedMotion="user">`. For custom transforms or CSS animations, check `useReducedMotion()` or add `motion-reduce:animate-none`.
- **6-Locale Parity:** Every visible string and `aria-label` must come from `next-intl` (`messages/{en,kn,te,ta,ml,hi}.json`) and respect `SUB_ROUTE_MESSAGE_NAMESPACES` in `src/config/site.ts`.
- **Indic Text Expansion:** Keep primary CTA button labels on a single line (`whitespace-nowrap text-xs sm:text-sm` with compact mobile padding `px-3 sm:px-5`), while using `flex-wrap` on metadata rows and `line-clamp-2` on card titles.
