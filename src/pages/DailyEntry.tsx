import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  CheckboxControl,
  CheckboxHiddenInput,
  CheckboxLabel,
  CheckboxRoot,
  Flex,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Slider,
  Text,
  Textarea,
} from '@chakra-ui/react'
import {
  DEFAULT_METRICS,
  METRIC_LABELS,
  type Activity,
  type Entry,
  type MetricKey,
} from '../lib/types'
import { toDateKey } from '../lib/storage'
import { track } from '../lib/analytics'

type DailyEntryProps = {
  activities: Activity[]
  entries: Record<string, Entry>
  onSaveEntry: (entry: Entry) => void
}

const buildActivityRecord = (
  activities: Activity[],
  existing?: Record<string, boolean>,
) =>
  activities.reduce<Record<string, boolean>>((acc, activity) => {
    acc[activity.id] = existing?.[activity.id] ?? false
    return acc
  }, {})

const DailyEntry = ({ activities, entries, onSaveEntry }: DailyEntryProps) => {
  const [selectedDate, setSelectedDate] = useState(() => toDateKey())
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null)

  const activeActivities = useMemo(
    () => activities.filter((activity) => activity.isActive),
    [activities],
  )

  const entryState = useMemo(() => {
    const existing = entries[selectedDate]
    return {
      activities: buildActivityRecord(activities, existing?.activities),
      metrics: { ...DEFAULT_METRICS, ...(existing?.metrics ?? {}) },
      notes: existing?.notes ?? '',
    }
  }, [selectedDate, activities, entries])

  const [activityState, setActivityState] = useState<Record<string, boolean>>(
    () => entryState.activities,
  )
  const [metricState, setMetricState] = useState(() => entryState.metrics)
  const [notesState, setNotesState] = useState(() => entryState.notes)
  const prevDateRef = useRef(selectedDate)

  useEffect(() => {
    if (prevDateRef.current !== selectedDate) {
      setActivityState(entryState.activities)
      setMetricState(entryState.metrics)
      setNotesState(entryState.notes)
      prevDateRef.current = selectedDate
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate])

  const handleToggle = (id: string) => {
    setActivityState((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleMetricChange = (key: MetricKey, value: number) => {
    const clamped = Math.min(10, Math.max(1, value))
    setMetricState((prev) => ({ ...prev, [key]: clamped }))
  }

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

  return (
    <Box
      bg="white"
      borderRadius="soft"
      p={{ base: 3, md: 5 }}
      boxShadow="soft"
      border="1px solid"
      borderColor="sage.200"
    >
      {/* Header */}
      <Flex
        justify="space-between"
        align="center"
        mb={5}
        gap={3}
        flexWrap="wrap"
      >
        <Heading size="sm" fontWeight="600">
          Daily entry
        </Heading>
        <HStack gap={2}>
          <Input
            type="date"
            value={selectedDate}
            onChange={(event) => {
              setSelectedDate(event.target.value)
              track('entry_date_changed')
            }}
            size="sm"
            borderRadius="lg"
            borderColor="sage.300"
            _focus={{ borderColor: 'sage.500', boxShadow: 'none' }}
          />
          <Button
            onClick={() => setSelectedDate(toDateKey())}
            size="sm"
            variant="outline"
            colorPalette="sage"
          >
            Today
          </Button>
        </HStack>
      </Flex>

      {/* Sliders */}
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        {(Object.keys(METRIC_LABELS) as MetricKey[]).map((metric) => (
          <Box key={metric}>
            <Flex justify="space-between" align="center" mb={1}>
              <Text fontWeight="500" fontSize="xs" color="sage.700">
                {METRIC_LABELS[metric]}
              </Text>
              <Text fontWeight="700" color="sage.700" fontSize="xs">
                {metricState[metric]}
              </Text>
            </Flex>
            <Slider.Root
              value={[metricState[metric]]}
              min={1}
              max={10}
              step={1}
              onValueChange={(details) =>
                handleMetricChange(metric, details.value[0])
              }
              colorPalette="sage"
              size="md"
              cursor="pointer"
            >
              <Slider.Control>
                <Slider.Track>
                  <Slider.Range />
                </Slider.Track>
                <Slider.Thumb index={0} />
              </Slider.Control>
            </Slider.Root>
          </Box>
        ))}
      </SimpleGrid>

      {/* Habits */}
      <Box
        borderTop="1px solid"
        borderColor="sage.100"
        mt={5}
        pt={4}
      >
        <Text fontSize="xs" fontWeight="500" color="sage.500" mb={2}>
          Today's habits and activities
        </Text>
        {activeActivities.length === 0 ? (
          <Text fontSize="sm" color="sage.500">
            Add activities in Settings to begin.
          </Text>
        ) : (
          <SimpleGrid columns={{ base: 2, sm: 3, md: 4 }} gap={1}>
            {activeActivities.map((activity) => (
              <CheckboxRoot
                key={activity.id}
                checked={activityState[activity.id] ?? false}
                onCheckedChange={(details) => {
                  if (details.checked !== undefined) {
                    handleToggle(activity.id)
                  }
                }}
                colorPalette="sage"
                size="md"
              >
                <CheckboxHiddenInput />
                <Flex
                  align="center"
                  gap={1.5}
                  cursor="pointer"
                  _hover={{ color: 'sage.600' }}
                >
                  <CheckboxControl />
                  <CheckboxLabel fontSize="sm">{activity.label}</CheckboxLabel>
                </Flex>
              </CheckboxRoot>
            ))}
          </SimpleGrid>
        )}
      </Box>

      {/* Notes */}
      <Box
        borderTop="1px solid"
        borderColor="sage.100"
        mt={5}
        pt={4}
      >
        <Text fontSize="xs" fontWeight="500" color="sage.500" mb={2}>
          Notes
        </Text>
        <Textarea
          value={notesState}
          onChange={(e) => setNotesState(e.target.value)}
          placeholder="Anything on your mind today…"
          rows={4}
          resize="none"
          size="sm"
          borderColor="sage.200"
          borderRadius="lg"
          _focus={{ borderColor: 'sage.400', boxShadow: 'none' }}
        />
      </Box>

      {/* Save */}
      <HStack gap={3} mt={4} flexWrap="wrap">
        <Button
          onClick={handleSave}
          colorPalette="sage"
          size="sm"
          borderRadius="lg"
        >
          Save entry
        </Button>
        {lastSavedTime && (
          <Text fontSize="xs" color="sage.500">
            Saved at {lastSavedTime}
          </Text>
        )}
      </HStack>
    </Box>
  )
}

export default DailyEntry
