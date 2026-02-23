<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Sidebar from './Sidebar.vue'
import Topbar from './Topbar.vue'
import BaseToast from '@/components/ui/BaseToast.vue'
import { useNotifStore } from '@/stores/notif'

const auth = useAuthStore()
const router = useRouter()
const notif = useNotifStore()

onMounted(async () => {
  if (!auth.isLoggedIn) {
    router.push('/login')
  } else {
    notif.startPolling()
  }
})
</script>

<template>
  <div class="h-screen flex overflow-hidden bg-slate-50">
    <!-- Sidebar -->
    <Sidebar />

    <!-- Main Content -->
    <div class="flex-1 flex flex-col w-0 overflow-hidden">
      <!-- Topbar -->
      <Topbar />

      <!-- Page Content -->
      <main class="flex-1 relative overflow-y-auto focus:outline-none">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>

    <!-- Global Toasts -->
    <BaseToast />
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
