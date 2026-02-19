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
 * 20 days of mock entries designed to produce:
 * - Positive: Meditation ↔ sleep, Exercise ↔ energy, Outdoors ↔ mood
 * - Negative: Reading ↔ sleep (e.g. stayed up late reading)
 */
const MOCK_ROWS: Row[] = [
  { date: '2025-01-01', exercise: true, meditation: true, outdoors: true, social: false, reading: false, mood: 8, sleep: 8, mindfulness: 8, energy: 8 },
  { date: '2025-01-02', exercise: false, meditation: false, outdoors: false, social: true, reading: true, mood: 4, sleep: 4, mindfulness: 5, energy: 4 },
  { date: '2025-01-03', exercise: true, meditation: true, outdoors: false, social: false, reading: false, mood: 6, sleep: 8, mindfulness: 7, energy: 7 },
  { date: '2025-01-04', exercise: false, meditation: false, outdoors: true, social: true, reading: false, mood: 7, sleep: 6, mindfulness: 5, energy: 5 },
  { date: '2025-01-05', exercise: true, meditation: true, outdoors: true, social: false, reading: true, mood: 7, sleep: 5, mindfulness: 6, energy: 7 },
  { date: '2025-01-06', exercise: false, meditation: false, outdoors: false, social: false, reading: true, mood: 4, sleep: 4, mindfulness: 5, energy: 4 },
  { date: '2025-01-07', exercise: true, meditation: true, outdoors: true, social: true, reading: false, mood: 9, sleep: 9, mindfulness: 8, energy: 8 },
  { date: '2025-01-08', exercise: false, meditation: false, outdoors: false, social: true, reading: true, mood: 5, sleep: 4, mindfulness: 4, energy: 5 },
  { date: '2025-01-09', exercise: true, meditation: true, outdoors: false, social: false, reading: false, mood: 6, sleep: 7, mindfulness: 7, energy: 7 },
  { date: '2025-01-10', exercise: false, meditation: false, outdoors: true, social: false, reading: true, mood: 6, sleep: 4, mindfulness: 5, energy: 5 },
  { date: '2025-01-11', exercise: true, meditation: true, outdoors: true, social: false, reading: false, mood: 8, sleep: 8, mindfulness: 8, energy: 9 },
  { date: '2025-01-12', exercise: false, meditation: false, outdoors: false, social: true, reading: true, mood: 5, sleep: 3, mindfulness: 5, energy: 4 },
  { date: '2025-01-13', exercise: true, meditation: true, outdoors: true, social: true, reading: false, mood: 9, sleep: 8, mindfulness: 9, energy: 8 },
  { date: '2025-01-14', exercise: false, meditation: false, outdoors: false, social: false, reading: true, mood: 5, sleep: 4, mindfulness: 5, energy: 5 },
  { date: '2025-01-15', exercise: true, meditation: true, outdoors: false, social: false, reading: false, mood: 7, sleep: 7, mindfulness: 7, energy: 8 },
  { date: '2025-01-16', exercise: false, meditation: false, outdoors: true, social: true, reading: true, mood: 6, sleep: 4, mindfulness: 5, energy: 5 },
  { date: '2025-01-17', exercise: true, meditation: true, outdoors: true, social: false, reading: false, mood: 8, sleep: 9, mindfulness: 8, energy: 8 },
  { date: '2025-01-18', exercise: false, meditation: false, outdoors: false, social: true, reading: true, mood: 4, sleep: 3, mindfulness: 4, energy: 4 },
  { date: '2025-01-19', exercise: true, meditation: true, outdoors: true, social: false, reading: false, mood: 8, sleep: 8, mindfulness: 8, energy: 9 },
  { date: '2025-01-20', exercise: false, meditation: false, outdoors: false, social: false, reading: true, mood: 5, sleep: 4, mindfulness: 5, energy: 4 },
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
