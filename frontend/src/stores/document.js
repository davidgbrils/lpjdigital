import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export const useDocumentStore = defineStore('document', () => {
  const documents = ref([])
  const currentDocument = ref(null)
  const pagination = ref({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const loading = ref(false)
  const stats = ref(null)

  async function fetchDocuments(params = {}) {
    loading.value = true
    try {
      const { data } = await api.get('/documents', { params })
      documents.value = data.documents
      pagination.value = data.pagination
    } finally {
      loading.value = false
    }
  }

  async function fetchDocument(id) {
    loading.value = true
    try {
      const { data } = await api.get(`/documents/${id}`)
      currentDocument.value = data
      return data
    } finally {
      loading.value = false
    }
  }

  async function createDocument(formData) {
    const { data } = await api.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return data
  }

  async function updateDocument(id, formData) {
    const { data } = await api.put(`/documents/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return data
  }

  async function deleteDocument(id) {
    await api.delete(`/documents/${id}`)
    documents.value = documents.value.filter(d => d.id !== id)
  }

  async function fetchStats() {
    const { data } = await api.get('/documents/stats')
    stats.value = data
    return data
  }

  return {
    documents, currentDocument, pagination, loading, stats,
    fetchDocuments, fetchDocument, createDocument, updateDocument, deleteDocument, fetchStats
  }
})
