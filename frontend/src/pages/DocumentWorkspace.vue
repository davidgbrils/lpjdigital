<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDocumentStore } from '@/stores/document'
import { useReferenceStore } from '@/stores/reference'
import PdfViewer from '@/components/workspace/PdfViewer.vue'

const route = useRoute()
const router = useRouter()
const docStore = useDocumentStore()
const refStore = useReferenceStore()

const isEditMode = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const success = ref('')
const error = ref('')

// Split pane
const splitPosition = ref(45) // percentage
const isDragging = ref(false)

// Form
const form = ref({
  title: '',
  documentNumber: '',
  description: '',
  classification: 'BIASA',
  categoryId: '',
  divisionId: '',
  documentDate: '',
  tags: ''
})
const selectedFiles = ref([])
const pdfPreviewUrl = ref(null)

onMounted(async () => {
  await refStore.fetchAll()

  if (isEditMode.value) {
    loading.value = true
    try {
      const doc = await docStore.fetchDocument(route.params.id)
      form.value = {
        title: doc.title || '',
        documentNumber: doc.documentNumber || '',
        description: doc.description || '',
        classification: doc.classification || 'BIASA',
        categoryId: doc.categoryId || '',
        divisionId: doc.divisionId || '',
        documentDate: doc.documentDate?.slice(0, 10) || '',
        tags: (doc.tags || []).join(', ')
      }
      // Load first PDF file for preview
      if (doc.files?.length) {
        const pdfFile = doc.files.find(f => f.mimeType === 'application/pdf')
        if (pdfFile) {
          pdfPreviewUrl.value = `/api/documents/${doc.id}/files/${pdfFile.id}`
        }
      }
    } finally {
      loading.value = false
    }
  }
})

function onFileSelect(event) {
  const files = Array.from(event.target.files)
  selectedFiles.value = files

  // Preview first PDF
  const pdf = files.find(f => f.type === 'application/pdf')
  if (pdf) {
    pdfPreviewUrl.value = URL.createObjectURL(pdf)
  }
}

async function handleSubmit() {
  if (!form.value.title.trim()) {
    error.value = 'Judul dokumen wajib diisi'
    return
  }

  saving.value = true
  error.value = ''
  success.value = ''

  try {
    const formData = new FormData()
    Object.entries(form.value).forEach(([key, val]) => {
      if (val) formData.append(key, val)
    })
    selectedFiles.value.forEach(f => formData.append('files', f))

    if (isEditMode.value) {
      await docStore.updateDocument(route.params.id, formData)
      success.value = 'Dokumen berhasil diperbarui!'
    } else {
      const created = await docStore.createDocument(formData)
      success.value = 'Dokumen berhasil disimpan!'
      // Navigate to edit mode
      setTimeout(() => router.replace(`/workspace/${created.id}`), 1500)
    }
  } catch (e) {
    error.value = e.response?.data?.error || 'Gagal menyimpan dokumen'
  } finally {
    saving.value = false
  }
}

