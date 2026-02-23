<script setup>
import { ref } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' }, // comma separated string e.g "penting, rahasia"
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'Ketik lalu Enter' },
})

const emit = defineEmits(['update:modelValue'])

const inputStr = ref('')

const tags = computed(() => {
  if (!props.modelValue) return []
  return props.modelValue.split(',').map(t => t.trim()).filter(Boolean)
})

import { computed } from 'vue'

const addTag = () => {
  const val = inputStr.value.trim()
  if (val && !tags.value.includes(val)) {
    const newTags = [...tags.value, val]
    emit('update:modelValue', newTags.join(', '))
  }
  inputStr.value = ''
}

const removeTag = (index) => {
  const newTags = [...tags.value]
  newTags.splice(index, 1)
  emit('update:modelValue', newTags.join(', '))
}

const removeLast = () => {
  if (inputStr.value === '' && tags.value.length > 0) {
    removeTag(tags.value.length - 1)
  }
}
</script>

<template>
  <div class="mb-4">
    <label v-if="label" class="label-text">{{ label }}</label>
    <div class="min-h-[42px] flex flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 cursor-text" @click="$refs.inputRef.focus()">
      <!-- Tags -->
      <span v-for="(tag, idx) in tags" :key="idx" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
        {{ tag }}
        <button type="button" @click.stop="removeTag(idx)" class="flex-shrink-0 ml-1.5 h-4 w-4 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-700 focus:outline-none focus:bg-slate-500 focus:text-white">
          <span class="sr-only">Remove tag</span>
          <svg class="h-2 w-2" stroke="currentColor" fill="none" viewBox="0 0 8 8"><path stroke-linecap="round" stroke-width="1.5" d="M1 1l6 6m0-6L1 7" /></svg>
        </button>
      </span>
      
      <!-- Input -->
      <input ref="inputRef" v-model="inputStr" type="text" :placeholder="tags.length === 0 ? placeholder : ''" @keydown.enter.prevent="addTag" @keydown.delete="removeLast" class="flex-1 min-w-[120px] bg-transparent outline-none text-sm placeholder-slate-400" />
    </div>
  </div>
</template>
