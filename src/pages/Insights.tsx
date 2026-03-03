import { useMemo, useState } from 'react'
import type { ElementType } from 'react'
import { Box, Flex, Heading, Text, VStack } from '@chakra-ui/react'
import { ArrowDown, ArrowUp, Leaf, Moon, Smile, Zap } from 'lucide-react'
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
const MIN_DISPLAY_R = 0.35
const SIGNIFICANCE_ALPHA = 0.05
const EMERGING_HIDE_THRESHOLD = 3
const EMERGING_MAX_ENTRIES_NEEDED = 30
const EMERGING_ENTRIES_NEEDED_DISPLAY_MAX = 15

type InsightsProps = {
  activities: Activity[]
  entries: Record<string, Entry>
}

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
    correlation !== null && absR >= MIN_DISPLAY_R
      ? entriesNeededForSignificance(correlation, sampleSize)
      : null

  const activityImbalanced =
    yesCount !== undefined && noCount !== undefined
      ? yesCount < MIN_ACTIVITY_COUNT || noCount < MIN_ACTIVITY_COUNT
      : false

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

type CorrelationRowVariant = 'confirmed' | 'emerging'

const CorrelationRow = ({
  insight,
  variant = 'confirmed',
}: {
  insight: InsightItem
  variant?: CorrelationRowVariant
}) => {
  const isPositive = insight.direction === 'positive'
  const absR = Math.abs(insight.correlation ?? 0)
  const rFormatted =
    insight.correlation !== null
      ? (insight.correlation >= 0 ? '+' : '') + insight.correlation.toFixed(2)
      : '—'

  const pillGradient =
    variant === 'emerging'
      ? 'linear-gradient(to right, var(--chakra-colors-sage-200), var(--chakra-colors-sage-300))'
      : isPositive
        ? 'linear-gradient(to right, var(--chakra-colors-green-300), var(--chakra-colors-green-400))'
        : 'linear-gradient(to right, var(--chakra-colors-red-300), var(--chakra-colors-red-400))'

  const labelColor = variant === 'emerging' ? 'sage.500' : 'sage.800'

  return (
    <Flex align="center" gap={3} py={2}>
      {/* Predictor label — fixed width so pills align */}
      <Box w="140px" flexShrink={0} overflow="hidden">
        <Flex align="center" gap={1}>
          {insight.xMetricKey && <MetricIcon metricKey={insight.xMetricKey} />}
          <Text
            fontSize="sm"
            fontWeight="500"
            color={labelColor}
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
          >
            {insight.xLabel}
          </Text>
        </Flex>
        {variant === 'emerging' ? (
          <Flex align="center" gap={1} lineHeight="tight">
            <Text fontSize="xs" color="sage.400" flexShrink={0}>
              {insight.lag === 1 ? 'prev. day →' : '→'}
            </Text>
            <MetricIcon metricKey={insight.yMetricKey} />
            <Text
              fontSize="xs"
              color="sage.400"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
            >
              {insight.yLabel}
            </Text>
          </Flex>
        ) : (
          insight.lag === 1 && (
            <Text fontSize="xs" color="sage.400" lineHeight="tight">
              prev. day
            </Text>
          )
        )}
      </Box>

      {/* Gradient pill — grows with |r|, capped so row doesn't stretch too wide */}
      <Box flex={1} minW={0} maxW="180px">
        <Box
          h="8px"
          w={`${Math.max(absR * 100, 4)}%`}
          borderRadius="full"
          style={{ background: pillGradient }}
        />
      </Box>

      {/* direction arrow + r value */}
      <Flex align="center" gap={0.5} flexShrink={0} w="52px" justifyContent="flex-end">
        {insight.direction !== null && variant !== 'emerging' && (
          insight.direction === 'positive'
            ? <ArrowUp size={11} color="var(--chakra-colors-green-500)" />
            : <ArrowDown size={11} color="var(--chakra-colors-red-500)" />
        )}
        <Text
          fontSize="xs"
          color="sage.500"
          fontFamily="mono"
        >
          {rFormatted}
        </Text>
      </Flex>

      {/* entries needed — emerging only, only shown when close enough to be motivating */}
      {variant === 'emerging' &&
        insight.entriesNeeded !== null &&
        insight.entriesNeeded > 0 &&
        insight.entriesNeeded <= EMERGING_ENTRIES_NEEDED_DISPLAY_MAX && (
          <Text fontSize="xs" color="sage.400" flexShrink={0}>
            {insight.entriesNeeded} more
          </Text>
        )}
    </Flex>
  )
}

