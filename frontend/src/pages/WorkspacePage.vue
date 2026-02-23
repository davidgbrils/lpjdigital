<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useArsipStore } from '@/stores/arsip'
import { useMasterDataStore } from '@/stores/masterData'
import { useAuthStore } from '@/stores/auth'
import { useResizablePanel } from '@/composables/useResizablePanel'
import { useToast } from '@/composables/useToast'
import api from '@/services/api'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import TagInput from '@/components/ui/TagInput.vue'
import PdfViewer from '@/components/workspace/PdfViewer.vue'
import { DocumentArrowUpIcon, DocumentTextIcon, BuildingOffice2Icon, ExclamationTriangleIcon, LightBulbIcon } from '@heroicons/vue/24/outline'

const route = useRoute()
const router = useRouter()
const arsipStore = useArsipStore()
const master = useMasterDataStore()
const authStore = useAuthStore()
const toast = useToast()

const isEdit = computed(() => !!route.params.id)
const { containerRef, leftWidth, onMousedown } = useResizablePanel({ defaultRatio: 0.5, minLeft: 400, minRight: 400 })

// Form State
const file = ref(null)
const initialUrl = ref(null)
const formData = ref({
  judulDokumen: '',
  nomorDokumen: '',
  tanggalDokumen: '',
  jenisDokumenId: '',
  divisiId: '',
  klasifikasiId: '',
  klasifikasiKeamanan: 'biasa',
  tingkatKeaslian: 'asli',
  jumlahDokumen: 1,
  satuan: 'lembar',
  penulisVendor: '',
  kataKunci: '',
  keterangan: '',
  nomorBoks: '',
  nomorFolder: '',
  rak: '',
  shaf: '',
  ruanganId: ''
})

const ocrLoading = ref(false)
const subklasifikasi = ref([])
const ruanganList = ref([])

onMounted(async () => {
  master.loadAll()
  if (isEdit.value) {
    try {
      const data = await arsipStore.fetchArsip(route.params.id)
      Object.keys(formData.value).forEach(k => { if (data[k] !== undefined) formData.value[k] = data[k] })
      if (data.tanggalDokumen) formData.value.tanggalDokumen = data.tanggalDokumen.split('T')[0]
      initialUrl.value = `http://localhost:3000/api/v1/arsips/${data.id}/preview?token=${authStore.token}`
      
      // Load dependencies
      if (data.klasifikasiId) {
        const parentId = master.klasifikasis.find(k => k.id === data.klasifikasiId)?.parentId
        if (parentId) subklasifikasi.value = master.getSubKlasifikasis(parentId)
      }
      if (data.ruanganId) {
        const gedungId = master.ruangans.find(r => r.id === data.ruanganId)?.gedungId
        if (gedungId) ruanganList.value = master.getRuangansByGedung(gedungId)
      }
    } catch {
      toast.error('Gagal memuat arsip')
      router.push('/arsip')
    }
  }
})

// Options
const optJenis = computed(() => master.jenisDokumens.map(i => ({ value: i.id, label: i.nama })))
const optDivisi = computed(() => master.divisis.map(i => ({ value: i.id, label: i.nama })))
const optKlasUtama = computed(() => master.getKlasifikasiByLevel(1).map(i => ({ value: i.id, label: `${i.kode} - ${i.nama}` })))
const optGedung = computed(() => master.gedungs.map(i => ({ value: i.id, label: i.nama })))
const selectedGedung = ref('')
const selectedKlasUtama = ref('')

watch(selectedGedung, (val) => {
  ruanganList.value = val ? master.getRuangansByGedung(val) : []
  formData.value.ruanganId = ''
})

watch(selectedKlasUtama, (val) => {
  subklasifikasi.value = val ? master.getSubKlasifikasis(val) : []
  formData.value.klasifikasiId = ''
})

