import { useUiStore } from '@/stores/ui'

/**
 * Composable for toast notifications
 */
export function useToast() {
  const ui = useUiStore()

  return {
    success: (message) => ui.addToast({ message, type: 'success' }),
    error: (message) => ui.addToast({ message, type: 'error', duration: 6000 }),
    warning: (message) => ui.addToast({ message, type: 'warning' }),
    info: (message) => ui.addToast({ message, type: 'info' }),
  }
}
