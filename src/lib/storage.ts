import type { Activity, Entry, Settings } from './types'

const STORAGE_KEYS = {
  activities: 'mindfulDiary.activities',
  entries: 'mindfulDiary.entries',
  settings: 'mindfulDiary.settings',
}

const DEFAULT_ACTIVITIES: Activity[] = [
  { id: 'exercise', label: 'Exercise', isActive: true },
  { id: 'meditation', label: 'Meditated', isActive: true },
  { id: 'outdoors', label: 'Time outdoors', isActive: true },
  { id: 'social', label: 'Social time', isActive: true },
  { id: 'reading', label: 'Reading', isActive: true },
]

const DEFAULT_SETTINGS: Settings = {
  correlationThreshold: 0.35,
  minSampleSize: 5,
}

const readJson = <T,>(key: string): T | null => {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export const saveActivities = (activities: Activity[]) => {
  localStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(activities))
}

export const loadActivities = () => {
  const stored = readJson<Activity[]>(STORAGE_KEYS.activities)
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_ACTIVITIES
  }
  return normalizeActivities(stored)
}

export const normalizeActivities = (activities: Activity[]) =>
  activities.map((activity) => ({
    ...activity,
    isActive: activity.isActive ?? true,
  }))

export const saveEntries = (entries: Record<string, Entry>) => {
  localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries))
}

export const loadEntries = () => {
  const stored = readJson<Record<string, Entry>>(STORAGE_KEYS.entries)
  if (!stored || typeof stored !== 'object') {
    return {}
  }
  return stored
}

export const saveSettings = (settings: Settings) => {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings))
}

export const loadSettings = () => {
  const stored = readJson<Settings>(STORAGE_KEYS.settings)
  if (!stored) {
    return DEFAULT_SETTINGS
  }
  return {
    correlationThreshold:
      typeof stored.correlationThreshold === 'number'
        ? stored.correlationThreshold
        : DEFAULT_SETTINGS.correlationThreshold,
    minSampleSize:
      typeof stored.minSampleSize === 'number'
        ? stored.minSampleSize
        : DEFAULT_SETTINGS.minSampleSize,
  }
}

export const toDateKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const createId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `activity_${Math.random().toString(36).slice(2, 10)}`
}
