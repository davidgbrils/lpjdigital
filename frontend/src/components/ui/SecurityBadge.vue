<script setup>
import { computed } from 'vue'
import { KLASIFIKASI_KEAMANAN } from '@/utils/constants'

const props = defineProps({
  level: { type: String, required: true }
})

const badgeConfig = computed(() => KLASIFIKASI_KEAMANAN[props.level] || KLASIFIKASI_KEAMANAN.biasa)
</script>

<template>
  <span :class="['inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide border', badgeConfig.color, badgeConfig.color.replace('bg-', 'border-').replace('100', '200')]">
    <svg v-if="badgeConfig.level > 0" class="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path v-if="badgeConfig.level === 3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
    {{ badgeConfig.label }}
  </span>
</template>
