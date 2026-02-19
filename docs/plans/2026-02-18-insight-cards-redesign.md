# Insight Cards Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the text-heavy correlation cards with scannable horizontal cards using lucide-react icons, colored chips, strength dots, and natural-language sentences; add metric–metric correlations alongside the existing activity–metric ones.

**Architecture:** All changes are confined to `src/pages/Insights.tsx` (rendering + data logic) plus one dependency install. The `InsightItem` type is extended in-file. `buildLaggedPairs` and `pearsonCorrelation` in `src/lib/correlation.ts` are reused unchanged.

**Tech Stack:** React 19, Chakra UI v3, lucide-react (new), TypeScript

---

## Task 1: Install lucide-react

**Files:**
- Modify: `package.json` (via npm)

**Step 1: Install the package**

```bash
npm install lucide-react
```

Expected: `lucide-react` appears in `package.json` dependencies.

**Step 2: Verify import works**

In any `.tsx` file temporarily add `import { Smile } from 'lucide-react'` and confirm no TypeScript error. Remove after checking.

---

## Task 2: Rewrite `InsightItem` type and `buildInsightItem`

**Files:**
- Modify: `src/pages/Insights.tsx` (lines 19–93)

Replace the existing `InsightItem` type and `buildInsightItem` function with the versions below. This is a pure logic change — no UI yet.

**New `InsightItem` type:**

```ts
type Strength = 'moderate' | 'strong' | 'very-strong'

type InsightItem = {
  xLabel: string           // activity name OR left-side metric label
  yLabel: string           // always the right-side metric label
  xMetricKey?: MetricKey   // defined only when x is a metric (metric–metric pair)
  yMetricKey: MetricKey    // always defined
  correlation: number | null
  sampleSize: number
  sentence: string         // natural-language description
  thresholdMet: boolean
  strength: Strength | null
  direction: 'positive' | 'negative' | null
  lag: 0 | 1
}
```

**New strength thresholds:**

| Level | |r| range |
|---|---|
| moderate | ≥ 0.35 and < 0.50 |
| strong | ≥ 0.50 and < 0.70 |
| very-strong | ≥ 0.70 |

(The lower bound comes from `correlationThreshold` which defaults to 0.35.)

**Sentence templates — activity → metric:**

```
same-day positive:  "[Activity] days align with higher [metric]."
same-day negative:  "[Activity] days align with lower [metric]."
next-day positive:  "Your [metric] tends to be higher the day after [activity]."
next-day negative:  "Your [metric] tends to be lower the day after [activity]."
```

**Sentence templates — metric → metric:**

```
same-day positive:  "Your [metricA] and [metricB] tend to move together."
same-day negative:  "Higher [metricA] tends to go with lower [metricB]."
next-day positive:  "Higher [metricA] one day tends to align with higher [metricB] the next."
next-day negative:  "Higher [metricA] one day tends to align with lower [metricB] the next."
```

**New `buildInsightItem` signature:**

```ts
const buildInsightItem = (
  xLabel: string,
  yLabel: string,
  xMetricKey: MetricKey | undefined,
  yMetricKey: MetricKey,
  xValues: number[],
  yValues: number[],
  lag: 0 | 1,
  minSampleSize: number,
  correlationThreshold: number,
): InsightItem
```

**Full implementation:**

```ts
const buildInsightItem = (
  xLabel: string,
  yLabel: string,
  xMetricKey: MetricKey | undefined,
  yMetricKey: MetricKey,
  xValues: number[],
  yValues: number[],
  lag: 0 | 1,
  minSampleSize: number,
  correlationThreshold: number,
): InsightItem => {
  const sampleSize = Math.min(xValues.length, yValues.length)
  let correlation: number | null = null
  if (sampleSize >= minSampleSize) {
    correlation = pearsonCorrelation(xValues, yValues)
  }

  const thresholdMet =
    correlation !== null && Math.abs(correlation) >= correlationThreshold

  const absR = correlation !== null ? Math.abs(correlation) : 0
  const strength: Strength | null = thresholdMet
    ? absR >= 0.7
      ? 'very-strong'
      : absR >= 0.5
        ? 'strong'
        : 'moderate'
    : null

  const direction =
    correlation === null ? null : correlation > 0 ? 'positive' : 'negative'

  const isMetricMetric = xMetricKey !== undefined
  const metricLower = yLabel.toLowerCase()
  const xLower = xLabel.toLowerCase()

  let sentence = ''
  if (!thresholdMet) {
    sentence = ''
  } else if (!isMetricMetric) {
    // Activity → Metric
    if (lag === 0) {
      sentence =
        direction === 'positive'
          ? `${xLabel} days align with higher ${metricLower}.`
          : `${xLabel} days align with lower ${metricLower}.`
    } else {
      sentence =
        direction === 'positive'
          ? `Your ${metricLower} tends to be higher the day after ${xLower}.`
          : `Your ${metricLower} tends to be lower the day after ${xLower}.`
    }
  } else {
    // Metric → Metric
    if (lag === 0) {
      sentence =
        direction === 'positive'
          ? `Your ${xLower} and ${metricLower} tend to move together.`
          : `Higher ${xLower} tends to go with lower ${metricLower}.`
    } else {
      sentence =
        direction === 'positive'
          ? `Higher ${xLower} one day tends to align with higher ${metricLower} the next.`
          : `Higher ${xLower} one day tends to align with lower ${metricLower} the next.`
    }
  }

  return {
    xLabel,
    yLabel,
    xMetricKey,
    yMetricKey,
    correlation,
    sampleSize,
    sentence,
    thresholdMet,
    strength,
    direction,
    lag,
  }
}
```

