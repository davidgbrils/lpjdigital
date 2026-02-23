<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import api from '@/services/api'
import { formatTanggalPendek, formatWaktuRelatif } from '@/utils/formatters'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { DocumentTextIcon, ChartBarIcon, ArrowTrendingUpIcon, ClockIcon } from '@heroicons/vue/24/outline'

const auth = useAuthStore()
const loading = ref(true)
const stats = ref(null)

onMounted(async () => {
  try {
    const res = await api.get('/dashboard/stats')
    stats.value = res.data.data
  } catch (error) {
    console.error('Failed to load dashboard stats', error)
  } finally {
    loading.value = false
  }
})

// SVG Line Chart Logic for Monthly Data
const chartHeight = 160
const chartWidth = 600
const padding = 20
const activeChartData = computed(() => {
  if (!stats.value?.perBulan || stats.value.perBulan.length === 0) return []
  const data = [...stats.value.perBulan].reverse() // The API brings backwards 11->0, we want oldest first
  const max = Math.max(...data.map(d => d.count), 10)
  const usableHeight = chartHeight - padding * 2
  const usableWidth = chartWidth - padding * 2
  
  return data.map((d, i) => {
    const x = padding + (i * (usableWidth / (data.length > 1 ? data.length - 1 : 1)))
    const y = chartHeight - padding - (d.count / max * usableHeight)
    return { x, y, value: d.count, label: d.bulan }
  })
})

