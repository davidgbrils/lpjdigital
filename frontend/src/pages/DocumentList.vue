<script setup>
import { ref, onMounted, watch } from 'vue'
import { useDocumentStore } from '@/stores/document'
import { useReferenceStore } from '@/stores/reference'
import dayjs from 'dayjs'

const docStore = useDocumentStore()
const refStore = useReferenceStore()

const search = ref('')
const filterCategory = ref('')
const filterDivision = ref('')
const filterClassification = ref('')

onMounted(async () => {
  await Promise.all([
    docStore.fetchDocuments(),
    refStore.fetchAll()
  ])
})

async function applyFilters() {
  await docStore.fetchDocuments({
    search: search.value || undefined,
    categoryId: filterCategory.value || undefined,
    divisionId: filterDivision.value || undefined,
    classification: filterClassification.value || undefined,
    page: 1
  })
}

async function goToPage(page) {
  await docStore.fetchDocuments({
    search: search.value || undefined,
    categoryId: filterCategory.value || undefined,
    divisionId: filterDivision.value || undefined,
    classification: filterClassification.value || undefined,
    page
  })
}

function formatDate(date) {
  return dayjs(date).format('DD MMM YYYY')
}

function classificationBadge(c) {
  const map = { BIASA: 'badge-biasa', TERBATAS: 'badge-terbatas', RAHASIA: 'badge-rahasia', SANGAT_RAHASIA: 'badge-sangat-rahasia' }
  return map[c] || 'badge-biasa'
}

function statusBadge(s) {
  const map = { ACTIVE: 'badge-active', DRAFT: 'badge-draft', ARCHIVED: 'badge-archived' }
  return map[s] || 'badge-biasa'
}

let searchTimeout
watch(search, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(applyFilters, 400)
})
</script>

<template>
  <div class="space-y-5 animate-fade-in">
    <!-- Header -->
    <div class="flex items-center justify-between flex-wrap gap-3">
      <h2 class="text-xl font-bold text-white">Arsip Dokumen</h2>
      <router-link to="/workspace" class="btn-primary">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
        Upload Baru
      </router-link>
    </div>

    <!-- Filters -->
    <div class="card p-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="relative">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input v-model="search" type="text" placeholder="Cari dokumen..." class="input-field pl-10" />
        </div>
        <select v-model="filterCategory" @change="applyFilters" class="select-field">
          <option value="">Semua Kategori</option>
          <option v-for="cat in refStore.categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
        </select>
        <select v-model="filterDivision" @change="applyFilters" class="select-field">
          <option value="">Semua Divisi</option>
          <option v-for="div in refStore.divisions" :key="div.id" :value="div.id">{{ div.name }}</option>
        </select>
        <select v-model="filterClassification" @change="applyFilters" class="select-field">
          <option value="">Semua Klasifikasi</option>
          <option value="BIASA">Biasa</option>
          <option value="TERBATAS">Terbatas</option>
          <option value="RAHASIA">Rahasia</option>
          <option value="SANGAT_RAHASIA">Sangat Rahasia</option>
        </select>
      </div>
    </div>

    <!-- Document Table -->
    <div class="card overflow-hidden">
      <div v-if="docStore.loading" class="p-10 text-center">
        <svg class="w-8 h-8 mx-auto animate-spin text-primary-400" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
        </svg>
        <p class="text-surface-400 mt-2 text-sm">Memuat dokumen...</p>
      </div>

      <div v-else-if="docStore.documents.length === 0" class="p-10 text-center text-surface-500">
        <svg class="w-16 h-16 mx-auto mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
        <p>Tidak ada dokumen ditemukan</p>
      </div>

      <table v-else class="w-full">
        <thead>
          <tr class="border-b border-surface-700/30">
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider">Judul</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider hidden md:table-cell">No. Dokumen</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider hidden lg:table-cell">Divisi</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider">Klasifikasi</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider hidden sm:table-cell">Status</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider hidden lg:table-cell">Tanggal</th>
            <th class="text-left text-xs font-medium text-surface-400 px-5 py-3 uppercase tracking-wider">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="doc in docStore.documents" :key="doc.id"
            class="border-b border-surface-800/50 hover:bg-surface-800/30 transition-colors"
          >
            <td class="px-5 py-3">
              <p class="text-sm font-medium text-white truncate max-w-[250px]">{{ doc.title }}</p>
              <p class="text-xs text-surface-400 mt-0.5">{{ doc.category?.name || '' }}</p>
            </td>
            <td class="px-5 py-3 text-sm text-surface-300 font-mono hidden md:table-cell">{{ doc.documentNumber || '—' }}</td>
            <td class="px-5 py-3 text-sm text-surface-300 hidden lg:table-cell">{{ doc.division?.code || '—' }}</td>
            <td class="px-5 py-3">
              <span :class="['badge', classificationBadge(doc.classification)]">{{ doc.classification?.replace('_',' ') }}</span>
            </td>
            <td class="px-5 py-3 hidden sm:table-cell">
              <span :class="['badge', statusBadge(doc.status)]">{{ doc.status }}</span>
            </td>
            <td class="px-5 py-3 text-sm text-surface-400 hidden lg:table-cell">{{ formatDate(doc.createdAt) }}</td>
            <td class="px-5 py-3">
              <div class="flex items-center gap-1">
                <router-link :to="`/documents/${doc.id}`" class="p-1.5 rounded-lg text-surface-400 hover:text-primary-400 hover:bg-primary-500/10 transition-colors" title="Detail">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </router-link>
                <router-link :to="`/workspace/${doc.id}`" class="p-1.5 rounded-lg text-surface-400 hover:text-gold-400 hover:bg-gold-500/10 transition-colors" title="Edit di Workspace">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </router-link>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="docStore.pagination.totalPages > 1" class="flex items-center justify-center gap-2">
      <button
        v-for="page in docStore.pagination.totalPages" :key="page"
        @click="goToPage(page)"
        class="w-8 h-8 rounded-lg text-sm font-medium transition-all"
        :class="page === docStore.pagination.page ? 'bg-primary-600 text-white' : 'text-surface-400 hover:bg-surface-800'"
      >{{ page }}</button>
    </div>
  </div>
</template>
