<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useArsipStore } from '@/stores/arsip'
import { useMasterDataStore } from '@/stores/masterData'
import { useToast } from '@/composables/useToast'
import { usePermission } from '@/composables/usePermission'
import { formatTanggalPendek, formatRupiah } from '@/utils/formatters'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BasePagination from '@/components/ui/BasePagination.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import SecurityBadge from '@/components/ui/SecurityBadge.vue'
import { STATUS_ARSIP, KLASIFIKASI_KEAMANAN } from '@/utils/constants'
import { 
  FunnelIcon, ArrowDownTrayIcon, TrashIcon, 
  MagnifyingGlassIcon, PlusIcon, XMarkIcon
} from '@heroicons/vue/24/outline'
import api from '@/services/api'

const auth = useAuthStore()
const arsipStore = useArsipStore()
const master = useMasterDataStore()
const router = useRouter()
const toast = useToast()
const { canInput, isAdmin } = usePermission()

const showFilterBar = ref(false)
const selectedIds = ref([])
const isAllSelected = computed({
  get: () => arsipStore.arsips.length > 0 && selectedIds.value.length === arsipStore.arsips.length,
  set: (val) => { selectedIds.value = val ? arsipStore.arsips.map(a => a.id) : [] }
})

// Local Filter State mapped to Store
const filters = arsipStore.filters
const searchKeyword = ref(filters.search)

let searchTimeout
const onSearchInput = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    arsipStore.setFilter('search', searchKeyword.value)
  }, 500)
}

const toggleFilterBar = () => showFilterBar.value = !showFilterBar.value

const onFilterChange = (key, value) => {
  arsipStore.setFilter(key, value)
}

const resetAllFilters = () => {
  searchKeyword.value = ''
  arsipStore.resetFilters()
}

onMounted(() => {
  master.loadAll()
  arsipStore.fetchArsips()
})

