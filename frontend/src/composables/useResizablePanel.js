import { ref, onMounted, onUnmounted } from 'vue'

/**
 * Composable for resizable split panels (workspace)
 */
export function useResizablePanel(options = {}) {
  const { minLeft = 360, minRight = 300, defaultRatio = 0.45, storageKey = 'panel_ratio' } = options

  const leftWidth = ref(0)
  const isResizing = ref(false)
  const containerRef = ref(null)

  let startX = 0
  let startWidth = 0

  function init() {
    const saved = localStorage.getItem(storageKey)
    const ratio = saved ? parseFloat(saved) : defaultRatio
    if (containerRef.value) {
      leftWidth.value = containerRef.value.offsetWidth * ratio
    }
  }

  function onMousedown(e) {
    isResizing.value = true
    startX = e.clientX
    startWidth = leftWidth.value
    document.addEventListener('mousemove', onMousemove)
    document.addEventListener('mouseup', onMouseup)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  function onMousemove(e) {
    if (!isResizing.value || !containerRef.value) return
    const dx = e.clientX - startX
    const newWidth = startWidth + dx
    const containerWidth = containerRef.value.offsetWidth
    leftWidth.value = Math.max(minLeft, Math.min(newWidth, containerWidth - minRight))
  }

  function onMouseup() {
    isResizing.value = false
    document.removeEventListener('mousemove', onMousemove)
    document.removeEventListener('mouseup', onMouseup)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    if (containerRef.value) {
      const ratio = leftWidth.value / containerRef.value.offsetWidth
      localStorage.setItem(storageKey, ratio.toFixed(3))
    }
  }

  onMounted(init)

  return { leftWidth, isResizing, containerRef, onMousedown }
}
