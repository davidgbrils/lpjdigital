<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useArsipStore } from '@/stores/arsip'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { formatTanggal, formatWaktuRelatif, formatUkuranFile } from '@/utils/formatters'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import SecurityBadge from '@/components/ui/SecurityBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { DocumentTextIcon, CheckBadgeIcon, XCircleIcon, ClockIcon, ArrowDownTrayIcon, PencilSquareIcon, TrashIcon } from '@heroicons/vue/24/outline'

const route = useRoute()
const router = useRouter()
const arsipStore = useArsipStore()
const authStore = useAuthStore()
const toast = useToast()

const arsip = computed(() => arsipStore.currentArsip)
const loading = ref(true)
const logs = ref([])
const showVerifyModal = ref(false)
const showRejectModal = ref(false)
const rejectNote = ref('')
const pdfUrl = ref('')

onMounted(async () => {
  await fetchDetail()
})

watch(() => route.params.id, async (newId) => {
  if (newId) await fetchDetail()
})

const fetchDetail = async () => {
  loading.value = true
  try {
    const data = await arsipStore.fetchArsip(route.params.id)
    pdfUrl.value = `http://localhost:3000/api/v1/arsips/${data.id}/preview?token=${authStore.token}`
    
    // Fetch logs
    const api = require('@/services/api').default
    const logRes = await api.get(`/arsips/${data.id}/logs`)
    logs.value = logRes.data.data
  } catch (err) {
    toast.error('Gagal memuat detail arsip atau akses ditolak')
    router.push('/arsip')
  } finally {
    loading.value = false
  }
}

const downloadFile = () => {
  if (!arsip.value) return
  const url = `http://localhost:3000/api/v1/arsips/${arsip.value.id}/download?token=${authStore.token}`
  const link = document.createElement('a')
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
}

const doVerify = async () => {
  try {
    await arsipStore.verifyArsip(arsip.value.id)
    toast.success('Arsip berhasil diverifikasi')
    showVerifyModal.value = false
    await fetchDetail()
  } catch (err) {
    toast.error(err.response?.data?.message || 'Gagal memverifikasi arsip')
  }
}

const doReject = async () => {
  if (!rejectNote.value.trim()) return toast.warning('Catatan penolakan wajib diisi')
  try {
    await arsipStore.rejectVerify(arsip.value.id, rejectNote.value)
    toast.success('Arsip dikembalikan ke operator')
    showRejectModal.value = false
    rejectNote.value = ''
    await fetchDetail()
  } catch (err) {
    toast.error(err.response?.data?.message || 'Gagal menolak verifikasi')
  }
}

const deleteDoc = async () => {
  if (confirm('Yakin ingin menghapus arsip ini?')) {
    try {
      await arsipStore.deleteArsip(arsip.value.id)
      toast.success('Arsip berhasil dihapus')
      router.push('/arsip')
    } catch (err) {
      toast.error('Gagal menghapus arsip')
    }
  }
}

const canVerify = computed(() => {
  return arsip.value && arsip.value.status === 'draft' && ['ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'].includes(authStore.user?.role)
})

const canEdit = computed(() => {
  if (!arsip.value) return false
  if (['ADMIN', 'SUPER_ADMIN'].includes(authStore.user?.role)) return true
  if (authStore.user?.role === 'OPERATOR_ARSIP' && arsip.value.dibuatOleh === authStore.user?.id && arsip.value.status === 'draft') return true
  return false
})

const getIconAction = (act) => {
  const map = { create: '➕', update: '✏️', delete: '🗑️', view: '👁️', download: '⬇️', verify: '✅', reject_verify: '❌', pinjam: '📤', kembali: '📥' }
  return map[act] || '➡️'
}
</script>

