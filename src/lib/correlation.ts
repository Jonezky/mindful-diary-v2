import type { Entry } from './types'

/**
 * Builds paired (x, y) arrays for a lagged correlation:
 * x = getX(day N), y = getY(day N+1).
 * Only consecutive calendar-day pairs are included; diary gaps are skipped.
 */
export const buildLaggedPairs = (
  entries: Entry[],
  getX: (e: Entry) => number,
  getY: (e: Entry) => number,
): { xs: number[]; ys: number[] } => {
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < entries.length - 1; i++) {
    const curr = entries[i]
    const next = entries[i + 1]
    const dayDiff =
      (new Date(next.date).getTime() - new Date(curr.date).getTime()) /
      86_400_000
    if (dayDiff === 1) {
      xs.push(getX(curr))
      ys.push(getY(next))
    }
  }
  return { xs, ys }
}

/**
 * Pearson correlation between two series. Returns a value in [-1, 1]:
 * - Positive: higher X tends to go with higher Y (e.g. meditation ↔ better sleep).
 * - Negative: higher X tends to go with lower Y (e.g. alcohol ↔ worse sleep).
 */
export const pearsonCorrelation = (a: number[], b: number[]) => {
  if (a.length !== b.length || a.length < 2) {
    return null
  }

  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length

  const meanA = mean(a)
  const meanB = mean(b)

  let numerator = 0
  let denomA = 0
  let denomB = 0

  for (let i = 0; i < a.length; i += 1) {
    const diffA = a[i] - meanA
    const diffB = b[i] - meanB
    numerator += diffA * diffB
    denomA += diffA * diffA
    denomB += diffB * diffB
  }

  const denominator = Math.sqrt(denomA * denomB)
  if (denominator === 0) {
    return null
  }

  return numerator / denominator
}

/**
 * Standard normal CDF using Abramowitz & Stegun polynomial approximation.
 * Maximum error < 7.5e-8.
 */
const standardNormalCdf = (x: number): number => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const poly =
    t *
    (0.31938153 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  const cdf =
    1 - (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x) * poly
  return x >= 0 ? cdf : 1 - cdf
}

/**
 * Two-tailed p-value for Pearson r given sample size n.
 * Uses Fisher's z-transform: z = atanh(|r|), stat = z × sqrt(n − 3).
 * Accurate for n ≥ 10; returns 1 for degenerate inputs.
 */
export const pearsonPValue = (r: number, n: number): number => {
  if (n <= 3 || Math.abs(r) >= 1) return 1
  const z = Math.atanh(Math.abs(r))
  const stat = z * Math.sqrt(n - 3)
  return 2 * (1 - standardNormalCdf(stat))
}

/**
 * Additional entries needed for |r| to reach p < 0.05 (two-tailed).
 * Returns 0 if already significant, Infinity if r is too small to ever matter.
 */
export const entriesNeededForSignificance = (
  r: number,
  currentN: number,
): number => {
  if (Math.abs(r) < 0.01) return Infinity
  const nNeeded = Math.ceil(3 + Math.pow(1.96 / Math.atanh(Math.abs(r)), 2))
  return Math.max(0, nNeeded - currentN)
}
