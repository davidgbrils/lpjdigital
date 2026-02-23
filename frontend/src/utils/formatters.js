/**
 * Formatters — date, file size, relative time, truncate
 */
import dayjs from 'dayjs'
import 'dayjs/locale/id'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)
dayjs.locale('id')

/** Format tanggal panjang Indonesia: "Senin, 29 Januari 2024" */
export function formatTanggal(date) {
  if (!date) return '-'
  return dayjs(date).format('dddd, D MMMM YYYY')
}

/** Format tanggal pendek: "29 Jan 2024" */
export function formatTanggalPendek(date) {
  if (!date) return '-'
  return dayjs(date).format('D MMM YYYY')
}

/** Format waktu relatif: "2 jam yang lalu" */
export function formatWaktuRelatif(date) {
  if (!date) return '-'
  return dayjs(date).fromNow()
}

/** Format ukuran file: "1.5 MB" */
export function formatUkuranFile(bytes) {
  if (!bytes) return '-'
  const b = Number(bytes)
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/** Format Rupiah: "Rp 1.500.000" */
export function formatRupiah(amount) {
  if (amount === null || amount === undefined) return '-'
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount)
}

/** Truncate string */
export function truncate(str, length = 50) {
  if (!str) return ''
  return str.length > length ? str.substring(0, length) + '...' : str
}

/** Format datetime string for input[type=date] */
export function toDateInput(date) {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD')
}
