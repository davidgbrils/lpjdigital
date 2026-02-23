<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'primary', validator: v => ['primary', 'secondary', 'danger', 'ghost'].includes(v) },
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg'].includes(v) },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
  icon: { type: Object, default: null } // Usage example with heroicons
})

const btnClasses = computed(() => {
  return [
    'btn',
    `btn-${props.variant}`,
    {
      'px-3 py-1.5 text-xs': props.size === 'sm',
      'px-4 py-2 text-sm': props.size === 'md',
      'px-6 py-3 text-base': props.size === 'lg',
      'w-full': props.block,
      'opacity-75 cursor-wait': props.loading
    }
  ]
})
</script>

<template>
  <button :type="type" :class="btnClasses" :disabled="disabled || loading">
    <svg v-if="loading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <component v-else-if="icon" :is="icon" class="w-5 h-5 mr-2 -ml-1" />
    <slot></slot>
  </button>
</template>
