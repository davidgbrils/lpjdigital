<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import api from '@/services/api'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { 
  BuildingOfficeIcon, TagIcon, RectangleStackIcon, 
  MapPinIcon, TrashIcon, PencilSquareIcon, PlusIcon
} from '@heroicons/vue/24/outline'

const toast = useToast()

const tabs = [
  { id: 'divisi', label: 'Unit Divisi', icon: BuildingOfficeIcon },
  { id: 'jenisDokumen', label: 'Jenis Dokumen', icon: RectangleStackIcon },
  { id: 'klasifikasi', label: 'Klasifikasi Rekod', icon: TagIcon },
  { id: 'gedung', label: 'Data Gedung', icon: BuildingOfficeIcon },
  { id: 'ruangan', label: 'Data Ruangan (Lokasi)', icon: MapPinIcon },
]
const activeTab = ref('divisi')
const loading = ref(true)
const data = ref([])

// Form Modal State
const showModal = ref(false)
const isEdit = ref(false)
const selectedItem = ref(null)
const form = ref({})

// Data References
const dataKlasifikasi = ref([])
const dataGedung = ref([])

onMounted(fetchData)

async function fetchData() {
  loading.value = true
  try {
    const res = await api.get(`/master/${activeTab.value}`)
    data.value = res.data.data
    
    // Predicate data for FK
    if (activeTab.value === 'klasifikasi') {
      const allres = await api.get('/master/klasifikasi')
      dataKlasifikasi.value = allres.data.data
    } else if (activeTab.value === 'ruangan') {
      const gdgres = await api.get('/master/gedung')
      dataGedung.value = gdgres.data.data
    }
  } catch (err) { toast.error('Gagal memuat master data') } 
  finally { loading.value = false }
}

const switchTab = (id) => { activeTab.value = id; fetchData() }

const openAdd = () => {
  isEdit.value = false
  form.value = {}
  showModal.value = true
}

const openEdit = (item) => {
  isEdit.value = true
  selectedItem.value = item
  form.value = { ...item }
  showModal.value = true
}

const submitForm = async () => {
  try {
    if (isEdit.value) await api.put(`/master/${activeTab.value}/${selectedItem.value.id}`, form.value)
    else await api.post(`/master/${activeTab.value}`, form.value)
    
    toast.success('Data berhasil disimpan')
    showModal.value = false
    fetchData()
    // Need to strictly invalidate master data store but simple reload is fine here because Admin uses it
    require('@/stores/masterData').useMasterDataStore().invalidate()
  } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan data') }
}

