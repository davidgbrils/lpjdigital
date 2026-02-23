<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { formatTanggalPendek, formatWaktuRelatif } from '@/utils/formatters'
import { STATUS_PEMINJAMAN } from '@/utils/constants'
import api from '@/services/api'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BasePagination from '@/components/ui/BasePagination.vue'
import { DocumentTextIcon, FolderIcon, UserIcon, CalendarIcon, CheckCircleIcon, XCircleIcon, ClockIcon } from '@heroicons/vue/24/outline'

const auth = useAuthStore()
const toast = useToast()

const activeTab = ref('semua') // semua, menunggu, disetujui, dipinjam, selesai, ditolak
const data = ref([])
const meta = ref({ currentPage: 1, total: 0, lastPage: 1 })
const loading = ref(true)
const params = ref({ page: 1, perPage: 15, status: '' })

// Modal Actions
const actionModal = ref(false)
const actionType = ref('') // approve, reject, confirm_pickup, return
const selectedItem = ref(null)
const actionNote = ref('')
const newLoanModal = ref(false)
const searchArsipKeyword = ref('')
const searchArsipResults = ref([])
const idArsipToBorrow = ref('')
const tujuanPinjam = ref('')
const tenggatWaktu = ref('')

const tabs = [
  { id: 'semua', label: 'Semua Status' },
  { id: 'menunggu_persetujuan', label: 'Menunggu' },
  { id: 'disetujui', label: 'Disetujui' },
  { id: 'dipinjam', label: 'Sedang Dipinjam' },
  { id: 'selesai', label: 'Selesai' },
  { id: 'ditolak', label: 'Ditolak' },
]

onMounted(fetchData)

watch(activeTab, (val) => {
  params.value.status = val === 'semua' ? '' : val
  params.value.page = 1
  fetchData()
})

async function fetchData() {
  loading.value = true
  try {
    const res = await api.get('/peminjamans', { params: params.value })
    data.value = res.data.data
    meta.value = res.data.meta
  } catch (err) {
    toast.error('Gagal memuat data peminjaman')
  } finally { loading.value = false }
}

async function handleSearchArsip() {
  if (!searchArsipKeyword.value || searchArsipKeyword.value.length < 3) return
  try {
    const res = await api.get('/arsips', { params: { search: searchArsipKeyword.value, limit: 5 } })
    searchArsipResults.value = res.data.data
  } catch(e) {}
}

async function submitLoan() {
  if (!idArsipToBorrow.value || !tujuanPinjam.value || !tenggatWaktu.value) {
    return toast.error('Lengkapi semua data pengajuan')
  }
  try {
    await api.post('/peminjamans', {
      arsipId: idArsipToBorrow.value,
      tujuan: tujuanPinjam.value,
      tenggatWaktu: tenggatWaktu.value
    })
    toast.success('Pengajuan peminjaman berhasil dikirim. Menunggu persetujuan Admin.')
    newLoanModal.value = false
    fetchData()
  } catch(e) { toast.error(e.response?.data?.message || 'Gagal mengajukan pinjaman') }
}

function openActionModal(item, type) {
  selectedItem.value = item
  actionType.value = type
  actionNote.value = ''
  actionModal.value = true
}

async function submitAction() {
  if(['reject', 'return'].includes(actionType.value) && !actionNote.value) {
    return toast.error('Catatan/Keterangan wajib diisi')
  }
  
  try {
    let url = `/peminjamans/${selectedItem.value.id}`
    let payload = {}
    
    if (actionType.value === 'approve') url += '/approve'
    else if (actionType.value === 'reject') { url += '/reject'; payload = { catatan: actionNote.value } }
    else if (actionType.value === 'confirm_pickup') url += '/confirm-pickup'
    else if (actionType.value === 'return') { url += '/return'; payload = { catatanKondisi: actionNote.value } }
    
    await api.post(url, Object.keys(payload).length ? payload : undefined)
    
    toast.success(`Berhasil memproses peminjaman`)
    actionModal.value = false
    fetchData()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal memproses aksi')
  }
}

