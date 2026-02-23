<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  error: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  rows: { type: Number, default: 3 }
})

const emit = defineEmits(['update:modelValue'])

const inputClasses = computed(() => [
  'input-field',
  { 'border-red-500 focus:border-red-500 focus:ring-red-500': props.error }
])

function onInput(e) {
  emit('update:modelValue', e.target.value)
}
</script>

<template>
  <div class="mb-4">
    <label v-if="label" class="label-text">
      {{ label }} <span v-if="required" class="text-red-500">*</span>
    </label>
    
    <textarea v-if="type === 'textarea'"
      :value="modelValue"
      @input="onInput"
      :placeholder="placeholder"
      :disabled="disabled"
      :rows="rows"
      :class="inputClasses"
    ></textarea>
    
    <input v-else
      :type="type"
      :value="modelValue"
      @input="onInput"
      :placeholder="placeholder"
      :disabled="disabled"
      :class="inputClasses"
    />
    
    <p v-if="error" class="mt-1 text-sm text-red-500">{{ error }}</p>
  </div>
</template>