const chartPath = computed(() => {
  if (activeChartData.value.length === 0) return ''
  const pts = activeChartData.value
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    // Smooth bezier curve
    const cp1x = pts[i-1].x + (pts[i].x - pts[i-1].x) / 3
    const cp1y = pts[i-1].y
    const cp2x = pts[i].x - (pts[i].x - pts[i-1].x) / 3
    const cp2y = pts[i].y
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pts[i].x} ${pts[i].y}`
  }
  return d
})

// Quick Stat Cards
const statCards = computed(() => {
  if (!stats.value) return []
  return [
    { name: 'Total Arsip (Akses Anda)', stat: stats.value.totalArsip, icon: DocumentTextIcon, color: 'text-primary-600', bg: 'bg-primary-100' },
    { name: 'Arsip Aktif', stat: stats.value.perStatus?.aktif || 0, icon: ChartBarIcon, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { name: 'Sedang Dipinjam', stat: stats.value.perStatus?.dipinjam || 0, icon: ArrowTrendingUpIcon, color: 'text-amber-600', bg: 'bg-amber-100' },
    { name: 'Jatuh Tempo (30 Hari)', stat: stats.value.jatuhTempo30Hari || 0, icon: ClockIcon, color: 'text-red-600', bg: 'bg-red-100' },
  ]
})

const getIconForAction = (action) => {
  switch (action) {
    case 'create': return '➕'
    case 'update': return '✏️'
    case 'verify': return '✅'
    case 'pinjam': return '📤'
    case 'kembali': return '📥'
    case 'download': return '⬇️'
    default: return '➡️'
  }
}
</script>

<template>
  <div class="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto z-0">
    <!-- Header -->
    <div class="md:flex md:items-center md:justify-between mb-8">
      <div class="min-w-0 flex-1">
        <h2 class="text-2xl font-bold leading-7 text-slate-900 sm:truncate sm:text-3xl sm:tracking-tight animate-fade-in">
          Dashboard Ikhtisar
        </h2>
        <p class="mt-1 text-sm text-slate-500">Ringkasan aktivitas dan kondisi arsip di lingkungan ITCC.</p>
      </div>
      <div class="mt-4 flex md:ml-4 md:mt-0 gap-3">
        <BaseButton v-if="auth.canInputArsip" variant="primary" @click="$router.push('/workspace')">
          + Tambah Arsip Baru
        </BaseButton>
      </div>
    </div>

    <div v-if="loading" class="animate-pulse space-y-6">
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-32 bg-slate-200 rounded-xl"></div>
      </div>
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div class="lg:col-span-2 h-96 bg-slate-200 rounded-xl"></div>
        <div class="h-96 bg-slate-200 rounded-xl"></div>
      </div>
    </div>

    <div v-else-if="stats" class="space-y-6">
      <!-- Stats Cards -->
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="item in statCards" :key="item.name" class="overflow-hidden rounded-xl bg-white px-4 py-5 shadow-sm border border-slate-200 sm:p-6 hover:shadow-md transition-shadow">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <div :class="[item.bg, item.color, 'p-3 rounded-lg']">
                <component :is="item.icon" class="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
            <div class="ml-5 w-0 flex-1">
              <dl>
                <dt class="truncate text-sm font-medium text-slate-500">{{ item.name }}</dt>
                <dd>
                  <div class="text-2xl font-bold text-slate-900 animate-count-up">{{ item.stat }}</div>
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
        
        <!-- Line Chart: Pertumbuhan Arsip -->
        <div class="lg:col-span-2 overflow-hidden rounded-xl bg-white shadow-sm border border-slate-200 flex flex-col">
          <div class="border-b border-slate-200 px-6 py-4">
            <h3 class="text-base font-semibold leading-6 text-slate-900">Penambahan Arsip (12 Bulan Terakhir)</h3>
          </div>
          <div class="p-6 flex-1 flex items-center justify-center bg-slate-50/50">
            <div class="w-full h-full min-h-[160px] overflow-hidden relative">
              <svg :viewBox="`0 0 ${chartWidth} ${chartHeight}`" class="w-full h-full drop-shadow-sm overflow-visible">
                <!-- Grid lines -->
                <line x1="20" y1="20" x2="580" y2="20" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4" />
                <line x1="20" y1="80" x2="580" y2="80" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4" />
                <line x1="20" y1="140" x2="580" y2="140" stroke="#e2e8f0" stroke-width="1" />
                
                <!-- Data Path -->
                <path :d="chartPath" fill="none" stroke="#3b82f6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="animate-fade-in" />
                
                <!-- Data Points & Labels -->
                <g v-for="(pt, idx) in activeChartData" :key="idx" class="group">
                  <!-- Hover invisible area -->
                  <circle :cx="pt.x" :cy="pt.y" r="15" fill="transparent" class="cursor-pointer" />
                  <!-- Visible dot -->
                  <circle :cx="pt.x" :cy="pt.y" r="4" fill="#ffffff" stroke="#3b82f6" stroke-width="2" class="transition-all group-hover:r-5 group-hover:stroke-[3px]" />
                  <!-- Tooltip -->
                  <text :x="pt.x" :y="pt.y - 12" text-anchor="middle" font-size="12" fill="#1e293b" class="opacity-0 group-hover:opacity-100 transition-opacity font-semibold">
                    {{ pt.value }}
                  </text>
                  <!-- Label (show every 2nd or all if fits) -->
                  <text :x="pt.x" y="155" text-anchor="middle" font-size="10" fill="#64748b" class="font-medium">
                    {{ pt.label.substring(0, 3) }}
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        <!-- Progress Bars: Komposisi Jenis Dokumen -->
        <div class="overflow-hidden rounded-xl bg-white shadow-sm border border-slate-200 flex flex-col">
          <div class="border-b border-slate-200 px-6 py-4">
            <h3 class="text-base font-semibold leading-6 text-slate-900">Komposisi Dokumen (Top 8)</h3>
          </div>
          <div class="p-6 flex-1 bg-slate-50/50">
            <div class="space-y-4">
              <div v-for="(jenis, idx) in stats.perJenis" :key="idx">
                <div class="flex items-center justify-between text-sm mb-1">
                  <span class="font-medium text-slate-700 truncate pr-2">{{ jenis.nama }}</span>
                  <span class="text-slate-500 shrink-0 font-mono">{{ jenis.count }} ({{ jenis.persen }}%)</span>
                </div>
                <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div class="bg-primary-500 h-1.5 rounded-full" :style="`width: ${jenis.persen}%`"></div>
                </div>
              </div>
              <div v-if="stats.perJenis?.length === 0" class="text-center text-sm text-slate-500 py-4">Belum ada data</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Row: Recent & Timeline -->
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
        
        <!-- Arsip Terbaru -->
        <div class="overflow-hidden rounded-xl bg-white shadow-sm border border-slate-200 flex flex-col">
          <div class="border-b border-slate-200 px-6 py-4 flex justify-between items-center">
            <h3 class="text-base font-semibold leading-6 text-slate-900">Arsip Baru Ditambahkan</h3>
            <router-link to="/arsip" class="text-sm font-medium text-primary-600 hover:text-primary-700">Lihat Semua</router-link>
          </div>
          <div class="flex-1 overflow-y-auto">
            <ul role="list" class="divide-y divide-slate-100 p-0 m-0 list-none">
              <li v-for="arsip in stats.terbaru" :key="arsip.id" class="px-6 py-4 hover:bg-slate-50 transition-colors">
                <div class="flex items-center justify-between">
                  <div class="flex-1 min-w-0 pr-4">
                    <router-link :to="`/arsip/${arsip.id}`" class="text-sm font-medium text-primary-600 hover:text-primary-800 truncate block">
                      {{ arsip.judul }}
                    </router-link>
                    <p class="mt-1 text-xs text-slate-500 truncate">{{ arsip.jenis }} • Oleh {{ arsip.pembuat }}</p>
                  </div>
                  <div class="flex-shrink-0 flex items-end flex-col gap-1">
                    <StatusBadge :status="arsip.status" />
                    <span class="text-[11px] text-slate-400">{{ formatWaktuRelatif(arsip.createdAt) }}</span>
                  </div>
                </div>
              </li>
              <li v-if="stats.terbaru?.length === 0" class="px-6 py-8 text-center text-sm text-slate-500">
                Belum ada arsip
              </li>
            </ul>
          </div>
        </div>

        <!-- Aktivitas Terkini (Timeline) -->
        <div class="overflow-hidden rounded-xl bg-white shadow-sm border border-slate-200 flex flex-col">
          <div class="border-b border-slate-200 px-6 py-4">
            <h3 class="text-base font-semibold leading-6 text-slate-900">Aktivitas Sistem Terkini</h3>
          </div>
          <div class="p-6 flex-1 overflow-y-auto min-h-[300px]">
            <div class="flow-root">
              <ul role="list" class="-mb-8">
                <li v-for="(log, idx) in stats.aktivitasTerkini" :key="log.id">
                  <div class="relative pb-8">
                    <!-- Line -->
                    <span v-if="idx !== stats.aktivitasTerkini.length - 1" class="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true"></span>
                    <div class="relative flex space-x-3">
                      <div>
                        <span class="h-8 w-8 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center shrink-0">
                          <span class="text-sm">{{ getIconForAction(log.action) }}</span>
                        </span>
                      </div>
                      <div class="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                        <div class="text-sm text-slate-500">
                          <span class="font-medium text-slate-900">{{ log.user }}</span>
                          {{ log.keterangan || 'melakukan aksi' }}
                          <span v-if="log.arsip" class="font-medium text-slate-900">"{{ log.arsip }}"</span>
                        </div>
                        <div class="whitespace-nowrap text-right text-xs text-slate-400">
                          <time :datetime="log.createdAt">{{ formatWaktuRelatif(log.createdAt) }}</time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
                <li v-if="stats.aktivitasTerkini?.length === 0" class="text-center text-sm text-slate-500 pb-8">
                  Belum ada aktivitas tercatat
                </li>
              </ul>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>
