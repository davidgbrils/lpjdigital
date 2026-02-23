import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/services/api'

export const useMasterDataStore = defineStore('masterData', () => {
  const klasifikasis = ref([])
  const jenisDokumens = ref([])
  const divisis = ref([])
  const gedungs = ref([])
  const ruangans = ref([])
  const loaded = ref(false)

  async function loadAll() {
    if (loaded.value) return
    try {
      const res = await api.get('/master/dropdown')
      klasifikasis.value = res.data.data.klasifikasis
      jenisDokumens.value = res.data.data.jenisDokumens
      divisis.value = res.data.data.divisis
      gedungs.value = res.data.data.gedungs
      ruangans.value = res.data.data.ruangans
      loaded.value = true
    } catch (e) {
      console.error('Failed to load master data:', e)
    }
  }

  function getSubKlasifikasis(parentId) {
    return klasifikasis.value.filter(k => k.parentId === parentId)
  }

  function getKlasifikasiByLevel(level) {
    return klasifikasis.value.filter(k => k.level === level)
  }

  function getRuangansByGedung(gedungId) {
    return ruangans.value.filter(r => r.gedungId === gedungId)
  }

  async function checkNomorDokumen(nomor, excludeId) {
    const params = { nomor }
    if (excludeId) params.excludeId = excludeId
    const res = await api.get('/master/dropdown/check-nomor', { params })
    return res.data.data.available
  }

  function invalidate() {
    loaded.value = false
  }

  return { klasifikasis, jenisDokumens, divisis, gedungs, ruangans, loaded, loadAll, getSubKlasifikasis, getKlasifikasiByLevel, getRuangansByGedung, checkNomorDokumen, invalidate }
})
