import { type ChangeEvent, useState } from 'react'
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SwitchControl,
  SwitchHiddenInput,
  SwitchRoot,
  SwitchThumb,
  Text,
  VStack,
} from '@chakra-ui/react'
import { getMockEntries, MOCK_ACTIVITIES } from '../lib/mockData'
import { createId, normalizeActivities, toDateKey } from '../lib/storage'
import type { Activity, Entry, Settings as SettingsType } from '../lib/types'

const TrashIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    width="1em"
    height="1em"
  >
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
)

type SettingsProps = {
  activities: Activity[]
  entries: Record<string, Entry>
  settings: SettingsType
  onUpdateActivities: (activities: Activity[]) => void
  onUpdateSettings: (settings: SettingsType) => void
  onUpdateEntries: (entries: Record<string, Entry>) => void
}

const Settings = ({
  activities,
  entries,
  settings,
  onUpdateActivities,
  onUpdateSettings,
  onUpdateEntries,
}: SettingsProps) => {
  const [newActivity, setNewActivity] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const handleAddActivity = () => {
    const trimmed = newActivity.trim()
    if (!trimmed) {
      setMessage('Add a label to create a new activity.')
      return
    }

    if (
      activities.some(
        (activity) => activity.label.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setMessage('That activity already exists.')
      return
    }

    const next = [
      ...activities,
      {
        id: createId(),
        label: trimmed,
        isActive: true,
      },
    ]
    onUpdateActivities(next)
    setNewActivity('')
    setMessage('Activity added.')
  }

  const handleToggleActivity = (id: string) => {
    const next = activities.map((activity) =>
      activity.id === id
        ? { ...activity, isActive: !activity.isActive }
        : activity,
    )
    onUpdateActivities(next)
  }

  const handleDeleteActivity = (id: string) => {
    if (confirmingId === id) {
      const next = activities.filter((activity) => activity.id !== id)
      onUpdateActivities(next)
      setConfirmingId(null)
    } else {
      setConfirmingId(id)
    }
  }

  const handleCancelDelete = () => {
    setConfirmingId(null)
  }

  const handleExport = () => {
    const payload = {
      activities,
      entries,
      settings,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mindful-diary-backup-${toDateKey()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setMessage('Export downloaded.')
  }

  const handleLoadMockData = () => {
    onUpdateActivities(normalizeActivities(MOCK_ACTIVITIES))
    onUpdateEntries(getMockEntries())
    setMessage('Mock data loaded. Check Insights to test correlations.')
  }

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text) as {
        activities?: Activity[]
        entries?: Record<string, Entry>
        settings?: SettingsType
      }

      if (Array.isArray(data.activities)) {
        onUpdateActivities(data.activities)
      }
      if (data.settings) {
        onUpdateSettings({
          correlationThreshold:
            data.settings.correlationThreshold ??
            settings.correlationThreshold,
          minSampleSize: data.settings.minSampleSize ?? settings.minSampleSize,
        })
      }
      if (data.entries && typeof data.entries === 'object') {
        onUpdateEntries(data.entries)
      }

      setMessage('Import complete.')
    } catch {
      setMessage('Import failed. Please use a valid JSON file.')
    } finally {
      event.target.value = ''
    }
  }

  return (
    <VStack gap={5} align="stretch">
      <Box
        bg="white"
        borderRadius="soft"
        p={{ base: 4, md: 6 }}
        boxShadow="soft"
        border="1px solid"
        borderColor="sage.200"
      >
        <Heading size="md" fontWeight="600" mb={4}>
          Activities
        </Heading>
        <VStack gap={4} align="stretch">
          <HStack gap={3} align="flex-end" flexWrap="wrap">
            <Box flex={1} minW="200px">
              <Text fontSize="xs" color="sage.600" mb={1}>
                Add new activity
              </Text>
              <Input
                type="text"
                value={newActivity}
                placeholder="e.g. Journaling"
                onChange={(event) => setNewActivity(event.target.value)}
                size="md"
                borderRadius="lg"
                borderColor="sage.300"
                _focus={{ borderColor: 'sage.500', boxShadow: 'none' }}
              />
            </Box>
            <Button
              onClick={handleAddActivity}
              colorPalette="sage"
              size="md"
              borderRadius="lg"
            >
              Add activity
            </Button>
          </HStack>
          <VStack gap={2} align="stretch">
            {activities.map((activity) =>
              confirmingId === activity.id ? (
                <Flex
                  key={activity.id}
                  direction="column"
                  gap={2}
                  p={3}
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="red.200"
                  bg="red.50"
                >
                  <Text fontSize="sm" fontWeight="500" color="sage.800">
                    Delete <strong>{activity.label}</strong>?
                  </Text>
                  <Text fontSize="xs" color="sage.600">
                    This activity will no longer appear in Insights. Your past
                    entries are kept.
                  </Text>
                  <HStack gap={2}>
                    <Button
                      size="sm"
                      variant="outline"
                      colorPalette="sage"
                      borderRadius="lg"
                      onClick={handleCancelDelete}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      colorPalette="red"
                      borderRadius="lg"
                      onClick={() => handleDeleteActivity(activity.id)}
                    >
                      Delete
                    </Button>
                  </HStack>
                </Flex>
              ) : (
                <Flex
                  key={activity.id}
                  justify="space-between"
                  align="center"
                  gap={3}
                  p={3}
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="sage.200"
                  bg="sage.50"
                >
                  <Text fontWeight="500">{activity.label}</Text>
                  <HStack gap={3} align="center">
                    <SwitchRoot
                      checked={activity.isActive}
                      onCheckedChange={(details) => {
                        if (details.checked !== undefined) {
                          handleToggleActivity(activity.id)
                        }
                      }}
                      colorPalette="sage"
                      size="md"
                    >
                      <SwitchHiddenInput />
                      <SwitchControl>
                        <SwitchThumb />
                      </SwitchControl>
                    </SwitchRoot>
                    <IconButton
                      onClick={() => handleDeleteActivity(activity.id)}
                      size="sm"
                      variant="ghost"
                      colorPalette="red"
                      aria-label="Remove activity"
                    >
                      <TrashIcon />
                    </IconButton>
                  </HStack>
                </Flex>
              ),
            )}
          </VStack>
        </VStack>
      </Box>

      <Box
        bg="white"
        borderRadius="soft"
        p={{ base: 4, md: 6 }}
        boxShadow="soft"
        border="1px solid"
        borderColor="sage.200"
      >
        <Heading size="md" fontWeight="600" mb={4}>
          Backup
        </Heading>
        <VStack gap={3} align="stretch">
          <HStack gap={3} flexWrap="wrap">
            <Button
              onClick={handleLoadMockData}
              variant="outline"
              colorPalette="sage"
            >
              Load mock data
            </Button>
            <Button onClick={handleExport} variant="outline" colorPalette="sage">
              Export JSON
            </Button>
            <Box>
              <Text fontSize="xs" color="sage.600" mb={1}>
                Import JSON
              </Text>
              <Input
                type="file"
                accept="application/json"
                onChange={handleImport}
                size="md"
                borderRadius="lg"
                borderColor="sage.300"
                _focus={{ borderColor: 'sage.500', boxShadow: 'none' }}
                css={{
                  '&::file-selector-button': {
                    border: 'none',
                    background: 'var(--chakra-colors-sage-100, #F2F2ED)',
                    padding: '0.5rem 1rem',
                    borderRadius: '0.5rem',
                    marginRight: '0.5rem',
                    cursor: 'pointer',
                  },
                }}
              />
            </Box>
          </HStack>
          {message && (
            <Text fontSize="sm" color="sage.600">
              {message}
            </Text>
          )}
        </VStack>
      </Box>
    </VStack>
  )
}

export default Settings
