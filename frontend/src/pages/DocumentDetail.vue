<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDocumentStore } from '@/stores/document'
import dayjs from 'dayjs'

const props = defineProps({ id: String })
const route = useRoute()
const router = useRouter()
const docStore = useDocumentStore()
const doc = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    doc.value = await docStore.fetchDocument(route.params.id)
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})

function formatDate(date) { return date ? dayjs(date).format('DD MMMM YYYY') : '—' }
function formatSize(bytes) {
  if (!bytes) return '—'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}
function classificationBadge(c) {
  const map = { BIASA: 'badge-biasa', TERBATAS: 'badge-terbatas', RAHASIA: 'badge-rahasia', SANGAT_RAHASIA: 'badge-sangat-rahasia' }
  return map[c] || 'badge-biasa'
}

async function handleDelete() {
  if (!confirm('Apakah Anda yakin ingin menghapus dokumen ini?')) return
  try {
    await docStore.deleteDocument(doc.value.id)
    router.push({ name: 'Documents' })
  } catch (e) {
    alert('Gagal menghapus dokumen')
  }
}
</script>

<template>
  <div class="max-w-4xl space-y-6 animate-fade-in">
    <!-- Back -->
    <button @click="router.back()" class="btn-ghost text-sm">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
      Kembali
    </button>

    <div v-if="loading" class="card p-10 text-center">
      <svg class="w-8 h-8 mx-auto animate-spin text-primary-400" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>
    </div>

    <template v-else-if="doc">
      <!-- Document Info Card -->
      <div class="card p-6">
        <div class="flex items-start justify-between mb-5">
          <div>
            <h2 class="text-xl font-bold text-white mb-1">{{ doc.title }}</h2>
            <p class="text-sm text-surface-400 font-mono">{{ doc.documentNumber || 'Tanpa nomor' }}</p>
          </div>
          <div class="flex items-center gap-2">
            <router-link :to="`/workspace/${doc.id}`" class="btn-gold text-sm">Edit di Workspace</router-link>
            <button @click="handleDelete" class="btn-danger text-sm">Hapus</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Kategori</p>
            <p class="text-sm text-white">{{ doc.category?.name || '—' }}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Divisi</p>
            <p class="text-sm text-white">{{ doc.division?.name || '—' }}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Klasifikasi</p>
            <span :class="['badge', classificationBadge(doc.classification)]">{{ doc.classification?.replace('_', ' ') }}</span>
          </div>
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Tanggal Dokumen</p>
            <p class="text-sm text-white">{{ formatDate(doc.documentDate) }}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Diunggah Oleh</p>
            <p class="text-sm text-white">{{ doc.uploadedBy?.name || '—' }}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-surface-400 uppercase mb-1">Status</p>
            <span class="badge" :class="doc.status === 'ACTIVE' ? 'badge-active' : 'badge-draft'">{{ doc.status }}</span>
          </div>
        </div>

        <div v-if="doc.description" class="mt-4 pt-4 border-t border-surface-700/30">
          <p class="text-xs font-medium text-surface-400 uppercase mb-1">Deskripsi</p>
          <p class="text-sm text-surface-200 leading-relaxed">{{ doc.description }}</p>
        </div>
      </div>

      <!-- Files -->
      <div class="card p-6">
        <h3 class="text-sm font-semibold text-surface-300 uppercase tracking-wider mb-4">File Lampiran</h3>
        <div class="space-y-2" v-if="doc.files?.length">
          <a v-for="file in doc.files" :key="file.id"
            :href="`/api/documents/${doc.id}/files/${file.id}`"
            target="_blank"
            class="flex items-center gap-3 p-3 rounded-xl bg-surface-800/50 hover:bg-surface-800 border border-surface-700/30 transition-all group"
          >
            <div class="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center flex-shrink-0">
              <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-white truncate group-hover:text-primary-300 transition-colors">{{ file.fileName }}</p>
              <p class="text-xs text-surface-400">{{ formatSize(file.fileSize) }} · {{ file.mimeType }}</p>
            </div>
            <svg class="w-4 h-4 text-surface-400 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
          </a>
        </div>
        <p v-else class="text-surface-500 text-sm">Tidak ada file lampiran</p>
      </div>
    </template>

    <div v-else class="card p-10 text-center text-surface-500">
      <p>Dokumen tidak ditemukan</p>
    </div>
  </div>
</template>