const confirmDelete = async (id) => {
  if(confirm('Yakin ingin menghapus data master ini? Operasi ini mungkin gagal jika data masih dipakai arsip.')) {
    try {
      await api.delete(`/master/${activeTab.value}/${id}`)
      toast.success('Data dihapus')
      fetchData()
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal menghapus data') }
  }
}
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto h-full flex flex-col z-0">
    <div class="flex items-center justify-between mb-6 shrink-0">
      <div>
        <h2 class="text-2xl font-bold leading-7 text-slate-900">Manajemen Master Data</h2>
        <p class="mt-1 text-sm text-slate-500">Kelola referensi data yang digunakan pada Form Arsip.</p>
      </div>
      <BaseButton variant="primary" icon="PlusIcon" @click="openAdd">Tambah Data Baru</BaseButton>
    </div>

    <!-- Layout dg Sidebar Tabs -->
    <div class="flex-1 flex flex-col md:flex-row gap-6 min-h-0">
      
      <!-- Side Tabs -->
      <nav class="w-full md:w-56 shrink-0 flex md:flex-col space-y-1 overflow-x-auto md:overflow-visible">
        <button v-for="tab in tabs" :key="tab.id" @click="switchTab(tab.id)"
          :class="[activeTab === tab.id ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900', 'group flex items-center px-3 py-2.5 text-sm font-medium rounded-md whitespace-nowrap']">
          <component :is="tab.icon" :class="[activeTab === tab.id ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-500', 'flex-shrink-0 -ml-1 mr-3 h-5 w-5']" />
          <span class="truncate">{{ tab.label }}</span>
        </button>
      </nav>

      <!-- Main Content -->
      <div class="flex-1 bg-white border border-slate-200 shadow-sm rounded-xl overflow-y-auto">
        <div v-if="loading" class="p-12 flex justify-center text-primary-600"><svg class="animate-spin h-8 w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>
        
        <table v-else class="min-w-full divide-y divide-slate-200">
          <thead class="bg-slate-50 sticky top-0">
            <tr>
              <th scope="col" class="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-slate-900" v-if="['klasifikasi', 'jenisDokumen'].includes(activeTab)">Kode / Singkatan</th>
              <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-slate-900">Nama {{ tabs.find(t=>t.id===activeTab).label }}</th>
              <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-slate-900" v-if="activeTab === 'klasifikasi'">Induk</th>
              <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-slate-900" v-if="activeTab === 'ruangan'">Gedung</th>
              <th scope="col" class="px-3 py-3.5 text-right text-sm font-semibold text-slate-900">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            <tr v-for="item in data" :key="item.id" class="hover:bg-slate-50">
              <td class="whitespace-nowrap py-3 pl-4 pr-3 text-sm font-bold text-slate-900" v-if="['klasifikasi', 'jenisDokumen'].includes(activeTab)">
                <span class="bg-slate-100 rounded px-2 py-1 font-mono text-slate-600 border border-slate-200">{{ item.kode || item.singkatan }}</span>
              </td>
              <td class="whitespace-nowrap px-3 py-3 text-sm text-slate-600 font-medium font-sans max-w-sm truncate" :class="{'pl-4': !['klasifikasi', 'jenisDokumen'].includes(activeTab)}">
                {{ item.nama }}
              </td>
              <td class="whitespace-nowrap px-3 py-3 text-sm text-slate-500" v-if="activeTab === 'klasifikasi'">
                {{ item.parentId ? dataKlasifikasi.find(k=>k.id===item.parentId)?.nama : '— (Utama)' }}
              </td>
              <td class="whitespace-nowrap px-3 py-3 text-sm text-slate-500" v-if="activeTab === 'ruangan'">
                {{ item.gedung?.nama }}
              </td>
              <td class="relative whitespace-nowrap py-3 pl-3 pr-4 text-right text-sm font-medium">
                <button @click="openEdit(item)" class="text-blue-600 hover:text-blue-900 mr-4">Edit</button>
                <button @click="confirmDelete(item.id)" class="text-red-600 hover:text-red-900">Hapus</button>
              </td>
            </tr>
            <tr v-if="data.length === 0"><td colspan="5" class="p-8 text-center text-slate-500">Belum ada data {{ tabs.find(t=>t.id===activeTab).label }}</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Create/Edit -->
    <BaseModal :show="showModal" :title="(isEdit ? 'Ubah ' : 'Tambah ') + tabs.find(t=>t.id===activeTab).label" @close="showModal = false">
      <form @submit.prevent="submitForm" class="space-y-4">
        
        <BaseInput v-if="activeTab === 'klasifikasi'" v-model="form.kode" label="Kode Klasifikasi" placeholder="Misal: HM.01" required />
        <BaseInput v-if="activeTab === 'jenisDokumen'" v-model="form.singkatan" label="Singkatan Jenis Dokumen" placeholder="Misal: SK" />
        
        <BaseInput v-model="form.nama" label="Nama Lengkap" required />
        
        <!-- FK Relations -->
        <BaseSelect v-if="activeTab === 'klasifikasi'" v-model="form.parentId" label="Induk Klasifikasi (Opsional)" 
          :options="dataKlasifikasi.filter(i => i.id !== form.id && i.level === 1).map(i => ({value: i.id, label: `${i.kode} - ${i.nama}`}))" placeholder="Pilih Induk (Tingkat Utama)" />
          
        <BaseSelect v-if="activeTab === 'ruangan'" v-model="form.gedungId" label="Gedung Lokasi" 
          :options="dataGedung.map(i => ({value: i.id, label: i.nama}))" required placeholder="Pilih Gedung..." />

        <div class="flex justify-end pt-4 border-t border-slate-200 mt-6">
          <BaseButton variant="ghost" type="button" @click="showModal = false" class="mr-3">Batal</BaseButton>
          <BaseButton variant="primary" type="submit">Simpan</BaseButton>
        </div>
      </form>
    </BaseModal>

  </div>
</template>
