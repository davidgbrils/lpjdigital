/**
 * App Constants — all reference data for UI
 */

export const ROLE = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  OPERATOR_ARSIP: 'OPERATOR_ARSIP',
  VERIFIKATOR: 'VERIFIKATOR',
  VIEWER: 'VIEWER',
}

export const ROLE_LABELS = {
  SUPER_ADMIN: { label: 'Super Admin', color: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
  ADMIN: { label: 'Admin', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  OPERATOR_ARSIP: { label: 'Operator Arsip', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  VERIFIKATOR: { label: 'Verifikator', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  VIEWER: { label: 'Viewer', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
}

export const STATUS_ARSIP = {
  draft: { label: 'Draft', color: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' },
  aktif: { label: 'Aktif', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  inaktif: { label: 'Inaktif', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  dipinjam: { label: 'Dipinjam', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  musnah: { label: 'Musnah', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
}

export const STATUS_PEMINJAMAN = {
  pending: { label: 'Menunggu', color: 'bg-yellow-100 text-yellow-700' },
  disetujui: { label: 'Disetujui', color: 'bg-blue-100 text-blue-700' },
  dipinjam: { label: 'Dipinjam', color: 'bg-emerald-100 text-emerald-700' },
  dikembalikan: { label: 'Dikembalikan', color: 'bg-slate-100 text-slate-600' },
  ditolak: { label: 'Ditolak', color: 'bg-red-100 text-red-700' },
}

export const KLASIFIKASI_KEAMANAN = {
  biasa: { label: 'Biasa', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', level: 0 },
  terbatas: { label: 'Terbatas', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500', level: 1 },
  rahasia: { label: 'Rahasia', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500', level: 2 },
  sangat_rahasia: { label: 'Sangat Rahasia', color: 'bg-red-100 text-red-700', dot: 'bg-red-600', level: 3 },
}

export const TINGKAT_KEASLIAN = [
  { value: 'asli', label: 'Asli' },
  { value: 'salinan', label: 'Salinan' },
  { value: 'foto_kopi', label: 'Foto Kopi' },
  { value: 'scan', label: 'Scan' },
]

export const SATUAN_DOKUMEN = [
  { value: 'lembar', label: 'Lembar' },
  { value: 'berkas', label: 'Berkas' },
  { value: 'bundel', label: 'Bundel' },
  { value: 'buku', label: 'Buku' },
  { value: 'file', label: 'File' },
]

export const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Tanggal Dibuat' },
  { value: 'tanggalDokumen', label: 'Tanggal Dokumen' },
  { value: 'judulDokumen', label: 'Judul' },
  { value: 'nomorDokumen', label: 'Nomor Dokumen' },
]

export const AKSI_LOG = {
  create: { label: 'Dibuat', color: 'text-emerald-600', icon: '➕' },
  update: { label: 'Diperbarui', color: 'text-blue-600', icon: '✏️' },
  delete: { label: 'Dihapus', color: 'text-red-600', icon: '🗑️' },
  view: { label: 'Dilihat', color: 'text-slate-500', icon: '👁️' },
  download: { label: 'Diunduh', color: 'text-purple-600', icon: '⬇️' },
  verify: { label: 'Diverifikasi', color: 'text-emerald-600', icon: '✅' },
  reject_verify: { label: 'Ditolak', color: 'text-red-600', icon: '❌' },
  pinjam: { label: 'Dipinjam', color: 'text-blue-600', icon: '📤' },
  kembali: { label: 'Dikembalikan', color: 'text-emerald-600', icon: '📥' },
}
