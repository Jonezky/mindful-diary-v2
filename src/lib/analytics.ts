declare global {
  interface Window {
    umami?: {
      track: (event: string, props?: Record<string, string>) => void
    }
  }
}

export const track = (
  event: string,
  props?: Record<string, string>,
): void => {
  window.umami?.track(event, props)
}
