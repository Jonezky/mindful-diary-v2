import { useEffect, useState } from 'react'
import { track } from '../lib/analytics'
import {
  Box,
  Button,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface PWAInstallState {
  visitCount: number
  promptCount: number
  lastShownAt: number | null
  dismissed: boolean
}

const STORAGE_KEY = 'pwa_install_state'
const SESSION_KEY = 'pwa_visit_counted'
const INTERVAL_DAYS = 14

const defaultState = (): PWAInstallState => ({
  visitCount: 0,
  promptCount: 0,
  lastShownAt: null,
  dismissed: false,
})

const loadState = (): PWAInstallState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return { ...defaultState(), ...JSON.parse(raw) }
  } catch {
    return defaultState()
  }
}

const saveState = (state: PWAInstallState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const isMobileDevice = (): boolean => {
  const ua = navigator.userAgent
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || window.innerWidth <= 768
}

const daysSince = (ts: number | null): number => {
  if (ts === null) return Infinity
  return (Date.now() - ts) / (1000 * 60 * 60 * 24)
}

const shouldShowPrompt = (state: PWAInstallState): boolean => {
  if (state.dismissed) return false

  const { visitCount, promptCount, lastShownAt } = state

  if (promptCount === 0) return visitCount >= 2
  if (promptCount === 1) return visitCount >= 3
  if (promptCount === 2) return daysSince(lastShownAt) >= INTERVAL_DAYS
  if (promptCount === 3) return daysSince(lastShownAt) >= INTERVAL_DAYS
  return false
}

const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [installState, setInstallState] = useState<PWAInstallState>(defaultState)

  useEffect(() => {
    if (!isMobileDevice()) return

    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    ) {
      setIsInstalled(true)
      return
    }

    const state = loadState()

    if (!sessionStorage.getItem(SESSION_KEY)) {
      state.visitCount += 1
      sessionStorage.setItem(SESSION_KEY, '1')
      saveState(state)
    }

    setInstallState(state)

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const current = loadState()
      if (shouldShowPrompt(current)) {
        setDeferredPrompt(e as BeforeInstallPromptEvent)
        setIsVisible(true)
        track('pwa_install_prompted')
      }
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setIsVisible(false)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === 'accepted') {
      setIsInstalled(true)
      setIsVisible(false)
      track('pwa_installed')
    } else {
      recordDismissal()
    }

    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    recordDismissal()
    setIsVisible(false)
  }

  const handleNeverAsk = () => {
    const next = { ...loadState(), dismissed: true }
    saveState(next)
    setInstallState(next)
    setIsVisible(false)
  }

  const recordDismissal = () => {
    const current = loadState()
    const next: PWAInstallState = {
      ...current,
      promptCount: current.promptCount + 1,
      lastShownAt: Date.now(),
    }
    if (next.promptCount >= 4) {
      next.dismissed = true
    }
    saveState(next)
    setInstallState(next)
  }

  const isLastPrompt = installState.promptCount >= 3

  if (isInstalled || !isVisible || !deferredPrompt) return null

  return (
    <Box
      position="fixed"
      bottom={4}
      left="50%"
      transform="translateX(-50%)"
      zIndex={999}
      maxW="400px"
      w="calc(100% - 32px)"
      bg="white"
      borderRadius="soft"
      p={4}
      boxShadow="soft"
      border="1px solid"
      borderColor="sage.200"
    >
      <VStack gap={3} align="stretch">
        <Text fontWeight="600" fontSize="sm" color="sage.900">
          Install Mindful Diary
        </Text>
        <Text fontSize="sm" color="sage.600">
          Add this app to your home screen for quick access and a better
          experience.
        </Text>
        <HStack gap={2} justify="flex-end">
          {isLastPrompt && (
            <Button
              size="sm"
              variant="ghost"
              colorPalette="sage"
              onClick={handleNeverAsk}
            >
              Don't ask again
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            colorPalette="sage"
            onClick={handleDismiss}
          >
            Not now
          </Button>
          <Button size="sm" colorPalette="sage" onClick={handleInstall}>
            Install
          </Button>
        </HStack>
      </VStack>
    </Box>
  )
}

export default PWAInstallPrompt
