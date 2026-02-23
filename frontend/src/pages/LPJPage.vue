<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { formatTanggalPendek, formatRupiah, formatWaktuRelatif } from '@/utils/formatters'
import api from '@/services/api'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BasePagination from '@/components/ui/BasePagination.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { ChartBarSquareIcon, DocumentCheckIcon, PlusIcon, CurrencyDollarIcon, BanknotesIcon } from '@heroicons/vue/24/outline'

const auth = useAuthStore()
const toast = useToast()

const data = ref([])
const meta = ref({ currentPage: 1, total: 0, lastPage: 1 })
const loading = ref(true)
const params = ref({ page: 1, perPage: 15, search: '', status: '' })

let searchTimeout
const onSearch = () => { clearTimeout(searchTimeout); searchTimeout = setTimeout(fetchData, 500) }

// Modals
const showForm = ref(false)
const showVerify = ref(false)
const isEdit = ref(false)
const selectedLpj = ref(null)

const form = ref({
  namaKegiatan: '',
  tanggalPelaksanaan: '',
  divisiPelaksana: '',
  totalAnggaran: 0,
  realisasiAnggaran: 0,
  keterangan: '',
})
const file = ref(null)
const verifyNote = ref('')

onMounted(fetchData)
watch(() => params.value.status, fetchData)

async function fetchData() {
  loading.value = true
  try {
    const res = await api.get('/lpj', { params: params.value })
    data.value = res.data.data
    meta.value = res.data.meta
  } catch (err) { toast.error('Gagal memuat LPJ') } 
  finally { loading.value = false }
}

const downloadFile = (id) => {
  const url = `http://localhost:3000/api/v1/lpj/${id}/download?token=${auth.token}`
  const link = document.createElement('a'); link.href = url; document.body.appendChild(link); link.click(); link.remove();
}

const openAdd = () => {
  isEdit.value = false
  form.value = { namaKegiatan: '', tanggalPelaksanaan: '', divisiPelaksana: '', totalAnggaran: 0, realisasiAnggaran: 0, keterangan: '' }
  file.value = null
  showForm.value = true
}

const openEdit = (item) => {
  isEdit.value = true
  selectedLpj.value = item
  form.value = {
    namaKegiatan: item.namaKegiatan,
    tanggalPelaksanaan: item.tanggalPelaksanaan.split('T')[0],
    divisiPelaksana: item.divisiPelaksana,
    totalAnggaran: item.totalAnggaran,
    realisasiAnggaran: item.realisasiAnggaran,
    keterangan: item.keterangan || ''
  }
  file.value = null
  showForm.value = true
}

const submitForm = async () => {
  const fd = new FormData()
  Object.keys(form.value).forEach(k => fd.append(k, form.value[k]))
  if (file.value) fd.append('file', file.value)
  
  if (!isEdit.value && !file.value) return toast.error('File berkas pendukung LPJ wajib diunggah')
  
  try {
    if (isEdit.value) await api.put(`/lpj/${selectedLpj.value.id}`, fd)
    else await api.post('/lpj', fd)
    toast.success(`Berhasil menyimpan LPJ`)
    showForm.value = false; fetchData()
  } catch(e) { toast.error(e.response?.data?.message || 'Gagal menyimpan LPJ') }
}

const doVerify = async (status) => {
  try {
    await api.post(`/lpj/${selectedLpj.value.id}/verify`, { status, catatanVerifikasi: verifyNote.value })
    toast.success(`LPJ berhasil di${status === 'direvisi' ? 'revisi' : status === 'ditolak' ? 'tolak' : 'verifikasi'}`)
    showVerify.value = false; verifyNote.value = ''; fetchData()
  } catch(e) { toast.error(e.response?.data?.message || 'Gagal memverifikasi LPJ') }
}

const confirmDelete = async (id) => {
  if (confirm('Yakin ingin menghapus dokumen LPJ ini?')) {
    try { await api.delete(`/lpj/${id}`); toast.success('LPJ dihapus'); fetchData() }
    catch(e) { toast.error('Gagal menghapus') }
  }
}

