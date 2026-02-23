<script setup>
import { computed } from 'vue'
import { ROLE_LABELS } from '@/utils/constants'

const props = defineProps({
  role: { type: String, required: true }
})

const badgeConfig = computed(() => ROLE_LABELS[props.role] || { label: props.role, color: 'bg-slate-100 text-slate-600' })
</script>

<template>
  <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', badgeConfig.color]">
    <span v-if="badgeConfig.dot" :class="['w-1.5 h-1.5 rounded-full mr-1.5', badgeConfig.dot]"></span>
    {{ badgeConfig.label }}
  </span>
</template>
