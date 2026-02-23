/**
 * Input Validation Schemas — express-validator
 */
const { body, param, query } = require('express-validator');

/** Collect validation errors and throw */
const { validationResult } = require('express-validator');
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validasi gagal',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// ═══ AUTH ═══
const loginRules = [
  body('email').isEmail().withMessage('Email tidak valid').normalizeEmail(),
  body('password').notEmpty().withMessage('Password wajib diisi'),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Password saat ini wajib diisi'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password baru minimal 6 karakter'),
];

const profileRules = [
  body('name').optional().isString().trim().isLength({ min: 2 }).withMessage('Nama minimal 2 karakter'),
  body('jabatan').optional().isString().trim(),
];

// ═══ ARSIP ═══
const createArsipRules = [
  body('nomorDokumen').trim().notEmpty().withMessage('Nomor dokumen wajib diisi')
    .isLength({ min: 3, max: 150 }).withMessage('Nomor dokumen 3-150 karakter'),
  body('tanggalDokumen').notEmpty().withMessage('Tanggal dokumen wajib diisi')
    .isISO8601().withMessage('Format tanggal tidak valid'),
  body('judulDokumen').trim().notEmpty().withMessage('Judul dokumen wajib diisi')
    .isLength({ max: 600 }).withMessage('Judul maksimal 600 karakter'),
  body('jenisDokumenId').notEmpty().withMessage('Jenis dokumen wajib dipilih')
    .isInt().withMessage('Jenis dokumen harus berupa angka'),
  body('klasifikasiId').notEmpty().withMessage('Klasifikasi wajib dipilih')
    .isInt().withMessage('Klasifikasi harus berupa angka'),
  body('divisiId').notEmpty().withMessage('Divisi wajib dipilih')
    .isInt().withMessage('Divisi harus berupa angka'),
  body('penulisVendor').trim().notEmpty().withMessage('Penulis/vendor wajib diisi')
    .isLength({ max: 250 }).withMessage('Penulis/vendor maksimal 250 karakter'),
  body('tingkatKeaslian').optional().isIn(['asli', 'salinan', 'foto_kopi', 'scan']).withMessage('Tingkat keaslian tidak valid'),
  body('jumlahDokumen').optional().isInt({ min: 1, max: 9999 }).withMessage('Jumlah dokumen 1-9999'),
  body('satuan').optional().isIn(['lembar', 'berkas', 'bundel', 'buku', 'file']).withMessage('Satuan tidak valid'),
  body('klasifikasiKeamanan').optional().isIn(['biasa', 'terbatas', 'rahasia', 'sangat_rahasia']).withMessage('Klasifikasi keamanan tidak valid'),
  body('keterangan').optional().isLength({ max: 3000 }).withMessage('Keterangan maksimal 3000 karakter'),
  body('kataKunci').optional().isString(),
  body('ruanganId').optional().isInt(),
  body('rak').optional().isLength({ max: 30 }),
  body('shaf').optional().isLength({ max: 30 }),
  body('nomorBoks').optional().isLength({ max: 60 }),
  body('nomorFolder').optional().isLength({ max: 60 }),
];

const updateArsipRules = [
  body('nomorDokumen').optional().trim().isLength({ min: 3, max: 150 }),
  body('tanggalDokumen').optional().isISO8601(),
  body('judulDokumen').optional().trim().isLength({ max: 600 }),
  body('jenisDokumenId').optional().isInt(),
  body('klasifikasiId').optional().isInt(),
  body('divisiId').optional().isInt(),
  body('penulisVendor').optional().trim().isLength({ max: 250 }),
  body('tingkatKeaslian').optional().isIn(['asli', 'salinan', 'foto_kopi', 'scan']),
  body('jumlahDokumen').optional().isInt({ min: 1, max: 9999 }),
  body('satuan').optional().isIn(['lembar', 'berkas', 'bundel', 'buku', 'file']),
  body('klasifikasiKeamanan').optional().isIn(['biasa', 'terbatas', 'rahasia', 'sangat_rahasia']),
  body('keterangan').optional().isLength({ max: 3000 }),
  body('kataKunci').optional().isString(),
  body('ruanganId').optional().isInt(),
];

// ═══ PEMINJAMAN ═══
const createPeminjamanRules = [
  body('arsipId').notEmpty().withMessage('Arsip wajib dipilih').isUUID(),
  body('keperluan').trim().notEmpty().withMessage('Keperluan wajib diisi'),
  body('tanggalPinjam').notEmpty().isISO8601(),
  body('tanggalKembaliRencana').notEmpty().isISO8601(),
];

// ═══ USER ═══
const createUserRules = [
  body('name').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('email').isEmail().withMessage('Email tidak valid').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  body('role').isIn(['SUPER_ADMIN', 'ADMIN', 'OPERATOR_ARSIP', 'VERIFIKATOR', 'VIEWER']).withMessage('Role tidak valid'),
  body('nip').optional().isString(),
  body('divisi').optional().isString(),
  body('jabatan').optional().isString(),
];

const updateUserRules = [
  body('name').optional().trim().isLength({ min: 2 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('role').optional().isIn(['SUPER_ADMIN', 'ADMIN', 'OPERATOR_ARSIP', 'VERIFIKATOR', 'VIEWER']),
  body('nip').optional().isString(),
  body('divisi').optional().isString(),
  body('jabatan').optional().isString(),
];

// ═══ MASTER DATA ═══
const masterKlasifikasiRules = [
  body('kode').trim().notEmpty().isLength({ max: 20 }),
  body('nama').trim().notEmpty().isLength({ max: 200 }),
  body('level').isIn(['KODE', 'SUB_KODE', 'SUB_SUB_KODE']),
  body('parentId').optional({ nullable: true }).isInt(),
  body('retensiAktif').optional().isInt({ min: 0 }),
  body('retensiInaktif').optional().isInt({ min: 0 }),
  body('nasibAkhir').optional().isIn(['permanen', 'musnah', 'dinilai_kembali']),
];

const masterJenisRules = [
  body('kode').trim().notEmpty(),
  body('nama').trim().notEmpty(),
  body('singkatan').optional().isString(),
  body('defaultKlasifikasiKeamanan').optional().isIn(['biasa', 'terbatas', 'rahasia', 'sangat_rahasia']),
];

const masterDivisiRules = [
  body('kode').trim().notEmpty(),
  body('nama').trim().notEmpty(),
  body('singkatan').optional().isString(),
  body('parentId').optional({ nullable: true }).isInt(),
  body('kepala').optional().isString(),
];

const masterGedungRules = [
  body('kode').trim().notEmpty(),
  body('nama').trim().notEmpty(),
  body('alamat').optional().isString(),
];

const masterRuanganRules = [
  body('gedungId').notEmpty().isInt(),
  body('kode').trim().notEmpty(),
  body('nama').trim().notEmpty(),
  body('lantai').trim().notEmpty(),
  body('jenisRuangan').optional().isIn(['arsip', 'kerja', 'server']),
];

module.exports = {
  validate,
  loginRules,
  changePasswordRules,
  profileRules,
  createArsipRules,
  updateArsipRules,
  createPeminjamanRules,
  createUserRules,
  updateUserRules,
  masterKlasifikasiRules,
  masterJenisRules,
  masterDivisiRules,
  masterGedungRules,
  masterRuanganRules,
};
