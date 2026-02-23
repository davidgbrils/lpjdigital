<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import BaseButton from '@/components/ui/BaseButton.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const errorMsg = ref('')
const loading = ref(false)
const showPassword = ref(false)

onMounted(() => {
  if (auth.isLoggedIn) {
    router.replace(route.query.redirect || '/')
  }
})

const doLogin = async () => {
  if (!form.email || !form.password) {
    errorMsg.value = 'Email dan password harus diisi'
    return
  }

  loading.value = true
  errorMsg.value = ''
  
  try {
    await auth.login(form)
    router.replace(route.query.redirect || '/')
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Login gagal, periksa koneksi Anda.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen bg-white font-sans">
    
    <!-- Bagian Kiri: Split Screen Branding & Info (Hidden di Mobile) -->
    <div class="hidden lg:flex lg:w-1/2 flex-col justify-between bg-itcc-navy relative overflow-hidden">
      <!-- Ornamen Dekorasi Background -->
      <div class="absolute inset-0 z-0 opacity-10">
        <svg fill="none" viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute h-full w-full">
          <path d="M0 100 C 20 0 50 0 100 100 Z" fill="#ffffff"></path>
          <path d="M0 50 C 50 100 80 100 100 0 Z" fill="#ffffff" opacity="0.5"></path>
        </svg>
      </div>
      <div class="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-itcc-accent opacity-20 blur-3xl"></div>
      <div class="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-blue-500 opacity-20 blur-3xl"></div>
      
      <!-- Konten Branding -->
      <div class="relative z-10 p-12 mt-12">
        <div class="flex items-center gap-4 mb-16 animate-fade-in">
          <div class="h-14 w-14 rounded-xl bg-itcc-accent flex items-center justify-center text-white font-bold text-3xl shadow-lg shadow-itcc-accent/30">
            A
          </div>
          <h1 class="text-white font-bold tracking-tight text-3xl">ArSIP <span class="text-itcc-accent">Digital</span></h1>
        </div>

        <div class="text-white space-y-6 max-w-lg mb-12 animate-slide-in-right" style="animation-delay: 100ms; animation-fill-mode: both;">
          <h2 class="text-4xl font-extrabold leading-tight tracking-tight">
            Manajemen Arsip Modern <br/>
            Untuk <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">ITCC</span>
          </h2>
          <p class="text-lg text-slate-300 leading-relaxed font-medium">
            Sistem informasi pengelolaan arsip digital terintegrasi. Akses cepat, aman, dan tertata rapi dalam satu platform terpusat.
          </p>
        </div>

        <div class="grid grid-cols-2 gap-6 mt-16 animate-slide-in-right" style="animation-delay: 200ms; animation-fill-mode: both;">
          <div class="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10">
            <div class="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
              <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <h3 class="text-white font-semibold text-lg mb-1">Aman & Terjamin</h3>
            <p class="text-slate-400 text-sm">Proteksi lapis keamanan level enterprise</p>
          </div>
          <div class="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10">
            <div class="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
              <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h3 class="text-white font-semibold text-lg mb-1">Akses Bebas Hambatan</h3>
            <p class="text-slate-400 text-sm">Platform cepat dari segala perangkat</p>
          </div>
        </div>
      </div>
      
      <div class="relative z-10 p-12 text-sm text-slate-400 font-medium">
        &copy; {{ new Date().getFullYear() }} Information Technology Certification Center. Seluruh hak cipta dilindungi.
      </div>
    </div>

    <!-- Bagian Kanan: Form Login -->
    <div class="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 xl:p-24 relative bg-slate-50">
      
      <div v-if="errorMsg" class="absolute top-8 w-full max-w-sm px-4 left-1/2 transform -translate-x-1/2 z-20">
        <div class="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm flex items-start gap-3">
          <svg class="h-5 w-5 text-red-500 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd" /></svg>
          <div class="text-sm font-medium text-red-800">{{ errorMsg }}</div>
        </div>
      </div>

      <div class="w-full max-w-md bg-white p-8 sm:p-10 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative z-10 animate-scale-in">
        
        <div class="lg:hidden flex items-center gap-3 mb-10 justify-center">
          <div class="h-10 w-10 rounded bg-itcc-accent flex items-center justify-center text-white font-bold text-xl">A</div>
          <span class="text-itcc-navy font-bold text-2xl tracking-wide">ArSIP <span class="text-itcc-accent">Digital</span></span>
        </div>

        <div class="mb-10 text-center lg:text-left">
          <h2 class="text-2xl font-bold text-slate-800 tracking-tight">Selamat Datang 👋</h2>
          <p class="mt-2 text-sm text-slate-500">Silakan masuk dengan akun ITCC Anda.</p>
        </div>

        <form class="space-y-6" @submit.prevent="doLogin">
          
          <div class="space-y-1">
            <label for="email" class="block text-sm font-medium text-slate-700">Email Utama</label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" /></svg>
              </div>
              <input id="email" v-model="form.email" type="email" autocomplete="email" required 
                class="block w-full pl-10 pr-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm transition-shadow outline-none" 
                placeholder="nama@itcc.id" />
            </div>
          </div>

          <div class="space-y-1">
            <div class="flex items-center justify-between">
              <label for="password" class="block text-sm font-medium text-slate-700">Kata Sandi</label>
            </div>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              </div>
              <input id="password" v-model="form.password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required 
                class="block w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm transition-shadow outline-none" 
                placeholder="••••••••" />
              <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none">
                <svg v-if="!showPassword" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                <svg v-else class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
              </button>
            </div>
          </div>

          <BaseButton type="submit" variant="primary" size="lg" :block="true" :loading="loading" class="mt-8 rounded-xl shadow-lg shadow-primary-500/30">
            Masuk ke Sistem
          </BaseButton>

        </form>
      </div>

    </div>
  </div>
</template>
