import { useMemo, useState } from 'react'
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react'
import DailyEntry from './pages/DailyEntry.tsx'
import Insights from './pages/Insights.tsx'
import Settings from './pages/Settings.tsx'
import PWAUpdatePrompt from './components/PWAUpdatePrompt.tsx'
import PWAInstallPrompt from './components/PWAInstallPrompt.tsx'
import {
  loadActivities,
  loadEntries,
  loadSettings,
  normalizeActivities,
  saveActivities,
  saveEntries,
  saveSettings,
} from './lib/storage'
import type { Activity, Entry, Settings as SettingsType } from './lib/types'
import { track } from './lib/analytics'

function App() {
  const [view, setView] = useState<'daily' | 'insights' | 'settings'>('daily')
  const [activities, setActivities] = useState<Activity[]>(() => loadActivities())
  const [entries, setEntries] = useState<Record<string, Entry>>(() =>
    loadEntries(),
  )
  const [settings, setSettings] = useState<SettingsType>(() => loadSettings())

  const entryCount = useMemo(() => Object.keys(entries).length, [entries])

  const handleSaveEntry = (entry: Entry) => {
    setEntries((prev) => {
      const next = { ...prev, [entry.date]: entry }
      saveEntries(next)
      return next
    })
  }

  const handleUpdateActivities = (nextActivities: Activity[]) => {
    const normalized = normalizeActivities(nextActivities)
    setActivities(normalized)
    saveActivities(normalized)
  }

  const handleUpdateSettings = (nextSettings: SettingsType) => {
    setSettings(nextSettings)
    saveSettings(nextSettings)
  }

  const handleUpdateEntries = (nextEntries: Record<string, Entry>) => {
    setEntries(nextEntries)
    saveEntries(nextEntries)
  }

  return (
    <Box minH="100vh" bg="sage.50" py={{ base: 4, md: 8 }} px={{ base: 3, md: 6 }}>
      <Container maxW="960px" px={0}>
        <VStack gap={{ base: 5, md: 7 }} align="stretch">
          <Flex
            direction={{ base: 'column', md: 'row' }}
            justify="space-between"
            align={{ base: 'flex-start', md: 'center' }}
            gap={{ base: 3, md: 5 }}
          >
            <VStack align="flex-start" gap={1}>
              <Text
                textTransform="uppercase"
                letterSpacing="0.12em"
                fontSize="xs"
                color="sage.600"
              >
                Mindful Diary
              </Text>
              <Heading size={{ base: 'md', md: 'lg' }} fontWeight="600" color="sage.900">
                Reflect, track, and find gentle patterns.
              </Heading>
            </VStack>
            <HStack gap={2} flexWrap="wrap">
              <Button
                variant={view === 'daily' ? 'solid' : 'outline'}
                colorPalette={view === 'daily' ? 'sage' : 'gray'}
                onClick={() => { setView('daily'); track('view_changed', { view: 'daily' }) }}
                size={{ base: 'sm', md: 'md' }}
                borderRadius="full"
              >
                Daily entry
              </Button>
              <Button
                variant={view === 'insights' ? 'solid' : 'outline'}
                colorPalette={view === 'insights' ? 'sage' : 'gray'}
                onClick={() => { setView('insights'); track('view_changed', { view: 'insights' }) }}
                size={{ base: 'sm', md: 'md' }}
                borderRadius="full"
              >
                Insights
              </Button>
              <Button
                variant={view === 'settings' ? 'solid' : 'outline'}
                colorPalette={view === 'settings' ? 'sage' : 'gray'}
                onClick={() => { setView('settings'); track('view_changed', { view: 'settings' }) }}
                size={{ base: 'sm', md: 'md' }}
                borderRadius="full"
              >
                Settings
              </Button>
            </HStack>
          </Flex>

          <Box>
            {view === 'daily' && (
              <DailyEntry
                activities={activities}
                entries={entries}
                onSaveEntry={handleSaveEntry}
              />
            )}
            {view === 'insights' && (
              <Insights activities={activities} entries={entries} />
            )}
            {view === 'settings' && (
              <Settings
                activities={activities}
                entries={entries}
                settings={settings}
                onUpdateActivities={handleUpdateActivities}
                onUpdateSettings={handleUpdateSettings}
                onUpdateEntries={handleUpdateEntries}
              />
            )}
          </Box>

          <Flex
            justify="space-between"
            flexWrap="wrap"
            gap={2}
            pt={4}
            borderTop="1px solid"
            borderColor="sage.200"
            fontSize="sm"
            color="sage.600"
          >
            <Text>Entries saved: {entryCount}</Text>
            <Text>Data stays in your browser.</Text>
          </Flex>
        </VStack>
      </Container>
      <PWAUpdatePrompt />
      <PWAInstallPrompt />
    </Box>
  )
}

export default App
