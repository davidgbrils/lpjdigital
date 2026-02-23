import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export const useNotifStore = defineStore('notif', () => {
  const notifikasis = ref([])
  const unreadCount = ref(0)
  let pollInterval = null

  async function fetchUnreadCount() {
    try {
      const res = await api.get('/notifikasi/unread-count')
      unreadCount.value = res.data.data
    } catch { /* silent */ }
  }

  async function fetchNotifikasis(page = 1) {
    const res = await api.get('/notifikasi', { params: { page, perPage: 20 } })
    notifikasis.value = res.data.data
    return res.data
  }

  function startPolling() {
    fetchUnreadCount()
    pollInterval = setInterval(fetchUnreadCount, 30000) // 30 detik
  }

  function stopPolling() {
    if (pollInterval) clearInterval(pollInterval)
    pollInterval = null
  }

  async function markRead(id) {
    await api.patch(`/notifikasi/${id}/mark-read`)
    const n = notifikasis.value.find(n => n.id === id)
    if (n) n.dibaca = true
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }

  async function markAllRead() {
    await api.post('/notifikasi/mark-all-read')
    notifikasis.value.forEach(n => { n.dibaca = true })
    unreadCount.value = 0
  }

  return { notifikasis, unreadCount, fetchUnreadCount, fetchNotifikasis, startPolling, stopPolling, markRead, markAllRead }
})
