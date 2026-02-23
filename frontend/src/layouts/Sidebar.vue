<script setup>
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import { computed } from 'vue'
import { 
  HomeIcon, DocumentPlusIcon, FolderIcon, 
  ArrowPathRoundedSquareIcon, ChartBarSquareIcon, 
  Cog8ToothIcon, UsersIcon, ChartPieIcon
} from '@heroicons/vue/24/outline'

const uiStore = useUiStore()
const authStore = useAuthStore()
const route = useRoute()

const navigation = computed(() => {
  const role = authStore.user?.role
  const items = [
    { name: 'Dashboard', href: '/', icon: HomeIcon, current: route.path === '/' },
    { name: 'Workspace Input', href: '/workspace', icon: DocumentPlusIcon, current: route.path.startsWith('/workspace'), roles: ['ADMIN', 'OPERATOR_ARSIP'] },
    { name: 'Daftar Arsip', href: '/arsip', icon: FolderIcon, current: route.path === '/arsip' || (route.path.startsWith('/arsip/') && route.path !== '/arsip/tambah') },
    { name: 'Peminjaman', href: '/peminjaman', icon: ArrowPathRoundedSquareIcon, current: route.path.startsWith('/peminjaman') },
    { name: 'LPJ (Laporan)', href: '/lpj', icon: ChartBarSquareIcon, current: route.path.startsWith('/lpj'), roles: ['SUPER_ADMIN', 'ADMIN', 'OPERATOR_ARSIP', 'VERIFIKATOR'] },
  ]

  const adminItems = [
    { name: 'Laporan Berkala', href: '/laporan', icon: ChartPieIcon, current: route.path.startsWith('/laporan'), roles: ['SUPER_ADMIN', 'ADMIN'] },
    { name: 'Master Data', href: '/master', icon: Cog8ToothIcon, current: route.path.startsWith('/master'), roles: ['SUPER_ADMIN', 'ADMIN'] },
    { name: 'Manajemen User', href: '/users', icon: UsersIcon, current: route.path.startsWith('/users'), roles: ['SUPER_ADMIN', 'ADMIN'] },
  ]

  return {
    main: items.filter(item => !item.roles || item.roles.includes(role)),
    admin: adminItems.filter(item => !item.roles || item.roles.includes(role))
  }
})
</script>

<template>
  <div :class="['flex h-full flex-col bg-itcc-navy border-r border-itcc-border transition-all duration-300 ease-in-out', uiStore.sidebarCollapsed ? 'w-20' : 'w-64']">
    
    <!-- Logo -->
    <div class="flex h-16 shrink-0 items-center justify-center border-b border-itcc-border">
      <div v-if="!uiStore.sidebarCollapsed" class="flex items-center gap-3 w-full px-6">
        <div class="h-8 w-8 rounded bg-itcc-accent flex items-center justify-center text-white font-bold text-lg">A</div>
        <span class="text-white font-semibold text-lg tracking-wide">ArSIP <span class="text-itcc-accent">Digital</span></span>
      </div>
      <div v-else class="h-10 w-10 rounded bg-itcc-accent flex items-center justify-center text-white font-bold text-xl">
        A
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 space-y-1 px-3 py-4 overflow-y-auto custom-scrollbar">
      <div class="space-y-1">
        <router-link v-for="item in navigation.main" :key="item.name" :to="item.href"
          :title="uiStore.sidebarCollapsed ? item.name : ''"
          :class="[item.current ? 'bg-itcc-surface text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white', 'group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors']">
          <component :is="item.icon" :class="[item.current ? 'text-itcc-accent' : 'text-slate-400 group-hover:text-slate-300', 'flex-shrink-0 h-6 w-6 transition-colors']" aria-hidden="true" />
          <span v-if="!uiStore.sidebarCollapsed" class="ml-3 truncate">{{ item.name }}</span>
        </router-link>
      </div>

      <div v-if="navigation.admin.length > 0" class="mt-8 pt-4 border-t border-itcc-border/50">
        <div v-if="!uiStore.sidebarCollapsed" class="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Administrasi</div>
        <div class="space-y-1">
          <router-link v-for="item in navigation.admin" :key="item.name" :to="item.href"
            :title="uiStore.sidebarCollapsed ? item.name : ''"
            :class="[item.current ? 'bg-itcc-surface text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white', 'group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors']">
            <component :is="item.icon" :class="[item.current ? 'text-itcc-accent' : 'text-slate-400 group-hover:text-slate-300', 'flex-shrink-0 h-6 w-6 transition-colors']" aria-hidden="true" />
            <span v-if="!uiStore.sidebarCollapsed" class="ml-3 truncate">{{ item.name }}</span>
          </router-link>
        </div>
      </div>
    </nav>

    <!-- Toggle Collapse -->
    <div class="border-t border-itcc-border p-4 flex justify-end">
      <button @click="uiStore.toggleSidebar" class="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors focus:outline-none">
        <svg v-if="!uiStore.sidebarCollapsed" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
        </svg>
        <svg v-else class="w-5 h-5 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-itcc-border rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-500; }
</style>
