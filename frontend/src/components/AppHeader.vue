<script setup>
import { useRoute } from 'vue-router'

defineProps({ user: Object })
defineEmits(['toggle-sidebar'])

const route = useRoute()

const pageTitle = {
  Dashboard: 'Dashboard',
  Documents: 'Arsip Dokumen',
  Workspace: 'Workspace',
  WorkspaceEdit: 'Edit Dokumen',
  DocumentDetail: 'Detail Dokumen'
}
</script>

<template>
  <header class="sticky top-0 z-30 flex items-center justify-between h-16 px-6 border-b border-surface-700/30 bg-surface-950/80 backdrop-blur-xl">
    <div class="flex items-center gap-4">
      <button @click="$emit('toggle-sidebar')" class="lg:hidden p-2 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-colors">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
      </button>
      <div>
        <h1 class="text-lg font-semibold text-white">{{ pageTitle[route.name] || route.name }}</h1>
      </div>
    </div>

    <div class="flex items-center gap-4">
      <!-- User Info -->
      <div class="flex items-center gap-3">
        <div class="text-right hidden sm:block">
          <p class="text-sm font-medium text-white">{{ user?.name }}</p>
          <p class="text-xs text-surface-400">{{ user?.role?.replace('_', ' ') }}</p>
        </div>
        <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-md">
          <span class="text-sm font-bold text-white">{{ user?.name?.charAt(0) || 'U' }}</span>
        </div>
      </div>
    </div>
  </header>
</template>