const COLLAPSED_LIMIT = 5

const ExpandableInsightList = ({
  insights,
  variant = 'confirmed',
}: {
  insights: InsightItem[]
  variant?: CorrelationRowVariant
}) => {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? insights : insights.slice(0, COLLAPSED_LIMIT)
  const hiddenCount = insights.length - COLLAPSED_LIMIT

  return (
    <VStack gap={0} align="stretch">
      {visible.map((insight) => (
        <Box
          key={`${variant}-${insight.xLabel}-${insight.yLabel}-${insight.lag}`}
          borderBottom="1px solid"
          borderColor="sage.100"
          _last={{ borderBottom: 'none' }}
        >
          <CorrelationRow insight={insight} variant={variant} />
        </Box>
      ))}
      {hiddenCount > 0 && (
        <Box
          as="button"
          onClick={() => setExpanded((prev) => !prev)}
          pt={1.5}
          pb={0.5}
          textAlign="left"
        >
          <Text fontSize="xs" color="sage.400" _hover={{ color: 'sage.600' }}>
            {expanded ? 'Show less' : `Show ${hiddenCount} more`}
          </Text>
        </Box>
      )}
    </VStack>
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

  const { confirmedByMetric, emergingInsights } = useMemo(() => {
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

    // Metric → Metric same-day (both directions so every group sees its predictors)
    for (let i = 0; i < metrics.length; i++) {
      for (let j = 0; j < metrics.length; j++) {
        if (i === j) continue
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
          item.sampleSize >= MIN_TOTAL_ENTRIES &&
          Math.abs(item.correlation ?? 0) >= MIN_DISPLAY_R,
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
          Math.abs(item.correlation) >= MIN_DISPLAY_R &&
          item.sampleSize >= 5,
      )
      .sort(byAbsR)

    const confirmedByMetric: Partial<Record<MetricKey, InsightItem[]>> = {}
    for (const metric of Object.keys(METRIC_LABELS) as MetricKey[]) {
      const group = confirmed.filter((item) => item.yMetricKey === metric)
      if (group.length > 0) {
        confirmedByMetric[metric] = group
      }
    }

    const emergingInsights = emerging.filter(
      (item) =>
        (confirmedByMetric[item.yMetricKey]?.length ?? 0) < EMERGING_HIDE_THRESHOLD &&
        (item.entriesNeeded === null || item.entriesNeeded <= EMERGING_MAX_ENTRIES_NEEDED),
    )

    return { confirmedByMetric, emergingInsights }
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

      {Object.keys(confirmedByMetric).length === 0 &&
      emergingInsights.length === 0 ? (
        <Text fontSize="sm" color="sage.500">
          No patterns detected yet. Keep logging entries.
        </Text>
      ) : (
        <VStack gap={5} align="stretch">
          {(Object.keys(METRIC_LABELS) as MetricKey[])
            .filter((metric) => (confirmedByMetric[metric]?.length ?? 0) > 0)
            .map((metric) => (
              <Box key={metric}>
                <Flex
                  align="center"
                  gap={1.5}
                  mb={1}
                  pb={3}
                  borderBottom="1px solid"
                  borderColor="sage.200"
                >
                  <MetricIcon metricKey={metric} />
                  <Text
                    fontSize="md"
                    fontWeight="600"
                    color="sage.700"
                    textTransform="uppercase"
                  >
                    What affects your {METRIC_LABELS[metric]}?
                  </Text>
                </Flex>
                <ExpandableInsightList insights={confirmedByMetric[metric]!} />
              </Box>
            ))}

          {emergingInsights.length > 0 && (
            <Box>
              <Text
                fontSize="sm"
                fontWeight="600"
                color="sage.500"
                textTransform="uppercase"
                mb={1}
                pb={1.5}
                borderBottom="1px solid"
                borderColor="sage.200"
              >
                Emerging patterns
              </Text>
              <ExpandableInsightList insights={emergingInsights} variant="emerging" />
            </Box>
          )}
        </VStack>
      )}
    </Box>
  )
}

export default Insights
