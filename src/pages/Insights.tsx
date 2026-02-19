import { useMemo } from 'react'
import type { ElementType } from 'react'
import { Box, Flex, Heading, Spacer, Text, VStack } from '@chakra-ui/react'
import { Clock, Leaf, Moon, Smile, TrendingDown, TrendingUp, Zap } from 'lucide-react'
import {
  buildLaggedPairs,
  entriesNeededForSignificance,
  pearsonCorrelation,
  pearsonPValue,
} from '../lib/correlation'
import {
  DEFAULT_METRICS,
  METRIC_LABELS,
  type Activity,
  type Entry,
  type MetricKey,
} from '../lib/types'

const MIN_TOTAL_ENTRIES = 10
const MIN_ACTIVITY_COUNT = 5
const EMERGING_MIN_R = 0.2
const SIGNIFICANCE_ALPHA = 0.05

type InsightsProps = {
  activities: Activity[]
  entries: Record<string, Entry>
}

type Strength = 'moderate' | 'strong' | 'very-strong'

type InsightItem = {
  xLabel: string
  yLabel: string
  xMetricKey?: MetricKey
  yMetricKey: MetricKey
  correlation: number | null
  sampleSize: number
  sentence: string
  pValue: number | null
  entriesNeeded: number | null
  activityImbalanced: boolean
  strength: Strength | null
  direction: 'positive' | 'negative' | null
  lag: 0 | 1
}

const buildInsightItem = (
  xLabel: string,
  yLabel: string,
  xMetricKey: MetricKey | undefined,
  yMetricKey: MetricKey,
  xValues: number[],
  yValues: number[],
  lag: 0 | 1,
  yesCount?: number,
  noCount?: number,
): InsightItem => {
  const sampleSize = Math.min(xValues.length, yValues.length)
  const correlation = sampleSize >= 5 ? pearsonCorrelation(xValues, yValues) : null

  const absR = correlation !== null ? Math.abs(correlation) : 0
  const pValue = correlation !== null ? pearsonPValue(correlation, sampleSize) : null
  const entriesNeeded =
    correlation !== null && absR >= EMERGING_MIN_R
      ? entriesNeededForSignificance(correlation, sampleSize)
      : null

  const activityImbalanced =
    yesCount !== undefined && noCount !== undefined
      ? yesCount < MIN_ACTIVITY_COUNT || noCount < MIN_ACTIVITY_COUNT
      : false

  const strength: Strength | null =
    pValue !== null && pValue < SIGNIFICANCE_ALPHA && !activityImbalanced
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

  const isConfirmed = pValue !== null && pValue < SIGNIFICANCE_ALPHA && !activityImbalanced

  let sentence = ''
  if (!isConfirmed) {
    sentence = ''
  } else if (!isMetricMetric) {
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
    pValue,
    entriesNeeded,
    activityImbalanced,
    strength,
    direction,
    lag,
  }
}

const METRIC_ICONS: Record<MetricKey, ElementType> = {
  mood: Smile,
  sleep: Moon,
  mindfulness: Leaf,
  energy: Zap,
}

const MetricIcon = ({ metricKey }: { metricKey: MetricKey }) => {
  const Icon = METRIC_ICONS[metricKey]
  return <Icon size={13} />
}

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

