export type MetricKey = 'mood' | 'sleep' | 'mindfulness' | 'energy'

export const METRIC_LABELS: Record<MetricKey, string> = {
  mood: 'Mood',
  sleep: 'Sleep',
  mindfulness: 'Mindfulness',
  energy: 'Energy',
}

export const DEFAULT_METRICS: Record<MetricKey, number> = {
  mood: 5,
  sleep: 5,
  mindfulness: 5,
  energy: 5,
}

export type Activity = {
  id: string
  label: string
  isActive: boolean
}

export type Entry = {
  date: string
  activities: Record<string, boolean>
  metrics: Record<MetricKey, number>
  notes?: string
}

export type Settings = {
  correlationThreshold: number
  minSampleSize: number
}