<template>
  <div class="h-full bg-slate-50 flex flex-col pt-6 pb-0 overflow-hidden">
    
    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>

    <template v-else-if="arsip">
      <!-- Full Page Title & Actions -->
      <div class="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-6 shrink-0 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div class="flex items-center gap-3 mb-2">
            <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight tracking-tight">{{ arsip.judulDokumen }}</h1>
            <StatusBadge :status="arsip.status" />
            <SecurityBadge :level="arsip.klasifikasiKeamanan" />
          </div>
          <div class="text-sm font-mono text-primary-700 bg-primary-50 px-3 py-1 rounded inline-block">
            {{ arsip.kodeArsip }} &bull; No: {{ arsip.nomorDokumen }}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 md:mt-1">
          <BaseButton v-if="canEdit" variant="secondary" icon="PencilSquareIcon" @click="$router.push(`/workspace/${arsip.id}/edit`)">Edit</BaseButton>
          <BaseButton variant="secondary" icon="ArrowDownTrayIcon" @click="downloadFile">Unduh</BaseButton>
          <template v-if="canVerify">
            <BaseButton variant="primary" icon="CheckBadgeIcon" @click="showVerifyModal = true">Verifikasi</BaseButton>
            <BaseButton variant="danger" icon="XCircleIcon" @click="showRejectModal = true">Tolak/Kembalikan</BaseButton>
          </template>
          <BaseButton v-if="['ADMIN', 'SUPER_ADMIN'].includes(authStore.user?.role)" variant="danger" class="!px-3" @click="deleteDoc">
            <TrashIcon class="w-5 h-5" />
          </BaseButton>
        </div>
      </div>

      <!-- Split Screen Content -->
      <div class="flex-1 flex flex-col lg:flex-row min-h-0 border-t border-slate-200 bg-slate-100">
        
        <!-- Left Panel: Metadata & Logistics -->
        <div class="w-full lg:w-[450px] shrink-0 bg-white border-r border-slate-200 overflow-y-auto custom-scrollbar">
          
          <div class="p-6 space-y-8">
            <!-- Informasi Utama -->
            <section>
              <h3 class="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                <DocumentTextIcon class="w-4 h-4 text-slate-400" /> Informasi Utama
              </h3>
              <dl class="space-y-4">
                <div>
                  <dt class="text-xs font-medium text-slate-500">Tanggal Dokumen</dt>
                  <dd class="mt-1 text-sm font-semibold text-slate-900">{{ formatTanggal(arsip.tanggalDokumen) }}</dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-slate-500">Jenis Dokumen / Divisi</dt>
                  <dd class="mt-1 text-sm text-slate-900">{{ arsip.jenisDokumen?.nama }} &bull; {{ arsip.divisi?.nama }}</dd>
                </div>
                <div v-if="arsip.penulisVendor">
                  <dt class="text-xs font-medium text-slate-500">Penulis / Vendor / Asal</dt>
                  <dd class="mt-1 text-sm text-slate-900">{{ arsip.penulisVendor }}</dd>
                </div>
                <div v-if="arsip.klasifikasi">
                  <dt class="text-xs font-medium text-slate-500">Klasifikasi Arsip</dt>
                  <dd class="mt-1 text-sm text-slate-900">{{ arsip.klasifikasi.kode }} - {{ arsip.klasifikasi.nama }}</dd>
                </div>
              </dl>
            </section>

            <!-- Metadata Fisik & Lokasi -->
            <section>
              <h3 class="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4">Fisik & Lokasi</h3>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <dt class="text-xs font-medium text-slate-500">Tingkat Keaslian</dt>
                  <dd class="mt-1 text-sm capitalize text-slate-900">{{ arsip.tingkatKeaslian?.replace('_', ' ') }}</dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-slate-500">Jumlah / Satuan</dt>
                  <dd class="mt-1 text-sm text-slate-900">{{ arsip.jumlahDokumen }} {{ arsip.satuan }}</dd>
                </div>
                <div class="col-span-2 bg-slate-50 p-3 rounded-lg border border-slate-100 mt-2">
                  <dt class="text-xs font-medium text-slate-500 mb-1">Lokasi Penyimpanan FIsik</dt>
                  <dd class="text-sm font-medium text-primary-700">
                    <template v-if="arsip.ruangan">
                      {{ arsip.ruangan.gedung?.nama }} — {{ arsip.ruangan.nama }} <br/>
                      <span class="text-slate-600 font-normal">
                        Rak: {{ arsip.rak || '-' }} &bull; Shaf: {{ arsip.shaf || '-' }} &bull; Boks: {{ arsip.nomorBoks || '-' }} &bull; Folder: {{ arsip.nomorFolder || '-' }}
                      </span>
                    </template>
                    <span v-else class="text-slate-400 font-normal italic">Lokasi fisik belum ditentukan</span>
                  </dd>
                </div>
              </div>
            </section>

            <!-- Keterangan & Keyword -->
            <section v-if="arsip.keterangan || arsip.kataKunci">
              <h3 class="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4">Tambahan</h3>
              <div v-if="arsip.keterangan" class="mb-4">
                <dt class="text-xs font-medium text-slate-500">Keterangan</dt>
                <dd class="mt-1 text-sm text-slate-700 bg-yellow-50/50 p-3 rounded-lg border border-yellow-100 whitespace-pre-wrap">{{ arsip.keterangan }}</dd>
              </div>
              <div v-if="arsip.kataKunci">
                <dt class="text-xs font-medium text-slate-500 flex items-center gap-1 mb-2">Kata Kunci</dt>
                <dd class="flex flex-wrap gap-1.5">
                  <span v-for="tag in arsip.kataKunci.split(',')" :key="tag" class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-xs font-medium">
                    #{{ tag.trim() }}
                  </span>
                </dd>
              </div>
            </section>

            <!-- Log Aktivitas -->
            <section>
              <h3 class="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                <ClockIcon class="w-4 h-4 text-slate-400" /> Riwayat Aktivitas
              </h3>
              <div class="flow-root">
                <ul role="list" class="-mb-8">
                  <li v-for="(log, idx) in logs" :key="log.id">
                    <div class="relative pb-8">
                      <span v-if="idx !== logs.length - 1" class="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true"></span>
                      <div class="relative flex space-x-3">
                        <div>
                          <span class="h-8 w-8 rounded-full bg-slate-100 ring-8 ring-white flex items-center justify-center shrink-0 border border-slate-200">
                            {{ getIconAction(log.action) }}
                          </span>
                        </div>
                        <div class="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                          <div>
                            <p class="text-sm text-slate-900 font-medium">{{ log.user?.name }}</p>
                            <p class="text-xs text-slate-500 truncate mt-0.5">{{ log.keterangan }}</p>
                          </div>
                          <div class="whitespace-nowrap text-right text-xs text-slate-400 text-right">
                            <time :datetime="log.createdAt" class="block">{{ formatWaktuRelatif(log.createdAt) }}</time>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </section>

          </div>
        </div>

        <!-- Right Panel: PDF Viewer -->
        <div class="flex-1 overflow-hidden relative bg-slate-800">
          <iframe v-if="pdfUrl" :src="pdfUrl" class="w-full h-full border-0 rounded-none shadow-inner" title="PDF Viewer" sandbox="allow-scripts allow-same-origin"></iframe>
          <div v-else class="absolute inset-0 flex items-center justify-center flex-col text-slate-400">
            <DocumentTextIcon class="w-16 h-16 opacity-50 mb-4" />
            <p>File dokumen tidak tersedia untuk pratinjau</p>
          </div>
          
          <div class="absolute top-4 right-4 bg-slate-900/70 backdrop-blur px-4 py-2 rounded-lg pointer-events-none border border-slate-700/50 shadow-xl">
            <p class="text-xs text-slate-300 font-mono flex gap-3">
              <span>{{ formatUkuranFile(arsip.fileSize) }}</span>
              <span>•</span>
              <span class="truncate max-w-[200px]">{{ arsip.fileOriginalName }}</span>
            </p>
          </div>
        </div>

      </div>
    </template>

    <!-- Modal Verifikasi -->
    <BaseModal :show="showVerifyModal" title="Konfirmasi Verifikasi" @close="showVerifyModal = false">
      <div class="mb-4 text-slate-600">
        Anda akan memverifikasi arsip <strong>{{ arsip?.judulDokumen }}</strong>. Arsip ini akan menjadi aktif dan dapat diakses sesuai dengan tingkat keamanannya. Yakin ingin melanjutkan?
      </div>
      <template #footer>
        <BaseButton variant="ghost" @click="showVerifyModal = false">Batal</BaseButton>
        <BaseButton variant="primary" icon="CheckBadgeIcon" @click="doVerify">Ya, Verifikasi</BaseButton>
      </template>
    </BaseModal>

    <!-- Modal Tolak -->
    <BaseModal :show="showRejectModal" title="Tolak / Kembalikan Arsip" @close="showRejectModal = false">
      <div class="mb-4">
        <p class="text-slate-600 mb-4">Berikan catatan mengapa arsip ini dikembalikan ke operator untuk diperbaiki.</p>
        <BaseInput v-model="rejectNote" type="textarea" placeholder="Tulis catatan koreksi..." required />
      </div>
      <template #footer>
        <BaseButton variant="ghost" @click="showRejectModal = false">Batal</BaseButton>
        <BaseButton variant="danger" icon="XCircleIcon" @click="doReject">Kembalikan ke Operator</BaseButton>
      </template>
    </BaseModal>

  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-300 rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-400; }
</style>
