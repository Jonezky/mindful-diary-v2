# Analytics Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add privacy-friendly analytics to Mindful Diary using Umami (self-hosted on Vercel + Neon PostgreSQL). Track page visits, entry saves, view navigation, notes usage, and PWA install/update events — without capturing any diary content or personal data.

**Architecture:** Umami is deployed as a separate Vercel project connected to a Neon free-tier PostgreSQL database. The diary app embeds a single `<script>` tag in `index.html` that loads Umami's tracker. A thin `src/lib/analytics.ts` wrapper exposes a `track()` function used at four call sites across `App.tsx`, `DailyEntry.tsx`, `PWAInstallPrompt.tsx`, and `PWAUpdatePrompt.tsx`. No new npm packages required.

**Tech Stack:** React 19, TypeScript, Umami (external, loaded via script tag), Neon PostgreSQL (external)

**Privacy stance:** No cookies, no consent banner needed, GDPR-compliant by default. No metric values, activity names, or note content is ever sent.

---

## Pre-requisite: Manual Infrastructure Setup

These steps must be completed by the developer before any code changes. They cannot be automated.

### Step 1 — Create Neon database

1. Sign up at https://neon.tech (free tier)
2. Create a new project (any name, e.g. `mindful-diary-analytics`)
3. Copy the **connection string** — it looks like:
   `postgresql://user:password@host.neon.tech/dbname?sslmode=require`

### Step 2 — Deploy Umami to Vercel

1. Go to https://github.com/umami-software/umami and click **Fork** (top right) to fork it to your GitHub account
2. Go to https://vercel.com/new and click **"Import Git Repository"**, then select your forked `umami` repo
3. Under **Environment Variables**, add:
   - `DATABASE_URL` → the Neon connection string from Step 1
   - `APP_SECRET` → any random string (e.g. `mindful-diary-analytics-secret-2026`)
4. Click **Deploy**. Vercel builds Umami and runs the database migration automatically on first deploy.
5. Once complete, Umami is live at a URL like `umami-fork.vercel.app`

### Step 3 — Configure Umami dashboard

1. Open `https://your-umami-url.vercel.app` and log in with:
   - Username: `admin`
   - Password: `umami`
2. **Immediately change the password** in Settings → Profile
3. Go to Settings → Websites → Add Website
   - Name: `Mindful Diary`
   - Domain: your diary app's domain (e.g. `mindful-diary.vercel.app`)
4. Click the website → **Tracking code** tab
5. Note the **Website ID** (a UUID, e.g. `abc12345-...`) and the script URL (e.g. `https://your-umami-url.vercel.app/script.js`)

You will need the Website ID and script URL for Task 1 below.

---

## Task 1: Add Umami script tag to index.html

**Files:**
- Modify: `index.html`

Add the Umami tracking script to the `<head>`. Replace `YOUR_WEBSITE_ID` and `YOUR_UMAMI_URL` with the values from the pre-requisite step.

**Change:** Add this line inside `<head>`, after the existing meta tags:

```html
<script defer src="https://YOUR_UMAMI_URL/script.js" data-website-id="YOUR_WEBSITE_ID"></script>
```

**Note:** Use the actual values from your Umami dashboard. The `defer` attribute ensures it doesn't block page rendering. This single tag gives you automatic tracking of: page loads, unique visitors, geography (country level), device type, browser/OS, and referrer sources.

**Verification:** After deploying, visit your diary app and check the Umami dashboard — you should see a visit appear within a few seconds.

---

## Task 2: Create `src/lib/analytics.ts`

**Files:**
- Create: `src/lib/analytics.ts`

This module is a thin, safe wrapper around `window.umami?.track()`. The optional chaining (`?.`) means if Umami hasn't loaded (ad-blocker, slow network, dev environment) the call silently no-ops — nothing breaks.

**Full file contents:**

```typescript
declare global {
  interface Window {
    umami?: {
      track: (event: string, props?: Record<string, string>) => void
    }
  }
}

export const track = (
  event: string,
  props?: Record<string, string>,
): void => {
  window.umami?.track(event, props)
}
```

**Verification:** TypeScript should compile without errors. The `declare global` block prevents TS errors when accessing `window.umami` elsewhere.

---

## Task 3: Track view navigation in `App.tsx`

**Files:**
- Modify: `src/App.tsx`

Import `track` and fire `view_changed` whenever the user switches tabs. This tells you which parts of the app get the most use.

**Step 1: Add import** at the top of the file, after existing imports:

```typescript
import { track } from './lib/analytics'
```

**Step 2: Update the three nav button `onClick` handlers.** Replace the existing three `onClick` handlers:

```tsx
// Before:
onClick={() => setView('daily')}
onClick={() => setView('insights')}
onClick={() => setView('settings')}

// After:
onClick={() => { setView('daily'); track('view_changed', { view: 'daily' }) }}
onClick={() => { setView('insights'); track('view_changed', { view: 'insights' }) }}
onClick={() => { setView('settings'); track('view_changed', { view: 'settings' }) }}
```

