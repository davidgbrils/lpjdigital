<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, required: true }, // from STATUS_ARSIP or STATUS_PEMINJAMAN
  type: { type: String, default: 'arsip' } // arsip, peminjaman
})

const config = computed(() => {
  if (props.type === 'arsip') {
    const { STATUS_ARSIP } = require('@/utils/constants')
    return STATUS_ARSIP[props.status] || { label: props.status, color: 'bg-slate-100 text-slate-800', dot: 'bg-slate-500' }
  } else {
    const { STATUS_PEMINJAMAN } = require('@/utils/constants')
    return STATUS_PEMINJAMAN[props.status] || { label: props.status, color: 'bg-slate-100 text-slate-800' }
  }
})
</script>

<template>
  <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', config.color]">
    <span v-if="config.dot" :class="['w-1.5 h-1.5 rounded-full mr-1.5', config.dot]"></span>
    {{ config.label }}
  </span>
</template>
