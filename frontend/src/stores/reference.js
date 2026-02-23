import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export const useReferenceStore = defineStore('reference', () => {
  const divisions = ref([])
  const categories = ref([])

  async function fetchDivisions() {
    const { data } = await api.get('/ref/divisions')
    divisions.value = data
  }

  async function fetchCategories() {
    const { data } = await api.get('/ref/categories')
    categories.value = data
  }

  async function fetchAll() {
    await Promise.all([fetchDivisions(), fetchCategories()])
  }

  return { divisions, categories, fetchDivisions, fetchCategories, fetchAll }
})