**Verification:** Open the app, click between tabs, check Umami dashboard for `view_changed` events with the correct `view` property.

---

## Task 4: Track entry saves and notes usage in `DailyEntry.tsx`

**Files:**
- Modify: `src/pages/DailyEntry.tsx`

Fire two events on save: `entry_saved` always, and `notes_used` when the notes field contains text. Also fire `entry_date_changed` when the user navigates to a different date.

**Step 1: Add import** at the top of the file, after existing imports:

```typescript
import { track } from '../lib/analytics'
```

**Step 2: Update `handleSave`** — replace the existing function:

```typescript
// Before:
const handleSave = () => {
  onSaveEntry({
    date: selectedDate,
    activities: activityState,
    metrics: metricState,
    notes: notesState,
  })
  setLastSavedTime(
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  )
}

// After:
const handleSave = () => {
  onSaveEntry({
    date: selectedDate,
    activities: activityState,
    metrics: metricState,
    notes: notesState,
  })
  setLastSavedTime(
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  )
  track('entry_saved')
  if (notesState.trim().length > 0) {
    track('notes_used')
  }
}
```

**Step 3: Update the date `Input` onChange handler** in the JSX — replace the existing handler:

```tsx
// Before:
onChange={(event) => setSelectedDate(event.target.value)}

// After:
onChange={(event) => {
  setSelectedDate(event.target.value)
  track('entry_date_changed')
}}
```

**Verification:** Save an entry with notes — check Umami for both `entry_saved` and `notes_used`. Save one without notes — only `entry_saved` should appear.

---

## Task 5: Track PWA install events in `PWAInstallPrompt.tsx`

**Files:**
- Modify: `src/components/PWAInstallPrompt.tsx`

Fire `pwa_install_prompted` when the prompt becomes visible, and `pwa_installed` when the user accepts.

**Step 1: Add import** at the top of the file, after existing imports:

```typescript
import { track } from '../lib/analytics'
```

**Step 2: Track when the prompt is shown.** In `handleBeforeInstallPrompt`, after `setIsVisible(true)`:

```typescript
// Before:
if (shouldShowPrompt(current)) {
  setDeferredPrompt(e as BeforeInstallPromptEvent)
  setIsVisible(true)
}

// After:
if (shouldShowPrompt(current)) {
  setDeferredPrompt(e as BeforeInstallPromptEvent)
  setIsVisible(true)
  track('pwa_install_prompted')
}
```

**Step 3: Track when the user installs.** In `handleInstall`, after `setIsVisible(false)` inside the `accepted` branch:

```typescript
// Before:
if (outcome === 'accepted') {
  setIsInstalled(true)
  setIsVisible(false)
} else {

// After:
if (outcome === 'accepted') {
  setIsInstalled(true)
  setIsVisible(false)
  track('pwa_installed')
} else {
```

**Verification:** On a mobile device or Chrome DevTools mobile emulation, trigger the install prompt and accept it — check Umami for both events.

---

## Task 6: Track PWA update events in `PWAUpdatePrompt.tsx`

**Files:**
- Modify: `src/components/PWAUpdatePrompt.tsx`

Fire `pwa_update_accepted` when the user clicks "Update now".

**Step 1: Add import** at the top of the file, after existing imports:

```typescript
import { track } from '../lib/analytics'
```

**Step 2: Track when the user accepts an update.** In `handleUpdate`, before calling `updateSW`:

```typescript
// Before:
const handleUpdate = async () => {
  if (!updateSW) return
  setIsUpdating(true)
  try {
    await updateSW(true)

// After:
const handleUpdate = async () => {
  if (!updateSW) return
  setIsUpdating(true)
  track('pwa_update_accepted')
  try {
    await updateSW(true)
```

**Verification:** Trigger a service worker update in DevTools (Application → Service Workers → Update) and click "Update now" — check Umami for `pwa_update_accepted`.

---

## Summary of tracked events

| Event | Fired in | Meaning |
|---|---|---|
| *(page load)* | Automatic | Visit, device, geography, referrer |
| `view_changed` | `App.tsx` | Which tab is used (`daily`/`insights`/`settings`) |
| `entry_saved` | `DailyEntry.tsx` | User saved an entry |
| `entry_date_changed` | `DailyEntry.tsx` | User browsed to a past/future date |
| `notes_used` | `DailyEntry.tsx` | Entry saved with non-empty notes |
| `pwa_install_prompted` | `PWAInstallPrompt.tsx` | Install prompt was shown |
| `pwa_installed` | `PWAInstallPrompt.tsx` | User accepted install |
| `pwa_update_accepted` | `PWAUpdatePrompt.tsx` | User accepted an app update |

**No diary content is ever sent.** Metric values, activity names, and note text are intentionally excluded.
