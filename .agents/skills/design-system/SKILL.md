---
name: design-system
description: CampusLife 360 visual tokens, typography, motion rules, and WCAG AA accessibility checklist. Use before building or styling any UI component or page.
---

# CampusLife 360 Design System

## Color & Surface Tokens (`web/src/app/globals.css`)
- **Dark Mode (Default):** Base Deep Ink-Navy `#0B1120`, Card `#121B2E`, Soft Glass `rgba(18, 27, 46, 0.72)`, Primary Accent Electric Lime `#B8F227` (ALWAYS pair with dark ink `#0B1120` text for >= 4.5:1 contrast).
- **Light Mode:** Base `#F6F8FB`, Card `#FFFFFF`, Primary Accent Lime-Ink `#4D7C0F` (white text) or `#D9F99D` tint with `#1A2E05` text.
- **Semantic Status:** Soft Mint `#34D399` (Safe), Warm Amber `#FBBF24` (Watch), Warm Coral `#FB7185` (Danger / Risk Flag).
- **Banned:** Generic purple-gradient AI aesthetics, neon clutter, color-only status indicators.

## Typography
- Headings & hero numbers: `Space Grotesk` (`font-display`) with `tabular-nums` on numbers.
- Body & UI controls: `Inter` (`font-sans`). Minimum 16px body text on mobile.

## Layout, Motion & Accessibility
- Mobile-first PWA: Bottom tab bar on mobile (`360px+`, `>= 44x44px` touch targets), collapsible sidebar on desktop (`1024px–1440px+`), Bento grid cards.
- Wrap motion in `<MotionConfig reducedMotion="user">`.
- Every status indicator pairs color with an icon and text label (Safe / Watch / Danger).
- Every icon-only button has `aria-label` and visible `focus-visible` ring.
