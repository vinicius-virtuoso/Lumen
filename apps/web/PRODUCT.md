# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary audience of the project: recruiters and developers who evaluate the author's portfolio. They want to understand the product fast, judge the quality of the interface and the engineering, and try it with the demo accounts (public password shown on the login page).
Inside the fictional product, three roles: ADMIN (users, groups, reports), MANAGER (reports, groups, refreshes, audit) and USER (only the reports released to them, directly or through a group). Their job: find and read a report, or control who can see it and keep its data fresh.

## Product Purpose
Lumen is an independent reports portal: people sign in and see only the reports released to them; managers release reports to groups and to individual people, schedule or trigger data refreshes and review an audit trail. It exists as a portfolio piece showing a complete, secure system built from scratch (API, BFF web app, permissions, scheduler, audit, tests, deploy files). Success: a reviewer signs in with a demo account and understands within minutes what it does and that it was built with care.

## Positioning
- Access is the union of group grants and individual grants, enforced in one place, with an audit log.
- Pluggable report provider: a demo provider is active; a Power BI provider is implemented but NOT validated against a real tenant and ships disabled.
- Honest by construction: simulated data is always labelled "simulado"; nothing is claimed that has not been tested.

## Operating Context
Monorepo (pnpm + Turborepo): NestJS API with Drizzle/PostgreSQL, Next.js 16 web app acting as BFF with httpOnly cookies. Local stack on Docker; planned deploy on Neon + Render + Vercel (not done yet). Reviewers open it from the GitHub README (screenshots in docs/screenshots) or a hosted demo.

## Capabilities and Constraints
- Interface and copy in Brazilian Portuguese (pt-BR).
- UI built on beUI components (MIT) vendored under src/components/motion and charts; light theme and dark theme (follows system, toggle in the UI).
- Report viewer is full-screen (thin top bar, menu popover to switch report); the rest of the app uses a sidebar layout.
- Report content today is simulated widgets (KPI, line, bar); Power BI embedding is not rendered.
- Open decision: final product name ("Lumen" is provisional).

## Brand Commitments
Independent identity. Nothing may come from the author's employer: no brand, copy, icons, data, URLs, nor a layout copied from the employer's internal platform. The author supplied that platform only as a taste reference; general ideas (full-screen viewer, soft gradient background) were adopted, its identity was not.

## Evidence on Hand
README.md, docs/screenshots/*.jpg (login, report, permissions, refreshes), seeded demo data and the three demo accounts in apps/api/src/db/seed.ts. No real customers, testimonials or metrics exist; do not invent any.

## Product Principles
1. Show only what a person may see; identical answers for "does not exist" and "not allowed".
2. Never overstate: label simulated data and unvalidated integrations plainly.
3. A reviewer should reach a working, understandable screen in a few clicks.
4. Calm, scannable operating UI over decoration; the reports are the content.
5. Everything the product does for access and data changes leaves an audit trail.

## Accessibility & Inclusion
Target WCAG 2.2 AA: sufficient contrast in both themes, visible focus, keyboard operation, screen-reader names and chart data tables, reduced-motion respected.