const doExport = async () => {
  try {
    const params = {
      jenisDokumenId: filters.jenisDokumenId,
      divisiId: filters.divisiId,
      status: filters.status
    }
    const res = await api.get('/arsips/export', { params, responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `Arsip-Export-${new Date().getTime()}.xlsx`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    toast.success('Berhasil mengekspor data arsip')
  } catch (err) {
    toast.error('Gagal mengekspor data arsip')
  }
}

const confirmBulkDelete = async () => {
  if (!selectedIds.value.length) return
  if (confirm(`Yakin ingin menghapus ${selectedIds.value.length} arsip yang dipilih?`)) {
    try {
      await arsipStore.bulkDelete(selectedIds.value)
      selectedIds.value = []
      toast.success('Berhasil menghapus arsip yang dipilih')
    } catch (err) {
      toast.error('Gagal menghapus arsip')
    }
  }
}

const gotoDetail = (id) => router.push(`/arsip/${id}`)

// Dropdown options
const optJenis = computed(() => master.jenisDokumens.map(i => ({ value: i.id, label: i.nama })))
const optDivisi = computed(() => master.divisis.map(i => ({ value: i.id, label: i.nama })))
const optStatus = Object.keys(STATUS_ARSIP).map(k => ({ value: k, label: STATUS_ARSIP[k].label }))
const optKeamanan = Object.keys(KLASIFIKASI_KEAMANAN)
  .filter(k => auth.accessibleSecurityLevels.includes(k))
  .map(k => ({ value: k, label: KLASIFIKASI_KEAMANAN[k].label }))
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto z-0 h-full flex flex-col">
    <!-- Header -->
    <div class="sm:flex sm:items-center sm:justify-between mb-4 shrink-0">
      <div>
        <h2 class="text-2xl font-bold leading-7 text-slate-900 sm:truncate sm:text-3xl sm:tracking-tight">Daftar Arsip</h2>
        <p class="mt-1 text-sm text-slate-500">Pencarian, pemfilteran, dan pengelolaan arsip tersimpan.</p>
      </div>
      <div class="mt-4 flex sm:ml-4 sm:mt-0 gap-3">
        <BaseButton v-if="isAdmin" variant="secondary" icon="ArrowDownTrayIcon" @click="doExport">Ekspor Excel</BaseButton>
        <BaseButton v-if="canInput" variant="primary" @click="$router.push('/workspace')">
          <PlusIcon class="-ml-1 mr-2 h-5 w-5" aria-hidden="true" /> Tambah Arsip
        </BaseButton>
      </div>
    </div>

    <!-- Toolbar: Search & Actions -->
    <div class="bg-white p-4 rounded-t-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between shrink-0">
      <div class="relative w-full sm:max-w-md">
        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <MagnifyingGlassIcon class="h-5 w-5 text-slate-400" aria-hidden="true" />
        </div>
        <input v-model="searchKeyword" @input="onSearchInput" type="text" 
          class="block w-full rounded-lg border-0 py-2.5 pl-10 pr-3 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 sm:text-sm sm:leading-6" 
          placeholder="Cari No. Dokumen, Judul, Keterangan..." />
      </div>

      <div class="flex items-center gap-3 w-full sm:w-auto">
        <BaseButton variant="secondary" @click="toggleFilterBar" :class="{'bg-slate-100 ring-1 ring-slate-300': showFilterBar}">
          <FunnelIcon class="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
          Filter {{ (filters.jenisDokumenId || filters.divisiId || filters.status) ? '(Aktif)' : '' }}
        </BaseButton>
        
        <BaseButton v-if="selectedIds.length > 0 && isAdmin" variant="danger" icon="TrashIcon" @click="confirmBulkDelete">
          Hapus ({{ selectedIds.length }})
        </BaseButton>
      </div>
    </div>

    <!-- Collapsible Filter Bar -->
    <div v-show="showFilterBar" class="bg-slate-50 p-4 border-x border-b border-slate-200 shrink-0">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <BaseSelect v-model="filters.jenisDokumenId" label="Jenis Dokumen" :options="optJenis" @update:modelValue="v => onFilterChange('jenisDokumenId', v)" placeholder="Semua Jenis" class="mb-0" />
        <BaseSelect v-model="filters.divisiId" label="Divisi Terkait" :options="optDivisi" @update:modelValue="v => onFilterChange('divisiId', v)" placeholder="Semua Divisi" class="mb-0" />
        <BaseSelect v-model="filters.status" label="Status Arsip" :options="optStatus" @update:modelValue="v => onFilterChange('status', v)" placeholder="Semua Status" class="mb-0" />
        <BaseSelect v-model="filters.klasifikasiKeamanan" label="Tingkat Keamanan" :options="optKeamanan" @update:modelValue="v => onFilterChange('klasifikasiKeamanan', v)" placeholder="Semua Tingkat" class="mb-0" />
      </div>
      <div class="flex justify-end mt-4">
        <button @click="resetAllFilters" class="text-sm text-slate-500 hover:text-primary-600 underline">Reset Semua Filter</button>
      </div>
    </div>

    <!-- Data Table -->
    <div class="flex-1 overflow-auto bg-white border-x border-b border-slate-200 relative" :class="{'rounded-b-none border-b-0': arsipStore.pagination.total > 0}">
      <div v-if="arsipStore.loading" class="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center">
        <svg class="animate-spin h-8 w-8 text-primary-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
      </div>

      <table class="min-w-full divide-y divide-slate-200">
        <thead class="bg-slate-50 sticky top-0 z-0 shadow-sm">
          <tr>
            <th scope="col" class="relative px-5 py-4 sm:w-12 sm:px-6">
              <input type="checkbox" v-model="isAllSelected" class="absolute left-6 top-1/2 -mt-2 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-600" />
            </th>
            <th scope="col" class="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Nomor & Judul</th>
            <th scope="col" class="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Jenis & Divisi</th>
            <th scope="col" class="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Keamanan</th>
            <th scope="col" class="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
            <th scope="col" class="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Tanggal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          <tr v-for="arsip in arsipStore.arsips" :key="arsip.id" class="hover:bg-slate-50/80 transition-colors cursor-pointer group" @click="gotoDetail(arsip.id)">
            <td class="relative px-5 sm:px-6" @click.stop>
              <div v-if="selectedIds.includes(arsip.id)" class="absolute inset-y-0 left-0 w-0.5 bg-primary-600"></div>
              <input type="checkbox" :value="arsip.id" v-model="selectedIds" class="absolute left-6 top-1/2 -mt-2 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-600" />
            </td>
            <td class="whitespace-nowrap px-3 py-4">
              <div class="flex items-center">
                <div class="h-10 w-10 flex-shrink-0 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center font-bold border border-primary-100">
                  {{ arsip.jenisDokumen?.singkatan || 'DOC' }}
                </div>
                <div class="ml-4">
                  <div class="font-semibold text-slate-900 truncate max-w-[200px] sm:max-w-sm group-hover:text-primary-600 transition-colors">{{ arsip.judulDokumen }}</div>
                  <div class="text-xs text-slate-500 font-mono mt-0.5">{{ arsip.nomorDokumen }}</div>
                </div>
              </div>
            </td>
            <td class="whitespace-nowrap px-3 py-4 text-sm text-slate-500">
              <div class="text-slate-900">{{ arsip.jenisDokumen?.nama }}</div>
              <div class="text-xs">{{ arsip.divisi?.nama }}</div>
            </td>
            <td class="whitespace-nowrap px-3 py-4 text-sm hidden md:table-cell">
              <SecurityBadge :level="arsip.klasifikasiKeamanan" />
            </td>
            <td class="whitespace-nowrap px-3 py-4 text-sm">
              <StatusBadge :status="arsip.status" />
            </td>
            <td class="whitespace-nowrap px-3 py-4 text-sm text-slate-500 hidden lg:table-cell">
              {{ formatTanggalPendek(arsip.tanggalDokumen) }}
            </td>
          </tr>
          <tr v-if="!arsipStore.loading && arsipStore.arsips.length === 0">
            <td colspan="6" class="px-6 py-12 text-center text-slate-500">
              <FolderIcon class="mx-auto h-12 w-12 text-slate-300 mb-3" />
              <p class="text-base font-semibold text-slate-900">Tidak ada arsip ditemukan</p>
              <p class="text-sm mt-1">Coba sesuaikan filter pencarian atau tambah arsip baru.</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <BasePagination 
      :current-page="arsipStore.pagination.currentPage" 
      :last-page="arsipStore.pagination.lastPage" 
      :total="arsipStore.pagination.total" 
      :per-page="arsipStore.pagination.perPage"
      @update:page="p => onFilterChange('page', p)"
      class="shrink-0"
    />
  </div>
</template>