// Split pane drag
function startDrag(e) {
  isDragging.value = true
  const startX = e.clientX || e.touches?.[0]?.clientX
  const container = e.target.closest('.workspace-container')
  const containerRect = container.getBoundingClientRect()

  function onMove(ev) {
    const x = ev.clientX || ev.touches?.[0]?.clientX
    const pct = ((x - containerRect.left) / containerRect.width) * 100
    splitPosition.value = Math.max(25, Math.min(75, pct))
  }

  function onUp() {
    isDragging.value = false
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
  document.addEventListener('touchmove', onMove)
  document.addEventListener('touchend', onUp)
}
</script>

<template>
  <div class="h-[calc(100vh-7rem)] flex flex-col animate-fade-in">
    <!-- Toolbar -->
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-3">
        <button @click="router.back()" class="btn-ghost text-sm">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Kembali
        </button>
        <h2 class="text-lg font-bold text-white">{{ isEditMode ? 'Edit Dokumen' : 'Input Dokumen Baru' }}</h2>
      </div>
      <div class="flex items-center gap-2">
        <button @click="handleSubmit" :disabled="saving" class="btn-primary">
          <svg v-if="saving" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>
          <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
          {{ saving ? 'Menyimpan...' : 'Simpan' }}
        </button>
      </div>
    </div>

    <!-- Alerts -->
    <div v-if="success" class="mb-3 p-3 rounded-xl bg-emerald-900/30 border border-emerald-500/30 text-emerald-300 text-sm">✅ {{ success }}</div>
    <div v-if="error" class="mb-3 p-3 rounded-xl bg-red-900/30 border border-red-500/30 text-red-300 text-sm">⚠️ {{ error }}</div>

    <!-- Split Screen Workspace -->
    <div class="workspace-container flex-1 flex rounded-2xl overflow-hidden border border-surface-700/30 bg-surface-900/50" :class="{ 'select-none': isDragging }">
      <!-- LEFT PANEL: Form -->
      <div class="overflow-y-auto" :style="{ width: splitPosition + '%' }">
        <div class="p-5 space-y-4">
          <h3 class="text-sm font-semibold text-surface-300 uppercase tracking-wider flex items-center gap-2">
            <svg class="w-4 h-4 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75" /></svg>
            Metadata Dokumen
          </h3>

          <div>
            <label class="label-text">Judul Dokumen *</label>
            <input v-model="form.title" type="text" placeholder="Masukkan judul dokumen..." class="input-field" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label-text">Nomor Dokumen</label>
              <input v-model="form.documentNumber" type="text" placeholder="No. Surat/Dokumen" class="input-field" />
            </div>
            <div>
              <label class="label-text">Tanggal Dokumen</label>
              <input v-model="form.documentDate" type="date" class="input-field" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label-text">Kategori</label>
              <select v-model="form.categoryId" class="select-field">
                <option value="">Pilih Kategori</option>
                <option v-for="cat in refStore.categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
              </select>
            </div>
            <div>
              <label class="label-text">Divisi</label>
              <select v-model="form.divisionId" class="select-field">
                <option value="">Pilih Divisi</option>
                <option v-for="div in refStore.divisions" :key="div.id" :value="div.id">{{ div.name }}</option>
              </select>
            </div>
          </div>

          <div>
            <label class="label-text">Klasifikasi Keamanan</label>
            <select v-model="form.classification" class="select-field">
              <option value="BIASA">Biasa</option>
              <option value="TERBATAS">Terbatas</option>
              <option value="RAHASIA">Rahasia</option>
              <option value="SANGAT_RAHASIA">Sangat Rahasia</option>
            </select>
          </div>

          <div>
            <label class="label-text">Deskripsi</label>
            <textarea v-model="form.description" rows="3" placeholder="Deskripsi singkat dokumen..." class="input-field resize-none"></textarea>
          </div>

          <div>
            <label class="label-text">Tags (pisahkan dengan koma)</label>
            <input v-model="form.tags" type="text" placeholder="sertifikasi, ujian, 2024" class="input-field" />
          </div>

          <!-- File Upload -->
          <div>
            <label class="label-text">Upload File (PDF/Gambar)</label>
            <label class="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-surface-600/40 rounded-xl cursor-pointer hover:border-primary-400/50 hover:bg-surface-800/40 transition-all">
              <svg class="w-8 h-8 text-surface-400 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>
              <span class="text-sm text-surface-400">Klik untuk memilih file</span>
              <span class="text-xs text-surface-500 mt-0.5">PDF, JPG, PNG (maks 50MB)</span>
              <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" @change="onFileSelect" class="hidden" />
            </label>
            <div v-if="selectedFiles.length" class="mt-2 space-y-1">
              <div v-for="(f, i) in selectedFiles" :key="i" class="flex items-center gap-2 text-xs text-surface-300 px-2 py-1 bg-surface-800/50 rounded-lg">
                <svg class="w-3 h-3 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                {{ f.name }} ({{ (f.size / 1024 / 1024).toFixed(1) }} MB)
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- DRAG HANDLE -->
      <div
        class="w-2 bg-surface-700/30 hover:bg-primary-500/40 cursor-col-resize transition-colors flex items-center justify-center group relative z-10"
        :class="isDragging ? 'bg-primary-500/50' : ''"
        @mousedown="startDrag"
        @touchstart="startDrag"
      >
        <div class="w-1 h-8 rounded-full bg-surface-500/50 group-hover:bg-primary-400/70 transition-colors"></div>
      </div>

      <!-- RIGHT PANEL: PDF Viewer -->
      <div class="flex-1 overflow-hidden bg-surface-950/50">
        <PdfViewer :url="pdfPreviewUrl" />
      </div>
    </div>
  </div>
</template>
