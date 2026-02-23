<script setup>
import { onMounted, onUnmounted } from 'vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: '' },
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg', 'xl'].includes(v) },
  hideClose: { type: Boolean, default: false }
})

const emit = defineEmits(['close'])

const close = () => {
  if (!props.hideClose) emit('close')
}

// Close on ESC
const onKeydown = (e) => {
  if (e.key === 'Escape' && props.show) close()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport defer to="body">
    <Transition name="fade">
      <div v-show="show" class="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" @click="close"></div>

        <!-- Modal Panel -->
        <div class="flex min-h-screen items-center justify-center p-4 text-center sm:p-0">
          <Transition name="scale">
            <div v-show="show" 
              :class="[
                'relative transform overflow-hidden rounded-xl bg-white text-left shadow-xl transition-all sm:my-8 w-full',
                {
                  'max-w-md': size === 'sm',
                  'max-w-lg': size === 'md',
                  'max-w-2xl': size === 'lg',
                  'max-w-4xl': size === 'xl',
                }
              ]">
              
              <!-- Header -->
              <div v-if="title || !hideClose" class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h3 class="text-lg font-semibold text-slate-800" id="modal-title">{{ title }}</h3>
                <button v-if="!hideClose" @click="close" class="text-slate-400 hover:text-slate-500 focus:outline-none">
                  <span class="sr-only">Tutup</span>
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <!-- Body -->
              <div class="px-6 py-4">
                <slot></slot>
              </div>
              
              <!-- Footer slot if needed -->
              <div v-if="$slots.footer" class="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end gap-3 rounded-b-xl">
                <slot name="footer"></slot>
              </div>

            </div>
          </Transition>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.scale-enter-active, .scale-leave-active { transition: all 0.2s ease; }
.scale-enter-from, .scale-leave-to { opacity: 0; transform: scale(0.95) translateY(-20px); }
</style>