const isAdmin = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(auth.user?.role))
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto h-full flex flex-col z-0">
    <div class="sm:flex sm:items-center sm:justify-between mb-6 shrink-0">
      <div>
        <h2 class="text-2xl font-bold leading-7 text-slate-900 sm:truncate sm:text-3xl sm:tracking-tight">Sirkulasi & Peminjaman Fisik</h2>
        <p class="mt-1 text-sm text-slate-500">Kelola pengajuan, pengambilan, dan pengembalian arsip fisik.</p>
      </div>
      <div class="mt-4 flex sm:ml-4 sm:mt-0">
        <BaseButton variant="primary" @click="newLoanModal = true">+ Ajukan Peminjaman</BaseButton>
      </div>
    </div>

    <!-- Tabs -->
    <div class="mb-4 border-b border-slate-200 shrink-0">
      <nav class="-mb-px flex space-x-6 lg:space-x-8 overflow-x-auto custom-scrollbar" aria-label="Tabs">
        <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id"
          :class="[activeTab === tab.id ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700', 'whitespace-nowrap border-b-2 py-3 px-1 text-sm font-medium transition-colors']">
          {{ tab.label }}
        </button>
      </nav>
    </div>

    <!-- Data List -->
    <div class="flex-1 overflow-auto bg-white border border-slate-200 rounded-xl relative shadow-sm">
      <div v-if="loading" class="p-12 flex justify-center text-slate-400">
        <svg class="animate-spin h-8 w-8 text-primary-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
      </div>
      
      <ul v-else role="list" class="divide-y divide-slate-100">
        <li v-for="item in data" :key="item.id" class="p-5 hover:bg-slate-50 transition-colors">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-3 mb-1">
                <span class="font-mono text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded border border-slate-200">#{{ item.id.substring(0,8).toUpperCase() }}</span>
                <StatusBadge type="peminjaman" :status="item.status" />
              </div>
              <router-link :to="`/arsip/${item.arsip?.id}`" class="text-base font-bold text-primary-700 hover:underline inline-flex items-center mt-1">
                <DocumentTextIcon class="w-4 h-4 mr-1.5 text-slate-400"/> {{ item.arsip?.judulDokumen }}
              </router-link>
              <div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm text-slate-600">
                <div class="flex items-center"><UserIcon class="w-4 h-4 mr-2 text-slate-400"/> Peminjam: <span class="font-medium ml-1">{{ item.peminjam?.name }}</span></div>
                <div class="flex items-center"><CalendarIcon class="w-4 h-4 mr-2 text-slate-400"/> Tgl Pengajuan: <span class="ml-1">{{ formatTanggalPendek(item.tanggalPinjam) }}</span></div>
                <div class="flex items-start sm:col-span-2"><DocumentTextIcon class="w-4 h-4 mr-2 mt-0.5 text-slate-400 shrink-0"/> Tujuan: <span class="ml-1 text-slate-500 max-w-xl">{{ item.tujuan }}</span></div>
                
                <div v-if="item.tenggatWaktu" class="flex items-center mt-1 sm:col-span-2 text-amber-600 bg-amber-50 px-3 py-1.5 rounded-md border border-amber-100 w-fit">
                  <ClockIcon class="w-4 h-4 mr-2"/> Tenggat Pengembalian: <span class="font-medium ml-1">{{ formatTanggalPendek(item.tenggatWaktu) }}</span>
                </div>
              </div>
            </div>

            <!-- Action Buttons based on Role & Status -->
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <template v-if="item.status === 'menunggu_persetujuan' && isAdmin">
                <BaseButton size="sm" variant="primary" icon="CheckCircleIcon" @click="openActionModal(item, 'approve')">Setujui</BaseButton>
                <BaseButton size="sm" variant="danger" icon="XCircleIcon" @click="openActionModal(item, 'reject')">Tolak</BaseButton>
              </template>
              
              <template v-if="item.status === 'disetujui' && isAdmin">
                <BaseButton size="sm" variant="primary" icon="FolderIcon" @click="openActionModal(item, 'confirm_pickup')">Konfirmasi Fisik Diambil</BaseButton>
              </template>
              
              <template v-if="item.status === 'dipinjam' && isAdmin">
                <BaseButton size="sm" variant="secondary" icon="CheckCircleIcon" @click="openActionModal(item, 'return')">Proses Pengembalian</BaseButton>
              </template>
            </div>
            
          </div>
        </li>
        <li v-if="data.length === 0" class="p-12 text-center">
          <FolderIcon class="mx-auto h-12 w-12 text-slate-300" />
          <h3 class="mt-2 text-sm font-semibold text-slate-900">Tidak Ada Data Peminjaman</h3>
          <p class="mt-1 text-sm text-slate-500">Belum ada rekam jejak untuk status yang dipilih.</p>
        </li>
      </ul>
    </div>

    <!-- Pagination -->
    <BasePagination :current-page="meta.currentPage" :last-page="meta.lastPage" :total="meta.total" :per-page="meta.perPage" @update:page="p => { params.page = p; fetchData() }" class="mt-4 shrink-0 shadow-sm rounded-xl border border-slate-200" v-if="meta.total > 0"/>

    <!-- Action Modal -->
    <BaseModal :show="actionModal" :title="actionType === 'approve' ? 'Setujui Peminjaman' : actionType === 'reject' ? 'Tolak Peminjaman' : actionType === 'confirm_pickup' ? 'Konfirmasi Pengambilan Fisik' : 'Proses Pengembalian Arsip'" @close="actionModal = false">
      <div v-if="selectedItem" class="mb-4 text-slate-600">
        <p class="mb-4 text-sm">Arsip: <strong>{{ selectedItem.arsip?.judulDokumen }}</strong></p>
        
        <p v-if="actionType === 'approve'" class="text-sm">Dengan menyetujui, peminjam ({{ selectedItem.peminjam?.name }}) dapat mengambil fisik dokumen ini dari ruang arsip.</p>
        
        <p v-if="actionType === 'confirm_pickup'" class="text-sm">Konfirmasi bahwa fisik dokumen telah diserahkan dari ruang penyimpanan kepada peminjam secara fisik. Status arsip akan ditandai "Sedang Dipinjam".</p>
        
        <div v-if="actionType === 'reject'" class="space-y-2">
          <p class="text-sm text-red-600">Berikan alasan penolakan agar peminjam mengetahui penyebabnya.</p>
          <BaseInput v-model="actionNote" type="textarea" placeholder="Alasan penolakan..." required />
        </div>
        
        <div v-if="actionType === 'return'" class="space-y-2">
          <p class="text-sm">Catat kondisi arsip saat dikembalikan (misal: "Baik", "Ada robekan di halaman sampul", dll).</p>
          <BaseInput v-model="actionNote" type="textarea" placeholder="Kondisi fisik saat kembali..." required />
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="actionModal = false">Batal</BaseButton>
        <BaseButton v-if="actionType === 'reject'" variant="danger" @click="submitAction">Tolak Peminjaman</BaseButton>
        <BaseButton v-else variant="primary" @click="submitAction">Konfirmasi Proses</BaseButton>
      </template>
    </BaseModal>

    <!-- Modal Form Pinjam Baru -->
    <BaseModal :show="newLoanModal" title="Ajukan Peminjaman Fisik Baru" size="md" @close="newLoanModal = false">
      <div class="space-y-5">
        
        <div class="bg-blue-50 p-3 rounded-lg border border-blue-100 flex items-start gap-3">
          <ClockIcon class="h-6 w-6 text-blue-500 shrink-0" />
          <p class="text-sm text-blue-800">Cari arsip berdasarkan judul atau nomor, pilih arsip, lalu lengkapi detail pinjaman. Persetujuan dilakukan oleh Administrator Arsip.</p>
        </div>

        <div>
           <label class="block text-sm font-medium text-slate-700 mb-1">Cari Arsip</label>
           <input v-model="searchArsipKeyword" @input="handleSearchArsip" type="text" class="input-field mb-2" placeholder="Ketikan minimal 3 huruf..." />
           
           <div v-if="searchArsipResults.length > 0" class="border border-slate-200 rounded-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
              <div v-for="a in searchArsipResults" :key="a.id" @click="idArsipToBorrow = a.id; searchArsipResults=[]; searchArsipKeyword = a.judulDokumen" class="p-2.5 hover:bg-slate-50 cursor-pointer text-sm">
                <div class="font-medium text-slate-800">{{ a.judulDokumen }}</div>
                <div class="text-xs text-slate-500 font-mono">{{ a.nomorDokumen }}</div>
              </div>
           </div>
        </div>

        <div v-if="idArsipToBorrow" class="space-y-4">
          <BaseInput v-model="tujuanPinjam" type="textarea" label="Tujuan / Kepentingan Peminjaman" required placeholder="Jelaskan untuk apa arsip fisik ini diperlukan..." />
          <BaseInput v-model="tenggatWaktu" type="date" label="Tenggat Waktu Rencana Pengembalian" required />
        </div>

      </div>
      <template #footer>
        <BaseButton variant="ghost" @click="newLoanModal = false">Batal</BaseButton>
        <BaseButton variant="primary" @click="submitLoan" :disabled="!idArsipToBorrow">Ajukan Peminjaman</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { height: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-300 rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-400; }
</style>
