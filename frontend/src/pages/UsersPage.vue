<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from '@/composables/useToast'
import api from '@/services/api'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import RoleBadge from '@/components/ui/RoleBadge.vue'
import { ROLE_LABELS } from '@/utils/constants'
import { UserPlusIcon, EllipsisVerticalIcon, ShieldCheckIcon, NoSymbolIcon, KeyIcon } from '@heroicons/vue/24/outline'

const toast = useToast()

const users = ref([])
const loading = ref(true)
const searchKey = ref('')

const showModal = ref(false)
const isEdit = ref(false)
const selectedUser = ref(null)
const form = ref({ name: '', email: '', role: 'VIEWER', password: '' })

let timer
const handleSearch = () => { clearTimeout(timer); timer = setTimeout(fetchUsers, 400) }

onMounted(fetchUsers)

async function fetchUsers() {
  loading.value = true
  try {
    const res = await api.get('/users', { params: { search: searchKey.value } })
    users.value = res.data.data
  } catch (err) { toast.error('Gagal memuat pengguna') } 
  finally { loading.value = false }
}

const openAdd = () => { isEdit.value = false; form.value = { name: '', email: '', role: 'VIEWER', password: '' }; showModal.value = true }

const openEdit = (user) => { 
  isEdit.value = true; 
  selectedUser.value = user; 
  form.value = { name: user.name, email: user.email, role: user.role }; 
  showModal.value = true 
}

const submitForm = async () => {
  try {
    if (isEdit.value) await api.put(`/users/${selectedUser.value.id}`, form.value)
    else await api.post('/users', form.value)
    toast.success('Pengguna disimpan')
    showModal.value = false
    fetchUsers()
  } catch (err) { toast.error(err.response?.data?.message || 'Gagal menyimpan pengguna') }
}

const toggleActive = async (id, current) => {
  if(confirm(`Yakin ingin ${current ? 'menonaktifkan' : 'mengaktifkan'} pengguna ini?`)) {
    try { await api.patch(`/users/${id}/toggle-active`); toast.success('Status diubah'); fetchUsers() }
    catch(e) { toast.error('Gagal') }
  }
}

const resetPassword = async (id) => {
  if(confirm('Password akan diatur ulang secara acak dan ditampilkan. Lanjutkan?')) {
    try {
      const res = await api.post(`/users/${id}/reset-password`)
      alert(`Berhasil reset! Password baru: ${res.data.data.newPassword}\nHarap segera salin.`)
    } catch(e) { toast.error('Gagal reset') }
  }
}

