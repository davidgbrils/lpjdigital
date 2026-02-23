import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import api from '@/services/api'

export const useArsipStore = defineStore('arsip', () => {
  const arsips = ref([])
  const currentArsip = ref(null)
  const pagination = ref({ currentPage: 1, lastPage: 1, total: 0, perPage: 20 })
  const filters = reactive({
    search: '', jenisDokumenId: '', divisiId: '', klasifikasiId: '',
    status: '', klasifikasiKeamanan: '', tanggalDari: '', tanggalSampai: '',
    ruanganId: '', rak: '', nomorBoks: '', dibuatOleh: '',
    sortBy: 'createdAt', sortOrder: 'desc', page: 1, perPage: 20,
  })
  const loading = ref(false)
  const submitting = ref(false)
  const error = ref('')

  let debounceTimer = null

  async function fetchArsips() {
    loading.value = true
    error.value = ''
    try {
      const params = {}
      Object.entries(filters).forEach(([k, v]) => { if (v !== '' && v !== null) params[k] = v })
      const res = await api.get('/arsips', { params })
      arsips.value = res.data.data
      pagination.value = res.data.meta
    } catch (e) {
      error.value = e.response?.data?.message || 'Gagal memuat arsip'
    } finally {
      loading.value = false
    }
  }

  async function fetchArsip(id) {
    loading.value = true
    try {
      const res = await api.get(`/arsips/${id}`)
      currentArsip.value = res.data.data
      return res.data.data
    } finally { loading.value = false }
  }

  async function createArsip(formData) {
    submitting.value = true
    try {
      const res = await api.post('/arsips', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      return res.data.data
    } finally { submitting.value = false }
  }

  async function updateArsip(id, formData) {
    submitting.value = true
    try {
      const res = await api.put(`/arsips/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      return res.data.data
    } finally { submitting.value = false }
  }

  async function deleteArsip(id) {
    await api.delete(`/arsips/${id}`)
    arsips.value = arsips.value.filter(a => a.id !== id)
  }

  async function bulkDelete(ids) {
    await api.delete('/arsips/bulk', { data: { ids } })
    arsips.value = arsips.value.filter(a => !ids.includes(a.id))
  }

  async function verifyArsip(id) {
    return (await api.post(`/arsips/${id}/verify`)).data
  }

  async function rejectVerify(id, catatanVerifikasi) {
    return (await api.post(`/arsips/${id}/reject-verify`, { catatanVerifikasi })).data
  }

  function setFilter(key, value) {
    filters[key] = value
    filters.page = 1
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(fetchArsips, 300)
  }

  function resetFilters() {
    Object.assign(filters, {
      search: '', jenisDokumenId: '', divisiId: '', klasifikasiId: '',
      status: '', klasifikasiKeamanan: '', tanggalDari: '', tanggalSampai: '',
      ruanganId: '', rak: '', nomorBoks: '', dibuatOleh: '',
      sortBy: 'createdAt', sortOrder: 'desc', page: 1, perPage: 20,
    })
    fetchArsips()
  }

  return { arsips, currentArsip, pagination, filters, loading, submitting, error, fetchArsips, fetchArsip, createArsip, updateArsip, deleteArsip, bulkDelete, verifyArsip, rejectVerify, setFilter, resetFilters }
})