const Insights = ({ activities, entries }: InsightsProps) => {
  const entriesList = useMemo(
    () => Object.values(entries).sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  )

  const activeActivities = useMemo(
    () => activities.filter((activity) => activity.isActive),
    [activities],
  )

  const { confirmedInsights, emergingInsights } = useMemo(() => {
    const metrics = Object.keys(METRIC_LABELS) as MetricKey[]
    const items: InsightItem[] = []

    // Activity → Metric (same-day + next-day)
    for (const activity of activeActivities) {
      const activityValues = entriesList.map((e) =>
        e.activities?.[activity.id] ? 1 : 0,
      )
      const yesCount = activityValues.filter(Boolean).length
      const noCount = activityValues.length - yesCount

      for (const metric of metrics) {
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
            yesCount,
            noCount,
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
            yesCount,
            noCount,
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
          ),
        )
      }
    }

    const byAbsR = (a: InsightItem, b: InsightItem) =>
      Math.abs(b.correlation ?? 0) - Math.abs(a.correlation ?? 0)

    const confirmed = items
      .filter(
        (item) =>
          item.pValue !== null &&
          item.pValue < SIGNIFICANCE_ALPHA &&
          !item.activityImbalanced &&
          item.sampleSize >= MIN_TOTAL_ENTRIES,
      )
      .sort(byAbsR)

    const confirmedKeys = new Set(
      confirmed.map((item) => `${item.xLabel}-${item.yLabel}-${item.lag}`),
    )

    const emerging = items
      .filter(
        (item) =>
          !confirmedKeys.has(`${item.xLabel}-${item.yLabel}-${item.lag}`) &&
          item.correlation !== null &&
          Math.abs(item.correlation) >= EMERGING_MIN_R &&
          item.sampleSize >= 5,
      )
      .sort(byAbsR)

    return { confirmedInsights: confirmed, emergingInsights: emerging }
  }, [activeActivities, entriesList])

  if (entriesList.length < MIN_TOTAL_ENTRIES) {
    const needed = MIN_TOTAL_ENTRIES - entriesList.length
    return (
      <Box
        bg="white"
        borderRadius="soft"
        p={{ base: 4, md: 6 }}
        boxShadow="soft"
        border="1px solid"
        borderColor="sage.200"
      >
        <Heading size="md" fontWeight="600" mb={2}>
          Insights
        </Heading>
        <Text fontSize="sm" color="sage.600">
          Log {needed} more {needed === 1 ? 'entry' : 'entries'} to start seeing patterns.
        </Text>
      </Box>
    )
  }

  const insightCardKey = (insight: InsightItem) =>
    `${insight.xMetricKey !== undefined ? 'mm' : 'am'}-${insight.xLabel}-${insight.yLabel}-${insight.lag}`

  const renderInsightCard = (insight: InsightItem) => {
    const isPositive = insight.direction === 'positive'
    const accentColor = isPositive
      ? 'var(--chakra-colors-green-600)'
      : 'var(--chakra-colors-red-600)'
    const chipBg = isPositive ? 'green.50' : 'red.50'
    const borderColor = isPositive ? 'green.200' : 'red.200'
    const dotColor = isPositive ? 'green.500' : 'red.500'
    const rFormatted =
      insight.correlation !== null
        ? (insight.correlation >= 0 ? '+' : '') + insight.correlation.toFixed(2)
        : '—'
    const DirectionIcon = isPositive ? TrendingUp : TrendingDown

    return (
      <Box
        key={insightCardKey(insight)}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="lg"
        p={{ base: 3, md: 4 }}
        bg={chipBg}
      >
        <Flex align="center" gap={2} flexWrap="wrap">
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
            {insight.xMetricKey && <MetricIcon metricKey={insight.xMetricKey} />}
            <Text as="span">{insight.xLabel}</Text>
          </Flex>

          <DirectionIcon size={20} color={accentColor} />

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

          {insight.strength && (
            <Flex align="center" gap={1.5}>
              <StrengthDots strength={insight.strength} color={dotColor} />
              <Text fontSize="xs" color="sage.500" textTransform="capitalize">
                {insight.strength.replace('-', ' ')}
              </Text>
            </Flex>
          )}
        </Flex>

        <Text fontSize="sm" color="sage.800" mt={2}>
          {insight.sentence}
        </Text>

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
  }

  const renderEmergingCard = (insight: InsightItem) => {
    const isPositive = insight.direction === 'positive'
    const accentColor = 'var(--chakra-colors-sage-500)'
    const rFormatted =
      insight.correlation !== null
        ? (insight.correlation >= 0 ? '+' : '') + insight.correlation.toFixed(2)
        : '—'
    const DirectionIcon = isPositive ? TrendingUp : TrendingDown
    const needed = insight.entriesNeeded

    return (
      <Box
        key={`emerging-${insightCardKey(insight)}`}
        border="1px solid"
        borderColor="sage.200"
        borderRadius="lg"
        p={{ base: 3, md: 4 }}
        bg="sage.50"
      >
        <Flex align="center" gap={2} flexWrap="wrap">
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
            color="sage.700"
          >
            {insight.xMetricKey && <MetricIcon metricKey={insight.xMetricKey} />}
            <Text as="span">{insight.xLabel}</Text>
          </Flex>

          <DirectionIcon size={20} color={accentColor} />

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
            color="sage.700"
          >
            <MetricIcon metricKey={insight.yMetricKey} />
            <Text as="span">{insight.yLabel}</Text>
          </Flex>

          <Spacer />

          {insight.lag === 1 && (
            <Flex align="center" gap={1}>
              <Clock size={11} color="var(--chakra-colors-sage-400)" />
              <Text fontSize="xs" color="sage.400">
                next-day
              </Text>
            </Flex>
          )}
        </Flex>

        <Flex align="center" gap={3} mt={2}>
          <Text fontSize="xs" color="sage.500">
            Early signal · r: {rFormatted} · {insight.sampleSize} samples
          </Text>
        </Flex>

        {needed !== null && needed > 0 && (
          <Text fontSize="xs" color="sage.500" mt={0.5}>
            {needed} more {needed === 1 ? 'entry' : 'entries'} to confirm
          </Text>
        )}
      </Box>
    )
  }

  return (
    <Box
      bg="white"
      borderRadius="soft"
      p={{ base: 4, md: 6 }}
      boxShadow="soft"
      border="1px solid"
      borderColor="sage.200"
    >
      <Heading size="md" fontWeight="600" mb={4}>
        Insights
      </Heading>

      {confirmedInsights.length === 0 && emergingInsights.length === 0 ? (
        <Text fontSize="sm" color="sage.500">
          No patterns detected yet. Keep logging entries.
        </Text>
      ) : (
        <VStack gap={5} align="stretch">
          {confirmedInsights.length > 0 && (
            <VStack gap={3} align="stretch">
              {confirmedInsights.map(renderInsightCard)}
            </VStack>
          )}

          {emergingInsights.length > 0 && (
            <Box>
              <Text
                fontSize="xs"
                fontWeight="600"
                color="sage.500"
                textTransform="uppercase"
                letterSpacing="0.08em"
                mb={2}
              >
                Emerging patterns
              </Text>
              <VStack gap={3} align="stretch">
                {emergingInsights.map(renderEmergingCard)}
              </VStack>
            </Box>
          )}
        </VStack>
      )}
    </Box>
  )
}

export default Insights
