import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/services/api'
import { KLASIFIKASI_KEAMANAN } from '@/utils/constants'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)

  // Getters
  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(user.value?.role))
  const isSuperAdmin = computed(() => user.value?.role === 'SUPER_ADMIN')
  const isOperator = computed(() => user.value?.role === 'OPERATOR_ARSIP')
  const canVerify = computed(() => ['ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'].includes(user.value?.role))
  const canManageMaster = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(user.value?.role))
  const canInputArsip = computed(() => ['ADMIN', 'OPERATOR_ARSIP'].includes(user.value?.role))

  const accessibleSecurityLevels = computed(() => {
    const role = user.value?.role
    if (role === 'SUPER_ADMIN') return ['biasa', 'terbatas', 'rahasia', 'sangat_rahasia']
    if (['ADMIN', 'OPERATOR_ARSIP', 'VERIFIKATOR'].includes(role)) return ['biasa', 'terbatas', 'rahasia']
    return ['biasa']
  })

  // Actions
  async function login(credentials) {
    const res = await api.post('/auth/login', credentials)
    token.value = res.data.data.token
    user.value = res.data.data.user
    localStorage.setItem('arsip_token', token.value)
    localStorage.setItem('arsip_user', JSON.stringify(user.value))
    return res.data
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('arsip_token')
    localStorage.removeItem('arsip_user')
  }

  async function initAuth() {
    const savedToken = localStorage.getItem('arsip_token')
    const savedUser = localStorage.getItem('arsip_user')
    if (savedToken && savedUser) {
      token.value = savedToken
      user.value = JSON.parse(savedUser)
      try {
        const res = await api.get('/auth/me')
        user.value = res.data.data
        localStorage.setItem('arsip_user', JSON.stringify(user.value))
      } catch {
        logout()
      }
    }
  }

  async function updateProfile(data) {
    const res = await api.put('/auth/profile', data)
    user.value = { ...user.value, ...res.data.data }
    localStorage.setItem('arsip_user', JSON.stringify(user.value))
    return res.data
  }

  async function changePassword(data) {
    return (await api.put('/auth/change-password', data)).data
  }

  return { user, token, isLoggedIn, isAdmin, isSuperAdmin, isOperator, canVerify, canManageMaster, canInputArsip, accessibleSecurityLevels, login, logout, initAuth, updateProfile, changePassword }
})
