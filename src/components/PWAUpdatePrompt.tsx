import { useEffect, useState } from 'react'
import { track } from '../lib/analytics'
import {
  Box,
  Button,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react'

type UpdateSWFunction = (reloadPage?: boolean) => Promise<void>

const PWAUpdatePrompt = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [updateSW, setUpdateSW] = useState<UpdateSWFunction | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') return

    // Dynamically import the PWA register function
    import('virtual:pwa-register').then(({ registerSW }) => {
      const updateServiceWorker = registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            // Check for updates periodically
            setInterval(() => {
              registration.update()
            }, 60 * 60 * 1000) // Check every hour
          }
        },
        onNeedRefresh() {
          setUpdateAvailable(true)
        },
        onOfflineReady() {
          console.log('App ready to work offline')
        },
      })

      setUpdateSW(() => updateServiceWorker)
    })
  }, [])

  const handleUpdate = async () => {
    if (!updateSW) return
    setIsUpdating(true)
    track('pwa_update_accepted')
    try {
      await updateSW(true) // Reload page after update
    } catch (error) {
      console.error('Failed to update service worker:', error)
      setIsUpdating(false)
    }
  }

  const handleDismiss = () => {
    setUpdateAvailable(false)
  }

  if (!updateAvailable) return null

  return (
    <Box
      position="fixed"
      bottom={4}
      left="50%"
      transform="translateX(-50%)"
      zIndex={1000}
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
          Update available
        </Text>
        <Text fontSize="sm" color="sage.600">
          A new version of the app is available. Update now to get the latest
          features and improvements.
        </Text>
        <HStack gap={2} justify="flex-end">
          <Button
            size="sm"
            variant="outline"
            colorPalette="sage"
            onClick={handleDismiss}
            disabled={isUpdating}
          >
            Later
          </Button>
          <Button
            size="sm"
            colorPalette="sage"
            onClick={handleUpdate}
            disabled={isUpdating}
            loading={isUpdating}
          >
            Update now
          </Button>
        </HStack>
      </VStack>
    </Box>
  )
}

export default PWAUpdatePrompt