// File handling & OCR
const onFileSelect = async (e) => {
  const selected = e.target.files[0]
  if (!selected) return
  if (selected.size > process.env.VUE_APP_MAX_FILE_SIZE || 20971520) {
    toast.error('Ukuran file maksimal 20MB')
    return
  }
  file.value = selected
  
  // OCR Automation
  if (selected.type === 'application/pdf') {
    ocrLoading.value = true
    try {
      const fd = new FormData()
      fd.append('file', selected)
      const res = await api.post('/ocr/extract', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      const data = res.data.data
      
      if (data.confidence > 0.4) {
        if (data.nomorDokumen && !formData.value.nomorDokumen) formData.value.nomorDokumen = data.nomorDokumen
        if (data.tanggal && !formData.value.tanggalDokumen) formData.value.tanggalDokumen = data.tanggal
        toast.info(`Smart Autofill: Berhasil mengekstrak ${data.confidence > 0.7 ? 'beberapa' : 'sebagian'} data dari dokumen.`)
      }
    } catch (e) {
      console.warn('OCR failed or not supported', e)
    } finally {
      ocrLoading.value = false
    }
  }
}

// Submit
const handleSubmit = async () => {
  if (!formData.value.nomorDokumen || !formData.value.judulDokumen || !formData.value.jenisDokumenId || !formData.value.divisiId) {
    return toast.error('Mohon lengkapi field yang wajib diisi (*)')
  }
  
  if (!isEdit.value && !file.value) {
    return toast.error('Mohon unggah file dokumen PDF')
  }

  const submitData = new FormData()
  Object.keys(formData.value).forEach(k => {
    if (formData.value[k] !== null && formData.value[k] !== '') {
      submitData.append(k, formData.value[k])
    }
  })
  if (file.value) submitData.append('file', file.value)

  try {
    if (isEdit.value) {
      await arsipStore.updateArsip(route.params.id, submitData)
      toast.success('Arsip berhasil diperbarui')
    } else {
      await arsipStore.createArsip(submitData)
      toast.success('Arsip baru berhasil ditambahkan')
    }
    router.push('/arsip')
  } catch (err) {
    toast.error(err.response?.data?.message || 'Gagal menyimpan arsip')
  }
}
</script>

<template>
  <div class="h-full flex flex-col bg-slate-50 overflow-hidden">
    <!-- Header Minimal -->
    <div class="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0 shadow-sm z-10">
      <div class="flex items-center gap-4">
        <button @click="$router.push('/arsip')" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <h1 class="text-lg font-bold text-slate-800 tracking-tight">{{ isEdit ? 'Edit Arsip' : 'Workspace Input Tersplit' }}</h1>
      </div>
      <div class="flex items-center gap-3">
        <BaseButton variant="ghost" @click="$router.push('/arsip')">Batal</BaseButton>
        <BaseButton variant="primary" :loading="arsipStore.submitting" @click="handleSubmit">
          <DocumentArrowUpIcon class="-ml-1 mr-2 h-5 w-5" /> {{ isEdit ? 'Simpan Perubahan' : 'Simpan & Publikasikan Arsip' }}
        </BaseButton>
      </div>
    </div>

    <!-- Workspace Area -->
    <div ref="containerRef" class="flex-1 flex overflow-hidden relative">
      
      <!-- Left Panel: Form Input -->
      <div :style="{ width: leftWidth + 'px' }" class="h-full bg-white flex flex-col min-w-[400px] shrink-0 border-r border-slate-200 custom-scrollbar">
        <div class="flex-1 overflow-y-auto p-6 space-y-8">
          
          <div class="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3 text-sm text-blue-800">
            <LightBulbIcon class="w-6 h-6 text-blue-500 shrink-0" />
            <div>
              <span class="font-semibold block mb-0.5">Tip Workspace</span>
              Dokumen PDF yang Anda unggah akan secara otomatis dibaca oleh sensor OCR untuk membantu mengisi nomor dan tanggal secara cerdas. Anda dapat menyesuaikan ukuran panel dengan menggeser batas tengah.
            </div>
          </div>

          <!-- Section 1: Unggah & Utama -->
          <section>
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4">Informasi Utama</h3>
            
            <div class="mb-5 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-6 text-center hover:bg-slate-100 transition-colors relative">
              <input type="file" accept="application/pdf" @change="onFileSelect" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
              <DocumentArrowUpIcon class="mx-auto h-10 w-10 text-primary-500 mb-2" />
              <div v-if="ocrLoading" class="text-sm font-medium text-primary-600 flex items-center justify-center gap-2">
                <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Menjalankan Ekstraksi Cerdas (OCR)...
              </div>
              <div v-else>
                <p class="text-sm font-semibold text-slate-700">{{ file ? file.name : (isEdit ? 'Ubah File Dokumen (Opsional)' : 'Tarik & Lepas PDF atau Klik') }}</p>
                <p class="text-xs text-slate-500 mt-1">Hanya PDF. Maksimal 20MB.</p>
              </div>
            </div>

            <div class="space-y-4">
              <BaseInput v-model="formData.judulDokumen" label="Judul / Perihal Dokumen" required placeholder="Contoh: Laporan Pertanggungjawaban Bulanan" />
              <div class="grid grid-cols-2 gap-4">
                <BaseInput v-model="formData.nomorDokumen" label="Nomor Dokumen" required placeholder="Sesuai pada fisik" />
                <BaseInput v-model="formData.tanggalDokumen" type="date" label="Tanggal Dokumen" required />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <BaseSelect v-model="formData.jenisDokumenId" label="Jenis Dokumen" :options="optJenis" required />
                <BaseSelect v-model="formData.divisiId" label="Divisi Terkait" :options="optDivisi" required />
              </div>
              <BaseInput v-model="formData.penulisVendor" label="Asal Dokumen / Penulis" placeholder="Nama mitra, vendor, atau pengirim eksternal" />
            </div>
          </section>

          <!-- Section 2: Klasifikasi -->
          <section>
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 mt-8">Kode & Keamanan</h3>
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <BaseSelect v-model="selectedKlasUtama" label="Klasifikasi Utama" :options="optKlasUtama" placeholder="Pilih Induk Klasifikasi" />
                <BaseSelect v-model="formData.klasifikasiId" label="Sub Klasifikasi" :options="subklasifikasi.map(i => ({value: i.id, label: `${i.kode} - ${i.nama}`}))" :disabled="!selectedKlasUtama" />
              </div>
              <BaseSelect v-model="formData.klasifikasiKeamanan" label="Tingkat Keamanan Akses" :options="[{value:'biasa', label:'Biasa'}, {value:'terbatas', label:'Terbatas'}, {value:'rahasia', label:'Rahasia'}, {value:'sangat_rahasia', label:'Sangat Rahasia'}]" />
            </div>
          </section>

          <!-- Section 3: Fisik & Penyimpanan -->
          <section>
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 mt-8">Fisik & Penyimpanan</h3>
            <div class="space-y-4">
              <div class="grid grid-cols-3 gap-4">
                <BaseSelect v-model="formData.tingkatKeaslian" label="Keaslian" :options="[{value:'asli', label:'Asli'}, {value:'salinan', label:'Salinan'}, {value:'tembusan', label:'Tembusan'}]" />
                <BaseInput v-model="formData.jumlahDokumen" type="number" label="Jumlah" />
                <BaseSelect v-model="formData.satuan" label="Satuan" :options="[{value:'lembar', label:'Lembar'}, {value:'berkas', label:'Berkas'}, {value:'buku', label:'Buku'}]" />
              </div>
              
              <!-- Lokasi -->
              <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-2">
                <p class="text-xs font-semibold text-slate-600 mb-3 flex items-center gap-1"><BuildingOffice2Icon class="w-4 h-4"/> Lokasi Rak / Boks</p>
                <div class="grid grid-cols-2 gap-3 mb-3">
                  <BaseSelect v-model="selectedGedung" label="Gedung" :options="optGedung" />
                  <BaseSelect v-model="formData.ruanganId" label="Ruangan" :options="ruanganList.map(i => ({value: i.id, label: i.nama}))" :disabled="!selectedGedung" />
                </div>
                <div class="grid grid-cols-4 gap-3">
                  <BaseInput v-model="formData.rak" label="Rak" placeholder="01" />
                  <BaseInput v-model="formData.shaf" label="Shaf" placeholder="02" />
                  <BaseInput v-model="formData.nomorBoks" label="Boks" placeholder="A1" />
                  <BaseInput v-model="formData.nomorFolder" label="Folder" placeholder="05" />
                </div>
              </div>
            </div>
          </section>

          <!-- Section 4: Tags -->
          <section class="pb-8">
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-widest border-b border-slate-200 pb-2 mb-4 mt-8">Tags & Keterangan</h3>
            <TagInput v-model="formData.kataKunci" label="Kata Kunci (SEO/Pencarian)" placeholder="Ketik label lalu tekan Enter" />
            <BaseInput v-model="formData.keterangan" type="textarea" label="Keterangan Tambahan / Catatan Fisik" placeholder="Kondisi dokumen, kelengkapan lampiran..." rows="3" />
          </section>

        </div>
      </div>

      <!-- Center Resizer Handler -->
      <div @mousedown="onMousedown" class="w-1.5 shrink-0 bg-slate-200 hover:bg-primary-400 cursor-col-resize flex items-center justify-center transition-colors group z-20">
        <div class="h-8 w-1 bg-slate-400 group-hover:bg-white rounded-full transition-colors"></div>
      </div>

      <!-- Right Panel: PDF Viewer -->
      <div class="flex-1 h-full min-w-[300px]">
        <PdfViewer :file="file" :url="initialUrl" />
      </div>

    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-300 rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-400; }
</style>