---

## Task 3: Add metric–metric pairs to `insights` useMemo

**Files:**
- Modify: `src/pages/Insights.tsx` — the `insights` useMemo block

Replace the current useMemo with the version below. Key additions:
- Activity → Metric pairs: same as before but using the new `buildInsightItem` signature
- Metric → Metric same-day: unique pairs only (index i < j), so `mood×sleep` and `sleep×mood` are not both computed
- Metric → Metric next-day: both directions (A→B and B→A are genuinely different lagged effects)
- Filter to `thresholdMet` only before returning

```ts
const insights = useMemo(() => {
  const metrics = Object.keys(METRIC_LABELS) as MetricKey[]
  const items: InsightItem[] = []

  // Activity → Metric (same-day + next-day)
  for (const activity of activeActivities) {
    for (const metric of metrics) {
      const activityValues = entriesList.map((e) =>
        e.activities?.[activity.id] ? 1 : 0,
      )
      const metricValues = entriesList.map(
        (e) => e.metrics?.[metric] ?? DEFAULT_METRICS[metric],
      )
      items.push(
        buildInsightItem(
          activity.label,
          METRIC_LABELS[metric],
          undefined,
          metric,
          activityValues,
          metricValues,
          0,
          settings.minSampleSize,
          settings.correlationThreshold,
        ),
      )
      const { xs, ys } = buildLaggedPairs(
        entriesList,
        (e) => (e.activities?.[activity.id] ? 1 : 0),
        (e) => e.metrics?.[metric] ?? DEFAULT_METRICS[metric],
      )
      items.push(
        buildInsightItem(
          activity.label,
          METRIC_LABELS[metric],
          undefined,
          metric,
          xs,
          ys,
          1,
          settings.minSampleSize,
          settings.correlationThreshold,
        ),
      )
    }
  }

  // Metric → Metric same-day (unique pairs, i < j)
  for (let i = 0; i < metrics.length; i++) {
    for (let j = i + 1; j < metrics.length; j++) {
      const metricA = metrics[i]
      const metricB = metrics[j]
      const aValues = entriesList.map(
        (e) => e.metrics?.[metricA] ?? DEFAULT_METRICS[metricA],
      )
      const bValues = entriesList.map(
        (e) => e.metrics?.[metricB] ?? DEFAULT_METRICS[metricB],
      )
      items.push(
        buildInsightItem(
          METRIC_LABELS[metricA],
          METRIC_LABELS[metricB],
          metricA,
          metricB,
          aValues,
          bValues,
          0,
          settings.minSampleSize,
          settings.correlationThreshold,
        ),
      )
    }
  }

  // Metric → Metric next-day (both directions)
  for (let i = 0; i < metrics.length; i++) {
    for (let j = 0; j < metrics.length; j++) {
      if (i === j) continue
      const metricA = metrics[i]
      const metricB = metrics[j]
      const { xs, ys } = buildLaggedPairs(
        entriesList,
        (e) => e.metrics?.[metricA] ?? DEFAULT_METRICS[metricA],
        (e) => e.metrics?.[metricB] ?? DEFAULT_METRICS[metricB],
      )
      items.push(
        buildInsightItem(
          METRIC_LABELS[metricA],
          METRIC_LABELS[metricB],
          metricA,
          metricB,
          xs,
          ys,
          1,
          settings.minSampleSize,
          settings.correlationThreshold,
        ),
      )
    }
  }

  return items
    .filter((item) => item.thresholdMet)
    .sort((a, b) => Math.abs(b.correlation ?? 0) - Math.abs(a.correlation ?? 0))
}, [activeActivities, entriesList, settings])
```

---

## Task 4: Add helper components and icon map

**Files:**
- Modify: `src/pages/Insights.tsx` — add before the `Insights` component

Add these three small helpers at the top of the file (after imports):

