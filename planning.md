---
name: Diary App Plan
overview: Plan for a mobile-first PWA diary app that stores local data, tracks daily binary activities and sliders, and generates correlation-based guidance.
todos:
  - id: bootstrap-app
    content: Scaffold Vite React+TS app with PWA support
    status: pending
  - id: core-data
    content: Implement types, localStorage layer, seed defaults
    status: pending
  - id: ui-pages
    content: Build DailyEntry, Insights, Settings pages
    status: pending
  - id: correlations
    content: Add Pearson correlation + guidance copy
    status: pending
  - id: theme-a11y
    content: Apply mindfulness theme and accessibility polish
    status: pending
isProject: false
---

# Diary App Plan

## Scope and goals

- Build a browser-based, mobile-first diary that stores data in `localStorage`, supports offline usage via PWA, and provides correlation insights with configurable thresholds.
- Keep UI concise, accessible, and calming with a mindfulness-inspired theme.

## Proposed stack

- React + Vite (fast dev/build, good PWA support)
- TypeScript for safety
- Chakra UI for accessible, consistent components with a custom calming theme
- PWA via Vite PWA plugin

## Key screens and flows

- **Daily entry**: toggle list of activities, sliders for mood/sleep/mindfulness/energy, save action, and “today” summary.
- **Insights**: correlation table and short guidance sentences when |r| meets threshold and min sample size.
- **Settings**: manage activity list (add/remove), set correlation threshold and minimum samples, export/import JSON.

## Data model (local storage)

- `activities`: list of activity definitions (id, label, isActive)
- `entries`: per-day record keyed by date (YYYY-MM-DD) storing boolean toggles and slider values
- `settings`: correlation threshold, min sample size, slider scale (fixed 1–10), theme preference

## Correlation logic

- Pearson correlation between each activity (0/1) and each metric (1–10)
- Exclude pairs with < min sample size; show a neutral “not enough data” state
- Guidance copy for strong positive or negative correlation based on threshold

## PWA features

- Offline caching of app shell and assets
- App manifest, icons, install prompt, and offline fallback

## Accessibility and UX

- Chakra UI accessibility defaults, large touch targets, proper labels, visible focus styles, and slider step markers
- Calm theme with high contrast text and reduced motion friendly defaults

## Implementation outline (initial files)

- App shell and routing: [`src/main.tsx`](src/main.tsx), [`src/App.tsx`](src/App.tsx)
- Storage and data types: [`src/lib/storage.ts`](src/lib/storage.ts), [`src/lib/types.ts`](src/lib/types.ts)
- Correlation helpers: [`src/lib/correlation.ts`](src/lib/correlation.ts)
- UI pages and components: [`src/pages/DailyEntry.tsx`](src/pages/DailyEntry.tsx), [`src/pages/Insights.tsx`](src/pages/Insights.tsx), [`src/pages/Settings.tsx`](src/pages/Settings.tsx), [`src/components/`](src/components/)
- Theme tokens and layout: [`src/theme.ts`](src/theme.ts), [`src/styles/global.css`](src/styles/global.css)
- PWA config: [`vite.config.ts`](vite.config.ts), [`public/manifest.webmanifest`](public/manifest.webmanifest)

## Data flow diagram

```mermaid
flowchart TD
  User --> DailyEntry
  DailyEntry --> Storage
  Settings --> Storage
  Storage --> Insights
  Insights --> Guidance
```

## Validation and testing

- Manual: mobile layout, offline mode, install prompt, saving/loading entries
- Unit: correlation function edge cases (no variance, too few samples)

## Open assumptions

- Use fixed 1–10 sliders for all metrics
- Activity list is user-editable in Settings
- Some default activities and entries present