const optRole = Object.keys(ROLE_LABELS).map(k => ({value: k, label: ROLE_LABELS[k].label}))
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto h-full flex flex-col z-0">
    <div class="sm:flex sm:items-center sm:justify-between mb-6 shrink-0">
      <div>
        <h2 class="text-2xl font-bold leading-7 text-slate-900">Manajemen Pengguna</h2>
        <p class="mt-1 text-sm text-slate-500">Kelola akses, role, dan akun pengguna sistem ITCC.</p>
      </div>
      <div class="mt-4 flex sm:ml-4 sm:mt-0 gap-3">
        <BaseInput v-model="searchKey" @input="handleSearch" type="search" placeholder="Cari Nama/Email..." class="!mb-0 w-64" />
        <BaseButton variant="primary" icon="UserPlusIcon" @click="openAdd">Tambah User</BaseButton>
      </div>
    </div>

    <!-- User Grid Cards -->
    <div class="flex-1 overflow-y-auto min-h-0 custom-scrollbar pb-6">
      <div v-if="loading" class="flex justify-center py-12"><svg class="animate-spin h-8 w-8 text-primary-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg></div>
      
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div v-for="user in users" :key="user.id" class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow" :class="{'opacity-75 bg-slate-50': !user.isActive}">
          <div class="p-5 flex-1 relative">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-4">
                <img v-if="user.avatar" :src="`/${user.avatar}`" class="w-12 h-12 rounded-full border border-slate-200 object-cover bg-white" />
                <div v-else class="w-12 h-12 rounded-full bg-gradient-to-tr from-primary-400 to-indigo-500 flex items-center justify-center text-white font-bold text-lg border-2 border-white shadow-sm">{{ user.name.charAt(0) }}</div>
                <div>
                  <h3 class="text-sm font-bold text-slate-900 leading-tight">{{ user.name }}</h3>
                  <p class="text-xs text-slate-500 mt-0.5">{{ user.email }}</p>
                </div>
              </div>
            </div>
            <div class="mt-4 flex items-center justify-between">
              <RoleBadge :role="user.role" />
              <span v-if="!user.isActive" class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">Nonaktif</span>
            </div>
            
            <dl class="mt-5 grid grid-cols-2 gap-x-4 border-t border-slate-100 pt-4" v-if="user._count">
              <div><dt class="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Arsip Dibuat</dt><dd class="text-sm font-medium text-slate-900 mt-0.5">{{ user._count.arsipDibuat }}</dd></div>
              <div v-if="user.role==='VERIFIKATOR'"><dt class="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Diverifikasi</dt><dd class="text-sm font-medium text-slate-900 mt-0.5">{{ user._count.arsipDiverifikasi }}</dd></div>
              <div v-else><dt class="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Peminjaman</dt><dd class="text-sm font-medium text-slate-900 mt-0.5">{{ user._count.peminjaman }}</dd></div>
            </dl>
          </div>
          
          <div class="bg-slate-50 p-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button @click="resetPassword(user.id)" title="Reset Password" class="p-1.5 rounded-md text-amber-600 hover:bg-amber-100 transition-colors bg-white border border-amber-200"><KeyIcon class="w-4 h-4"/></button>
            <button @click="openEdit(user)" title="Edit User" class="p-1.5 rounded-md text-blue-600 hover:bg-blue-100 transition-colors bg-white border border-blue-200"><PencilSquareIcon class="w-4 h-4"/></button>
            <button @click="toggleActive(user.id, user.isActive)" :title="user.isActive ? 'Nonaktifkan' : 'Aktifkan'" class="p-1.5 rounded-md transition-colors bg-white border" :class="user.isActive ? 'text-red-600 hover:bg-red-50 border-red-200' : 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'">
              <NoSymbolIcon v-if="user.isActive" class="w-4 h-4" />
              <ShieldCheckIcon v-else class="w-4 h-4" />
            </button>
          </div>
        </div>
        <div v-if="users.length === 0" class="col-span-full py-12 text-center text-slate-500">
          User tidak ditemukan.
        </div>
      </div>
    </div>

    <!-- Modal Form -->
    <BaseModal :show="showModal" :title="isEdit ? 'Edit Pengguna' : 'Tambah Pengguna Baru'" @close="showModal = false">
      <form @submit.prevent="submitForm" class="space-y-4">
        <BaseInput v-model="form.name" label="Nama Lengkap" required />
        <BaseInput v-model="form.email" type="email" label="Alamat Email" required placeholder="akun@itcc.id" />
        <BaseSelect v-model="form.role" label="Role Pegawai" :options="optRole" required />
        
        <div v-if="!isEdit" class="bg-yellow-50 p-3 rounded-lg border border-yellow-200 text-sm text-yellow-800">
          <p><strong>Perhatian:</strong> Karena dibuat oleh admin, masukkan password sementara untuk pengguna.</p>
        </div>
        <BaseInput v-if="!isEdit" v-model="form.password" type="password" label="Password Sementara" required />

        <div class="flex justify-end pt-4 border-t border-slate-200 mt-6">
          <BaseButton variant="ghost" type="button" @click="showModal = false" class="mr-3">Batal</BaseButton>
          <BaseButton variant="primary" type="submit">Simpan Pengguna</BaseButton>
        </div>
      </form>
    </BaseModal>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { @apply bg-slate-300 rounded-full; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { @apply bg-slate-400; }
</style>
