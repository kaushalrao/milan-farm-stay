# Milan Farm Stays — Workspace Agent Team & Conventions

This workspace is **Milan Farm Stays**, a mobile-first guest concierge & hospitality PWA built with Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS v4, `next-intl` (6 locales: `en`, `kn`, `te`, `ta`, `ml`, `hi`), `@serwist/turbopack`, Leaflet, and Framer Motion.

## Specialist Subagents

For non-trivial tasks in this project, delegate to or coordinate with the specialist subagents registered by this plugin:

- **`mfs-research`** (Codebase & Domain Researcher): Read-only codebase exploration, tracing cross-file call sites, inspecting weather/astronomy/routing utilities, auditing `next-intl` namespace splitting, and surfacing edge cases before implementation.
- **`mfs-ba`** (Business Analyst & Hospitality Product Lead): Requirements, guest journey flows, acceptance criteria, pricing/menu/stay/rental/itinerary data accuracy (`src/data/*`, `src/config/site.ts`), and WhatsApp-first conversion logic.
- **`mfs-ux`** (UX & Hospitality Design Specialist): Mobile-first PWA ergonomics, Warm Limestone Paper design tokens (`src/app/globals.css`), light/dark WCAG AA contrast, Framer Motion micro-interactions, and 6-language text-expansion resilience.
- **`mfs-dev`** (Senior Next.js & PWA Developer): Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `next-intl` namespace splitting (`pickMessages`/`omitMessages`), Serwist service worker (`src/app/sw.ts`), Leaflet maps, Open-Meteo weather/elevation widgets, and `localStorage` persistence.
- **`mfs-qa`** (QA, i18n & Release Engineer): 6-locale translation parity (`messages/*.json`, using the `translation-sync` skill), responsive/offline/link checks, `npm run lint`, and `npm run build` verification.

## Core Project Invariants

- **No backend database**: Guest orders (food, estate coffee), stay inquiries, and rentals route through WhatsApp deep links, `tel:` links, and Google Maps URLs, with `localStorage` keys centralized in `STORAGE_KEYS` (`src/config/site.ts`).
- **6-Language Parity**: Any UI string addition, edit, or removal must be synchronized across all 6 files in `messages/` (`en`, `kn`, `te`, `ta`, `ml`, `hi`) and respect sub-route namespace splitting (`SUB_ROUTE_MESSAGE_NAMESPACES`, `pickMessages`, `omitMessages`).
- **Design Tokens**: Use the semantic `--app-*` CSS variables defined in `src/app/globals.css` rather than hardcoded hex colors so both light and dark modes stay consistent.

