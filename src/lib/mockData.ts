import type { Activity, Entry, MetricKey } from './types'

/** Default activities used by mock entries. Match storage DEFAULT_ACTIVITIES. */
export const MOCK_ACTIVITIES: Activity[] = [
  { id: 'exercise', label: 'Exercise', isActive: true },
  { id: 'meditation', label: 'Meditated', isActive: true },
  { id: 'outdoors', label: 'Time outdoors', isActive: true },
  { id: 'social', label: 'Social time', isActive: true },
  { id: 'reading', label: 'Reading', isActive: true },
]

const ids = {
  exercise: 'exercise',
  meditation: 'meditation',
  outdoors: 'outdoors',
  social: 'social',
  reading: 'reading',
} as const

type Row = {
  date: string
  exercise: boolean
  meditation: boolean
  outdoors: boolean
  social: boolean
  reading: boolean
  mood: number
  sleep: number
  mindfulness: number
  energy: number
}

/**
 * 20 consecutive days (Jan 1–20 2025) designed to produce a mix of confirmed
 * and emerging correlations under the current MIN_DISPLAY_R = 0.35 rules.
 *
 * With n = 20 the significance threshold sits at |r| ≈ 0.44, so correlations
 * in the 0.35–0.44 window appear as *emerging* rather than confirmed.
 *
 * Confirmed signals (p < 0.05, |r| ≥ 0.35):
 *   - Meditation → Sleep        (same-day,  r ≈ +0.96)
 *   - Outdoors   → Mood         (same-day,  r ≈ +0.91)
 *   - Outdoors   → Mindfulness  (same-day,  r ≈ +0.91)
 *   - Exercise   → Energy       (same-day,  r ≈ −0.45  — exercise tires you out that day)
 *   - Exercise   → Energy       (next-day,  r ≈ +0.98  — you bounce back tomorrow)
 *   - Reading    → Mood / Sleep / Mindfulness (negative, confounded with not-meditating days)
 *   - Mood ↔ Mindfulness        (same-day,  r ≈ +0.91)
 *
 * Emerging signal (|r| ≥ 0.35 but p > 0.05, needs ≤ 30 more entries):
 *   - Reading → Energy          (same-day,  r ≈ +0.40,  ~5 more entries needed)
 *
 * Activity balance: each activity has ≥ 7 yes and ≥ 7 no days so all
 * correlations pass the MIN_ACTIVITY_COUNT = 5 threshold.
 */
const MOCK_ROWS: Row[] = [
  // --- Jan 1-10 ---
  { date: '2025-01-01', exercise: true,  meditation: true,  outdoors: true,  social: false, reading: false, mood: 8, sleep: 8, mindfulness: 8, energy: 6 },
  { date: '2025-01-02', exercise: false, meditation: false, outdoors: false, social: true,  reading: true,  mood: 4, sleep: 3, mindfulness: 3, energy: 8 },
  { date: '2025-01-03', exercise: true,  meditation: true,  outdoors: false, social: false, reading: false, mood: 5, sleep: 8, mindfulness: 5, energy: 4 },
  { date: '2025-01-04', exercise: false, meditation: false, outdoors: true,  social: false, reading: true,  mood: 7, sleep: 4, mindfulness: 7, energy: 8 },
  { date: '2025-01-05', exercise: false, meditation: true,  outdoors: true,  social: true,  reading: false, mood: 8, sleep: 8, mindfulness: 7, energy: 4 },
  { date: '2025-01-06', exercise: true,  meditation: false, outdoors: false, social: false, reading: true,  mood: 4, sleep: 3, mindfulness: 4, energy: 4 },
  { date: '2025-01-07', exercise: false, meditation: true,  outdoors: true,  social: false, reading: false, mood: 8, sleep: 9, mindfulness: 8, energy: 8 },
  { date: '2025-01-08', exercise: true,  meditation: false, outdoors: false, social: true,  reading: false, mood: 5, sleep: 4, mindfulness: 4, energy: 5 },
  { date: '2025-01-09', exercise: true,  meditation: true,  outdoors: false, social: false, reading: true,  mood: 4, sleep: 7, mindfulness: 5, energy: 8 },
  { date: '2025-01-10', exercise: false, meditation: false, outdoors: true,  social: true,  reading: false, mood: 7, sleep: 5, mindfulness: 6, energy: 8 },
  // --- Jan 11-20 ---
  { date: '2025-01-11', exercise: true,  meditation: true,  outdoors: true,  social: false, reading: false, mood: 9, sleep: 8, mindfulness: 9, energy: 4 },
  { date: '2025-01-12', exercise: false, meditation: false, outdoors: false, social: true,  reading: true,  mood: 4, sleep: 3, mindfulness: 3, energy: 8 },
  { date: '2025-01-13', exercise: false, meditation: true,  outdoors: false, social: false, reading: false, mood: 4, sleep: 7, mindfulness: 4, energy: 4 },
  { date: '2025-01-14', exercise: true,  meditation: false, outdoors: true,  social: false, reading: false, mood: 8, sleep: 4, mindfulness: 7, energy: 5 },
  { date: '2025-01-15', exercise: true,  meditation: true,  outdoors: false, social: true,  reading: false, mood: 7, sleep: 8, mindfulness: 4, energy: 8 },
  { date: '2025-01-16', exercise: false, meditation: false, outdoors: true,  social: false, reading: true,  mood: 7, sleep: 3, mindfulness: 6, energy: 7 },
  { date: '2025-01-17', exercise: true,  meditation: true,  outdoors: true,  social: false, reading: false, mood: 8, sleep: 9, mindfulness: 8, energy: 4 },
  { date: '2025-01-18', exercise: false, meditation: false, outdoors: false, social: false, reading: true,  mood: 4, sleep: 4, mindfulness: 4, energy: 8 },
  { date: '2025-01-19', exercise: false, meditation: true,  outdoors: true,  social: false, reading: false, mood: 8, sleep: 8, mindfulness: 8, energy: 5 },
  { date: '2025-01-20', exercise: true,  meditation: false, outdoors: false, social: true,  reading: true,  mood: 4, sleep: 3, mindfulness: 3, energy: 4 },
]

function rowToEntry(row: Row): Entry {
  const activities: Record<string, boolean> = {
    [ids.exercise]: row.exercise,
    [ids.meditation]: row.meditation,
    [ids.outdoors]: row.outdoors,
    [ids.social]: row.social,
    [ids.reading]: row.reading,
  }
  const metrics: Record<MetricKey, number> = {
    mood: row.mood,
    sleep: row.sleep,
    mindfulness: row.mindfulness,
    energy: row.energy,
  }
  return { date: row.date, activities, metrics }
}

/** Mock entries keyed by date, for testing Insights. */
export function getMockEntries(): Record<string, Entry> {
  return MOCK_ROWS.reduce<Record<string, Entry>>((acc, row) => {
    acc[row.date] = rowToEntry(row)
    return acc
  }, {})
}
