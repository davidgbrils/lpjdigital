<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotifStore } from '@/stores/notif'
import { MagnifyingGlassIcon, BellIcon } from '@heroicons/vue/24/outline'

const auth = useAuthStore()
const notif = useNotifStore()
const router = useRouter()
const route = useRoute()

const showDropdown = ref(false)
const showNotif = ref(false)
const searchKey = ref('')

const handleSearch = () => {
  if (searchKey.value.trim()) {
    router.push({ name: 'ArsipList', query: { search: searchKey.value } })
    searchKey.value = ''
  }
}

const toggleDropdown = () => showDropdown.value = !showDropdown.value
const toggleNotif = async () => {
  showNotif.value = !showNotif.value
  if (showNotif.value && notif.notifikasis.length === 0) {
    await notif.fetchNotifikasis()
  }
}

const handleLogout = () => {
  auth.logout()
  router.push('/login')
}

// Click outside directives
const closeDropdown = () => showDropdown.value = false
const closeNotif = () => showNotif.value = false

// Breadcrumbs formatting
const breadcrumbs = computed(() => {
  const meta = route.meta
  if (!meta.title) return []
  return [{ name: meta.title }]
})
</script>

<template>
  <header class="flex h-16 shrink-0 items-center gap-x-4 border-b border-slate-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8 z-10 w-full">
    
    <!-- Left side: Breadcrumbs focus -->
    <div class="flex flex-1">
      <div class="flex items-center gap-2 text-sm text-slate-500 font-medium">
        <template v-for="(bc, idx) in breadcrumbs" :key="idx">
          <span v-if="idx > 0" class="text-slate-400">/</span>
          <span :class="{'text-slate-800 font-semibold text-lg': idx === breadcrumbs.length - 1}">{{ bc.name }}</span>
        </template>
      </div>
    </div>

    <!-- Right side items -->
    <div class="flex items-center gap-x-4 lg:gap-x-6">
      
      <!-- Global Search -->
      <form class="relative hidden sm:block w-64 mr-2" @submit.prevent="handleSearch">
        <MagnifyingGlassIcon class="pointer-events-none absolute inset-y-0 left-0 h-full w-5 text-slate-400 ml-3" aria-hidden="true" />
        <input v-model="searchKey" class="block h-10 w-full rounded-full border-0 py-1.5 pl-10 pr-3 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-1 focus:ring-inset focus:ring-primary-600 sm:text-sm sm:leading-6 bg-slate-50" placeholder="Pencarian Cepat Arsip..." type="search" />
      </form>

      <!-- Notifications -->
      <div class="relative" v-click-outside="closeNotif">
        <button type="button" @click="toggleNotif" class="-m-2.5 p-2.5 text-slate-500 hover:text-primary-600 relative transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-full">
          <span class="sr-only">View notifications</span>
          <BellIcon class="h-6 w-6" aria-hidden="true" />
          <span v-if="notif.unreadCount > 0" class="absolute top-1 right-2 inline-flex items-center justify-center min-w-[18px] h-[18px] text-[10px] font-bold text-white bg-red-500 rounded-full px-1.5 shadow transform scale-100 animate-pulse">
            {{ notif.unreadCount > 99 ? '99+' : notif.unreadCount }}
          </span>
        </button>

        <!-- Notification Panel -->
        <transition enter-active-class="transition ease-out duration-100" enter-from-class="transform opacity-0 scale-95" enter-to-class="transform opacity-100 scale-100" leave-active-class="transition ease-in duration-75" leave-from-class="transform opacity-100 scale-100" leave-to-class="transform opacity-0 scale-95">
          <div v-if="showNotif" class="absolute right-0 z-50 mt-2.5 w-80 sm:w-96 origin-top-right rounded-xl bg-white shadow-lg ring-1 ring-slate-900/5 focus:outline-none overflow-hidden">
            <div class="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
              <h3 class="text-sm font-semibold text-slate-800">Notifikasi</h3>
              <button v-if="notif.unreadCount > 0" @click.stop="notif.markAllRead" class="text-xs font-medium text-primary-600 hover:text-primary-700">Tandai semua dibaca</button>
            </div>
            
            <div class="max-h-[320px] overflow-y-auto w-full custom-scrollbar divide-y divide-slate-100">
              <div v-if="notif.notifikasis.length === 0" class="p-8 text-center text-sm text-slate-500">
                Belum ada notifikasi
              </div>
              <router-link v-for="item in notif.notifikasis" :key="item.id" :to="item.link || '#'" @click="() => { showNotif = false; if(!item.dibaca) notif.markRead(item.id); }" :class="['block px-4 py-3 hover:bg-slate-50 transition-colors', item.dibaca ? 'opacity-70' : 'bg-primary-50/30']">
                <div class="flex items-start gap-3">
                  <div :class="['w-2 h-2 mt-1.5 rounded-full flex-shrink-0', item.dibaca ? 'bg-transparent' : 'bg-primary-500']"></div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-slate-900">{{ item.judul }}</p>
                    <p class="text-xs text-slate-500 mt-0.5 line-clamp-2">{{ item.pesan }}</p>
                    <p class="text-[11px] text-slate-400 mt-1.5">{{ new Date(item.createdAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) }}</p>
                  </div>
                </div>
              </router-link>
            </div>
          </div>
        </transition>
      </div>

      <!-- Separator -->
      <div class="hidden lg:block lg:h-6 lg:w-px lg:bg-slate-200" aria-hidden="true"></div>

      <!-- User Menu -->
      <div class="relative" v-click-outside="closeDropdown">
        <button type="button" class="-m-1.5 flex items-center p-1.5 focus:outline-none rounded-lg hover:bg-slate-50 transition-colors px-2 py-1.5" id="user-menu-button" @click="toggleDropdown">
          <span class="sr-only">Open user menu</span>
          <img v-if="auth.user?.avatar" class="h-8 w-8 rounded-full bg-slate-50 object-cover border border-slate-200" :src="`/${auth.user.avatar}`" alt="" />
          <div v-else class="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold border border-primary-200">
            {{ auth.user?.name?.charAt(0) || 'U' }}
          </div>
          <span class="hidden lg:flex lg:items-center">
            <span class="ml-3 text-sm font-medium leading-6 text-slate-700 max-w-[120px] truncate" aria-hidden="true">{{ auth.user?.name }}</span>
            <svg class="ml-2 h-4 w-4 text-slate-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" /></svg>
          </span>
        </button>

        <transition enter-active-class="transition ease-out duration-100" enter-from-class="transform opacity-0 scale-95" enter-to-class="transform opacity-100 scale-100" leave-active-class="transition ease-in duration-75" leave-from-class="transform opacity-100 scale-100" leave-to-class="transform opacity-0 scale-95">
          <div v-if="showDropdown" class="absolute right-0 z-50 mt-2.5 w-64 origin-top-right rounded-xl bg-white shadow-lg ring-1 ring-slate-900/5 focus:outline-none">
            <div class="px-4 py-3 border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
              <p class="text-sm font-semibold text-slate-800 truncate">{{ auth.user?.name }}</p>
              <p class="text-xs font-medium text-slate-500 mt-0.5 truncate">{{ auth.user?.email }}</p>
              <div class="mt-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-primary-100 text-primary-700 border border-primary-200">
                {{ auth.user?.role?.replace('_', ' ') }}
              </div>
            </div>
            <div class="p-1">
              <button @click="handleLogout" class="flex w-full items-center px-3 py-2 text-sm text-red-600 font-medium hover:bg-red-50 rounded-md transition-colors text-left">
                <svg class="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            </div>
          </div>
        </transition>
      </div>
    </div>
  </header>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-200 rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-300; }
</style>
