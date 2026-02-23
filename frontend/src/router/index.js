import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: { guest: true }
  },
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'Dashboard', component: () => import('@/pages/DashboardPage.vue'), meta: { title: 'Dashboard', icon: '🏠' } },
      { path: 'workspace', name: 'Workspace', component: () => import('@/pages/WorkspacePage.vue'), meta: { title: 'Workspace Input', icon: '📝', roles: ['ADMIN', 'OPERATOR_ARSIP'] } },
      { path: 'workspace/:id/edit', name: 'WorkspaceEdit', component: () => import('@/pages/WorkspacePage.vue'), meta: { title: 'Edit Arsip', icon: '📝', roles: ['ADMIN', 'OPERATOR_ARSIP'] }, props: true },
      { path: 'arsip', name: 'ArsipList', component: () => import('@/pages/ArsipListPage.vue'), meta: { title: 'Daftar Arsip', icon: '📁' } },
      { path: 'arsip/:id', name: 'ArsipDetail', component: () => import('@/pages/ArsipDetailPage.vue'), meta: { title: 'Detail Arsip', icon: '📄' }, props: true },
      { path: 'peminjaman', name: 'Peminjaman', component: () => import('@/pages/PeminjamanPage.vue'), meta: { title: 'Peminjaman', icon: '📤' } },
      { path: 'lpj', name: 'LPJ', component: () => import('@/pages/LPJPage.vue'), meta: { title: 'LPJ', icon: '📊', roles: ['ADMIN', 'SUPER_ADMIN', 'OPERATOR_ARSIP', 'VERIFIKATOR'] } },
      { path: 'master', name: 'MasterData', component: () => import('@/pages/MasterDataPage.vue'), meta: { title: 'Master Data', icon: '⚙️', roles: ['ADMIN', 'SUPER_ADMIN'] } },
      { path: 'users', name: 'Users', component: () => import('@/pages/UsersPage.vue'), meta: { title: 'Manajemen User', icon: '👥', roles: ['ADMIN', 'SUPER_ADMIN'] } },
      { path: 'laporan', name: 'Laporan', component: () => import('@/pages/LaporanPage.vue'), meta: { title: 'Laporan', icon: '📈', roles: ['ADMIN', 'SUPER_ADMIN'] } },
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore()

  if (!auth.isLoggedIn && to.meta.requiresAuth) {
    return next({ name: 'Login' })
  }

  if (auth.isLoggedIn && to.meta.guest) {
    return next({ name: 'Dashboard' })
  }

  // Role check
  if (to.meta.roles && auth.user && !to.meta.roles.includes(auth.user.role)) {
    return next({ name: 'Dashboard' })
  }

  next()
})

export default router
