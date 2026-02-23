import { useAuthStore } from '@/stores/auth'
import { computed } from 'vue'
import { ROLE } from '@/utils/constants'

/**
 * Composable for permission checks
 */
export function usePermission() {
  const auth = useAuthStore()

  const hasRole = (...roles) => computed(() => roles.includes(auth.user?.role))
  const isAdmin = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(auth.user?.role))
  const canInput = computed(() => ['ADMIN', 'OPERATOR_ARSIP'].includes(auth.user?.role))
  const canVerify = computed(() => ['ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'].includes(auth.user?.role))
  const canManageMaster = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(auth.user?.role))
  const canManageUsers = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(auth.user?.role))
  const canExport = computed(() => ['ADMIN', 'SUPER_ADMIN'].includes(auth.user?.role))

  return { hasRole, isAdmin, canInput, canVerify, canManageMaster, canManageUsers, canExport }
}
