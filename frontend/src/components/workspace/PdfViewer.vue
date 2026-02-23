<script setup>
import { ref, watch, onMounted } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'

// Set worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

const props = defineProps({
  file: { type: File, default: null },
  url: { type: String, default: null } // Optional fallback if from server
})

const canvasContainer = ref(null)
const loading = ref(false)
const error = ref('')
const pageCount = ref(0)
const currentPage = ref(1)
let pdfDoc = null

const renderPage = async (num) => {
  if (!pdfDoc || !canvasContainer.value) return
  
  try {
    const page = await pdfDoc.getPage(num)
    const viewport = page.getViewport({ scale: 1.5 })
    
    // Clear previous canvases
    canvasContainer.value.innerHTML = ''
    
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    canvas.height = viewport.height
    canvas.width = viewport.width
    canvas.className = 'w-full h-auto shadow-md mx-auto max-w-full'
    
    canvasContainer.value.appendChild(canvas)
    
    const renderContext = {
      canvasContext: ctx,
      viewport: viewport
    }
    
    await page.render(renderContext).promise
  } catch (err) {
    console.error('Error rendering page:', err)
  }
}

const loadPdf = async () => {
  if (!props.file && !props.url) {
    pdfDoc = null
    pageCount.value = 0
    if (canvasContainer.value) canvasContainer.value.innerHTML = ''
    return
  }

  loading.value = true
  error.value = ''
  
  try {
    let source = props.url
    if (props.file) {
      const buffer = await props.file.arrayBuffer()
      source = new Uint8Array(buffer)
    }

    pdfDoc = await pdfjsLib.getDocument(source).promise
    pageCount.value = pdfDoc.numPages
    currentPage.value = 1
    await renderPage(1)
  } catch (err) {
    console.error(err)
    error.value = 'Gagal memuat pratinjau PDF. Pastikan file valid.'
  } finally {
    loading.value = false
  }
}

watch(() => props.file, loadPdf)
watch(() => props.url, loadPdf)

const prevPage = () => {
  if (currentPage.value <= 1) return
  currentPage.value--
  renderPage(currentPage.value)
}

const nextPage = () => {
  if (currentPage.value >= pageCount.value) return
  currentPage.value++
  renderPage(currentPage.value)
}

onMounted(loadPdf)
</script>

<template>
  <div class="h-full flex flex-col bg-slate-200/50">
    <!-- Toolbar -->
    <div class="h-12 bg-slate-800 text-slate-200 px-4 flex items-center justify-between shrink-0 shadow-md z-10">
      <div class="text-sm font-medium truncate pr-4">
        Pratinjau Dokumen
      </div>
      <div v-if="pageCount > 0" class="flex items-center gap-4 text-sm bg-slate-900 rounded-lg px-2 shadow-inner">
        <button @click="prevPage" :disabled="currentPage === 1" class="p-1.5 hover:text-white disabled:opacity-30 disabled:hover:text-slate-200 transition-colors">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <span class="font-mono w-16 text-center tabular-nums">{{ currentPage }} / {{ pageCount }}</span>
        <button @click="nextPage" :disabled="currentPage === pageCount" class="p-1.5 hover:text-white disabled:opacity-30 disabled:hover:text-slate-200 transition-colors">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>

    <!-- Viewer Area -->
    <div class="flex-1 overflow-auto relative p-4 lg:p-8 flex justify-center custom-scrollbar">
      
      <div v-if="loading" class="absolute inset-0 flex flex-col items-center justify-center text-slate-500 bg-slate-200/50 z-20">
        <svg class="animate-spin h-10 w-10 text-primary-600 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
        <span>Memproses Dokumen...</span>
      </div>

      <div v-else-if="error" class="m-auto text-red-500 max-w-sm text-center bg-white p-6 rounded-xl shadow-sm border border-red-100">
        <svg class="h-12 w-12 mx-auto mb-3 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        {{ error }}
      </div>

      <div v-else-if="!file && !url" class="m-auto text-slate-400 flex flex-col items-center max-w-sm text-center">
        <div class="h-24 w-24 bg-white rounded-full shadow-sm flex items-center justify-center mb-6">
          <svg class="h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
        </div>
        <h3 class="text-lg font-semibold text-slate-700 mb-1">Area Pratinjau</h3>
        <p class="text-sm">Silakan unggah file PDF di panel sebelah kiri untuk melihat dokumen secara berdampingan.</p>
      </div>

      <!-- Canvas Mount -->
      <div class="w-full h-fit flex items-center justify-center">
        <div ref="canvasContainer" class="max-w-[1000px] w-full relative"></div>
      </div>
      
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-400/50 rounded-full border-2 border-slate-200/50; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-500/80; }
</style>