const canInput = computed(() => ['ADMIN', 'OPERATOR_ARSIP', 'SUPER_ADMIN'].includes(auth.user?.role))
const canVerify = computed(() => ['ADMIN', 'VERIFIKATOR', 'SUPER_ADMIN'].includes(auth.user?.role))
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto h-full flex flex-col z-0">
    <!-- Header -->
    <div class="flex items-center justify-between mb-6 shrink-0">
      <div>
        <h2 class="text-2xl font-bold leading-7 text-slate-900 flex items-center gap-2">
          <ChartBarSquareIcon class="w-8 h-8 text-primary-600" /> LPJ & Pelaporan
        </h2>
        <p class="mt-1 text-sm text-slate-500">Laporan Pertanggungjawaban Kegiatan dan Bukti Realisasi Keuangan</p>
      </div>
      <BaseButton v-if="canInput" variant="primary" icon="PlusIcon" @click="openAdd">Upload LPJ</BaseButton>
    </div>

    <!-- Filter & Toolbar -->
    <div class="bg-white p-4 rounded-t-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between shrink-0">
      <BaseInput v-model="params.search" @input="onSearch" type="text" placeholder="Cari Kegiatan / Divisi..." class="w-full sm:max-w-md !mb-0" />
      <BaseSelect v-model="params.status" :options="[{value:'diajukan', label:'Diajukan'}, {value:'direvisi', label:'Direvisi'}, {value:'disetujui', label:'Disetujui'}, {value:'ditolak', label:'Ditolak'}]" placeholder="Semua Status" class="w-full sm:w-48 !mb-0" />
    </div>

    <!-- Table -->
    <div class="flex-1 overflow-auto bg-white border-x border-b border-slate-200 shadow-sm rounded-b-xl relative">
      <div v-if="loading && data.length===0" class="p-10 flex justify-center"><svg class="animate-spin h-8 w-8 text-primary-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>
      
      <table v-else class="min-w-full divide-y divide-slate-200">
        <thead class="bg-slate-50 sticky top-0 z-10">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Kegiatan & Divisi</th>
            <th class="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Total Anggaran</th>
            <th class="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Realisasi</th>
            <th class="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status & Peninjau</th>
            <th class="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 bg-white">
          <tr v-for="item in data" :key="item.id" class="hover:bg-slate-50/50">
            <td class="px-6 py-4">
              <div class="text-sm font-semibold text-slate-900">{{ item.namaKegiatan }}</div>
              <div class="text-xs text-slate-500 mt-0.5">Pelaksana: {{ item.divisiPelaksana }} &bull; {{ formatTanggalPendek(item.tanggalPelaksanaan) }}</div>
            </td>
            <td class="px-6 py-4 text-right">
              <span class="text-sm font-medium text-slate-600 font-mono">{{ formatRupiah(item.totalAnggaran) }}</span>
            </td>
            <td class="px-6 py-4 text-right">
              <span class="text-sm font-bold font-mono" :class="item.realisasiAnggaran > item.totalAnggaran ? 'text-red-600' : 'text-emerald-600'">{{ formatRupiah(item.realisasiAnggaran) }}</span>
            </td>
            <td class="px-6 py-4">
              <div class="flex flex-col gap-1 items-start">
                <span :class="{'bg-yellow-100 text-yellow-800': item.status==='diajukan', 'bg-blue-100 text-blue-800': item.status==='direvisi', 'bg-emerald-100 text-emerald-800': item.status==='disetujui', 'bg-red-100 text-red-800': item.status==='ditolak'}" class="inline-flex px-2 py-0.5 rounded text-xs font-medium uppercase tracking-wider">
                  {{ item.status }}
                </span>
                <span v-if="item.verifikator" class="text-[10px] text-slate-400">Diperiksa: {{ item.verifikator.name }}</span>
                <div v-if="item.catatanVerifikasi" class="text-[11px] text-slate-600 bg-slate-100 p-1.5 rounded mt-1 border border-slate-200 line-clamp-2 max-w-[200px]" :title="item.catatanVerifikasi">
                  Catatan: {{ item.catatanVerifikasi }}
                </div>
              </div>
            </td>
            <td class="px-6 py-4 text-right text-sm">
              <div class="flex items-center justify-end gap-2">
                <button @click="downloadFile(item.id)" title="Unduh File Berkas" class="p-1.5 text-slate-400 hover:text-primary-600 bg-white shadow-sm border border-slate-200 rounded-md"><ArrowDownTrayIcon class="h-4 w-4"/></button>
                <button v-if="canVerify && item.status !== 'disetujui'" @click="selectedLpj=item; showVerify=true;" title="Verifikasi Laporan" class="p-1.5 text-slate-400 hover:text-emerald-600 bg-white shadow-sm border border-slate-200 rounded-md"><DocumentCheckIcon class="h-4 w-4"/></button>
                <button v-if="canInput && (item.status === 'diajukan' || item.status === 'direvisi')" @click="openEdit(item)" title="Edit Metadata" class="p-1.5 text-slate-400 hover:text-blue-600 bg-white shadow-sm border border-slate-200 rounded-md">✏️</button>
                <button v-if="auth.isSuperAdmin" @click="confirmDelete(item.id)" title="Hapus LPJ" class="p-1.5 text-slate-400 hover:text-red-600 bg-white shadow-sm border border-slate-200 rounded-md">🗑️</button>
              </div>
            </td>
          </tr>
          <tr v-if="data.length === 0 && !loading"><td colspan="5" class="py-12 text-center text-slate-500">Tidak ada data pelaporan LPJ</td></tr>
        </tbody>
      </table>
    </div>
    
    <BasePagination :current-page="meta.currentPage" :last-page="meta.lastPage" :total="meta.total" :per-page="meta.perPage" @update:page="p => { params.page = p; fetchData() }" class="mt-4 shrink-0 rounded-xl" v-if="meta.total > 0"/>

    <!-- Form Modal (Add/Edit) -->
    <BaseModal :show="showForm" :title="isEdit ? 'Ubah Data LPJ' : 'Unggah LPJ Baru'" @close="showForm = false">
      <form @submit.prevent="submitForm" class="space-y-4">
        <div class="flex gap-4">
          <BaseInput v-model="form.namaKegiatan" label="Nama Kegiatan" required class="flex-1" />
          <BaseInput v-model="form.tanggalPelaksanaan" type="date" label="Tanggal Pelaksanaan" required />
        </div>
        <BaseInput v-model="form.divisiPelaksana" label="Divisi/Pihak Pelaksana" required />
        
        <div class="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><BanknotesIcon class="w-4 h-4"/>Total Anggaran Diminta</label>
            <input v-model="form.totalAnggaran" type="number" required class="input-field font-mono" />
          </div>
          <div>
            <label class="block text-sm font-medium text-emerald-700 mb-1 flex items-center gap-1"><CurrencyDollarIcon class="w-4 h-4"/>Realisasi Anggaran</label>
            <input v-model="form.realisasiAnggaran" type="number" required class="input-field font-mono text-emerald-700" />
          </div>
        </div>

        <BaseInput v-model="form.keterangan" type="textarea" label="Keterangan Ringkas" rows="2" />

        <div class="p-4 border border-dashed border-slate-300 rounded-xl bg-slate-50">
          <label class="block text-sm font-medium text-slate-700 mb-2">Unggah PDF Berkas LPJ / Kuitansi Realisasi</label>
          <input type="file" @change="e => file = e.target.files[0]" accept="application/pdf" :required="!isEdit" class="text-sm border border-slate-300 rounded-lg w-full bg-white file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100" />
          <p v-if="isEdit" class="text-xs text-slate-500 mt-2">*Biarkan kosong jika tidak ingin mengubah file PDF.</p>
        </div>

        <div class="flex justify-end pt-4 mt-6 border-t border-slate-200">
          <BaseButton variant="primary" type="submit">{{ isEdit ? 'Simpan Perubahan' : 'Unggah dan Ajukan' }}</BaseButton>
        </div>
      </form>
    </BaseModal>

    <!-- Verification Modal -->
    <BaseModal :show="showVerify" title="Tinjauan Verifikasi LPJ" @close="showVerify = false">
      <div v-if="selectedLpj" class="space-y-4">
        <div class="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm mb-4 border border-blue-100">
          Meninjau kegiatan: <strong>{{ selectedLpj.namaKegiatan }}</strong>. Pastikan file evidensi telah diunduh dan diperiksa kesesuaiannya dengan nilai realisasi <strong>{{ formatRupiah(selectedLpj.realisasiAnggaran) }}</strong>.
        </div>
        
        <BaseInput v-model="verifyNote" type="textarea" label="Catatan Peninjauan Terhadap LPJ" placeholder="Wajib diisi jika revisi atau tolak..." rows="3" />
        
        <div class="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200">
          <BaseButton variant="danger" @click="() => !verifyNote ? toast.error('Isi catatan penolakan') : doVerify('ditolak')">Tolak Permanen</BaseButton>
          <BaseButton variant="secondary" @click="() => !verifyNote ? toast.error('Isi catatan revisi') : doVerify('direvisi')">Kembalikan (Revisi)</BaseButton>
          <BaseButton variant="primary" @click="doVerify('disetujui')">Setujui LPJ (Valid)</BaseButton>
        </div>
      </div>
    </BaseModal>

  </div>
</template>
