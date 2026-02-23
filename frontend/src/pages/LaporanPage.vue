<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { DocumentChartBarIcon, ArrowDownTrayIcon } from '@heroicons/vue/24/outline'

const auth = useAuthStore()
const toast = useToast()

const selectedLap = ref('arsip_bulanan')
const paramBulan = ref(new Date().toISOString().substring(0, 7)) // YYYY-MM
const paramDivisi = ref('')
const loading = ref(false)

const opsiLaporan = [
  { value: 'arsip_bulanan', label: 'Laporan Rekapitulasi Arsip Bulanan' },
  { value: 'peminjaman', label: 'Laporan Transaksi Peminjaman' },
  { value: 'lpj', label: 'Laporan Realisasi LPJ' }
]

const downloadReport = () => {
  loading.value = true
  
  // Karena keterbatasan backend saat ini hanya mendukung export total arsip, kita simulasikan untuk pelaporan lainnya
  const reportParam = `type=${selectedLap.value}&bulan=${paramBulan.value}&divisi=${paramDivisi.value}`
  
  setTimeout(() => {
    try {
      if (selectedLap.value === 'arsip_bulanan') {
        const url = `http://localhost:3000/api/v1/arsips/export?token=${auth.token}&${reportParam}`
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', 'Report.xlsx')
        document.body.appendChild(link)
        link.click()
        link.remove()
        toast.success('Laporan berhasil diekspor')
      } else {
        toast.info(`Format eksport ${selectedLap.value} sedang dalam pengembangan, gunakan filter di halaman masing-masing untuk saat ini.`)
      }
    } catch (e) {
      toast.error('Gagal membuat laporan')
    } finally {
      loading.value = false
    }
  }, 1000)
}
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto h-full z-0">
    <div class="mb-8">
      <h2 class="text-2xl font-bold leading-7 text-slate-900 flex items-center gap-2">
        <DocumentChartBarIcon class="w-8 h-8 text-primary-600" /> Pusat Laporan Eksekutif
      </h2>
      <p class="mt-1 text-sm text-slate-500">Cetak dan unduh laporan berkala performa pengelolaan arsip dan dokumen fisik.</p>
    </div>

    <div class="bg-white shadow-sm border border-slate-200 rounded-xl p-6 sm:p-8 relative overflow-hidden">
      <!-- Decorative background -->
      <div class="absolute right-0 top-0 -mr-20 -mt-20 opacity-5 pointer-events-none">
        <DocumentChartBarIcon class="w-96 h-96 text-primary-900" />
      </div>

      <form @submit.prevent="downloadReport" class="relative z-10 space-y-6 max-w-md border-l-4 border-primary-500 pl-6 py-2">
        
        <div>
          <label class="block text-sm font-semibold text-slate-800 mb-2">Pilih Jenis Laporan</label>
          <div class="space-y-3">
            <label v-for="opsi in opsiLaporan" :key="opsi.value" class="flex items-center p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors" :class="{'ring-2 ring-primary-500 bg-primary-50 border-primary-500': selectedLap === opsi.value}">
              <input type="radio" :value="opsi.value" v-model="selectedLap" class="h-4 w-4 text-primary-600 focus:ring-primary-600 border-slate-300" />
              <span class="ml-3 block text-sm font-medium text-slate-900">{{ opsi.label }}</span>
            </label>
          </div>
        </div>

        <div class="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
          <p class="text-xs font-bold text-slate-500 uppercase tracking-widest">Parameter Filter Laporan</p>
          <BaseInput v-model="paramBulan" type="month" label="Bulan Target" required />
          <BaseInput v-model="paramDivisi" label="Filter Kode Divisi (Opsional)" placeholder="Kosongkan untuk semua divisi" />
        </div>

        <div class="pt-4">
          <BaseButton type="submit" variant="primary" size="lg" :block="true" :loading="loading" class="shadow-lg shadow-primary-500/20">
            <ArrowDownTrayIcon class="w-5 h-5 mr-2 -ml-1" /> Buat & Unduh Laporan (.xlsx)
          </BaseButton>
          <p class="text-xs text-center text-slate-400 mt-4">File laporan akan di-generate dalam format Microsoft Excel standar.</p>
        </div>

      </form>
    </div>
  </div>
</template>