```ts
import {
  Clock,
  Leaf,
  Moon,
  Smile,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react'

const METRIC_ICONS: Record<MetricKey, React.ElementType> = {
  mood: Smile,
  sleep: Moon,
  mindfulness: Leaf,
  energy: Zap,
}

// Renders the icon for a given metric key at a small size
const MetricIcon = ({ metricKey }: { metricKey: MetricKey }) => {
  const Icon = METRIC_ICONS[metricKey]
  return <Icon size={13} />
}

// Three dots where filled count = strength level
const StrengthDots = ({
  strength,
  color,
}: {
  strength: Strength
  color: string
}) => {
  const filled = strength === 'very-strong' ? 3 : strength === 'strong' ? 2 : 1
  return (
    <Flex gap="3px" align="center">
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          w="7px"
          h="7px"
          borderRadius="full"
          bg={i < filled ? color : 'sage.150'}
        />
      ))}
    </Flex>
  )
}
```

---

## Task 5: Rewrite card rendering in `Insights` component

**Files:**
- Modify: `src/pages/Insights.tsx` — the JSX return block

Replace the `insights.map(...)` section with:

```tsx
{significantInsights.length === 0 ? (
  <Text fontSize="sm" color="sage.500">
    No significant patterns yet. Keep logging entries.
  </Text>
) : (
  <VStack gap={3} align="stretch">
    {insights.map((insight) => {
      const isPositive = insight.direction === 'positive'
      const accentColor = isPositive ? 'green.600' : 'red.600'
      const chipBg = isPositive ? 'green.50' : 'red.50'
      const borderColor = isPositive ? 'green.200' : 'red.200'
      const dotColor = isPositive ? 'green.500' : 'red.500'
      const rFormatted =
        insight.correlation !== null
          ? (insight.correlation >= 0 ? '+' : '') +
            insight.correlation.toFixed(2)
          : '—'
      const DirectionIcon = isPositive ? TrendingUp : TrendingDown

      return (
        <Box
          key={`${insight.xLabel}-${insight.yLabel}-${insight.lag}`}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="lg"
          p={4}
          bg={chipBg}
        >
          {/* Top row: chips + arrow + strength */}
          <Flex align="center" gap={2} flexWrap="wrap">
            {/* Left chip */}
            <Flex
              align="center"
              gap={1}
              bg="white"
              border="1px solid"
              borderColor="sage.200"
              borderRadius="full"
              px={2}
              py={0.5}
              fontSize="xs"
              fontWeight="500"
              color="sage.800"
            >
              {insight.xMetricKey && (
                <MetricIcon metricKey={insight.xMetricKey} />
              )}
              <Text as="span">{insight.xLabel}</Text>
            </Flex>

            {/* Direction arrow */}
            <DirectionIcon size={20} color={accentColor} />

            {/* Right chip */}
            <Flex
              align="center"
              gap={1}
              bg="white"
              border="1px solid"
              borderColor="sage.200"
              borderRadius="full"
              px={2}
              py={0.5}
              fontSize="xs"
              fontWeight="500"
              color="sage.800"
            >
              <MetricIcon metricKey={insight.yMetricKey} />
              <Text as="span">{insight.yLabel}</Text>
            </Flex>

            <Spacer />

            {/* Strength dots */}
            {insight.strength && (
              <Flex align="center" gap={1.5}>
                <StrengthDots strength={insight.strength} color={dotColor} />
                <Text fontSize="xs" color="sage.500" textTransform="capitalize">
                  {insight.strength.replace('-', ' ')}
                </Text>
              </Flex>
            )}
          </Flex>

          {/* Sentence */}
          <Text fontSize="sm" color="sage.800" mt={2}>
            {insight.sentence}
          </Text>

          {/* Footer */}
          <Flex align="center" gap={3} mt={1.5}>
            <Text fontSize="xs" color="sage.500">
              r: {rFormatted} · {insight.sampleSize} samples
            </Text>
            {insight.lag === 1 && (
              <Flex align="center" gap={1}>
                <Clock size={11} color="var(--chakra-colors-sage-400)" />
                <Text fontSize="xs" color="sage.400">
                  next-day
                </Text>
              </Flex>
            )}
          </Flex>
        </Box>
      )
    })}
  </VStack>
)}
```

Also add `Spacer` to the Chakra UI import at the top of the file:

```ts
import { Box, Flex, Heading, Spacer, Text, VStack } from '@chakra-ui/react'
```

---

## Task 6: Verify and clean up

**Step 1: Check for linter errors**

Run the dev server and check the browser console + IDE linter output. Expected: no TypeScript or ESLint errors.

**Step 2: Confirm cards render correctly with mock data**

If `src/lib/mockData.ts` exists and is used in dev mode, confirm:
- Only `thresholdMet` cards appear
- Positive cards are green-tinted, negative red-tinted
- Strength dots fill 1/2/3 based on |r|
- Next-day cards show the clock icon + "next-day" label
- Metric–metric cards show icons on both chips

**Step 3: Confirm empty state**

With no entries, the existing "Save a few daily entries" empty state should still appear (it renders before the insights list).
