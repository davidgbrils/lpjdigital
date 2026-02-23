/**
 * Arsip Controller — CRUD, verify, reject, bulk, export, preview, download
 */
const prisma = require('../config/database');
const { getAccessibleLevels } = require('../middlewares/auth');
const path = require('path');
const fs = require('fs');

const ARSIP_INCLUDE = {
  jenisDokumen: { select: { id: true, kode: true, nama: true, singkatan: true } },
  klasifikasi: { select: { id: true, kode: true, nama: true, level: true } },
  divisi: { select: { id: true, kode: true, nama: true, singkatan: true } },
  ruangan: { select: { id: true, kode: true, nama: true, lantai: true, gedung: { select: { id: true, kode: true, nama: true } } } },
  pembuat: { select: { id: true, name: true, nip: true } },
  verifikator: { select: { id: true, name: true, nip: true } },
};

/**
 * Generate kode arsip: ITCC/YYYY/NNNNN
 */
async function generateKodeArsip() {
  const year = new Date().getFullYear();
  const prefix = `ITCC/${year}/`;
  const last = await prisma.arsip.findFirst({
    where: { kodeArsip: { startsWith: prefix } },
    orderBy: { kodeArsip: 'desc' },
    select: { kodeArsip: true }
  });
  let seq = 1;
  if (last && last.kodeArsip) {
    const parts = last.kodeArsip.split('/');
    seq = parseInt(parts[2] || '0') + 1;
  }
  return `${prefix}${String(seq).padStart(5, '0')}`;
}

/**
 * Calculate retention dates from klasifikasi
 */
async function calcRetention(klasifikasiId, tanggalDokumen) {
  const klas = await prisma.klasifikasi.findUnique({ where: { id: klasifikasiId } });
  if (!klas) return {};
  const base = new Date(tanggalDokumen);
  return {
    tanggalJatuhTempoAktif: new Date(base.getFullYear() + klas.retensiAktif, base.getMonth(), base.getDate()),
    tanggalJatuhTempoInaktif: new Date(base.getFullYear() + klas.retensiAktif + klas.retensiInaktif, base.getMonth(), base.getDate()),
  };
}

/** GET /api/v1/arsips */
const list = async (req, res, next) => {
  try {
    const { page = 1, perPage = 20, search, jenisDokumenId, divisiId, klasifikasiId, status, klasifikasiKeamanan, tanggalDari, tanggalSampai, ruanganId, rak, nomorBoks, dibuatOleh, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const where = { deletedAt: null };

    // Security filter
    const levels = getAccessibleLevels(req.user.role);
    where.klasifikasiKeamanan = { in: levels };

    // Search
    if (search) {
      where.OR = [
        { nomorDokumen: { contains: search, mode: 'insensitive' } },
        { judulDokumen: { contains: search, mode: 'insensitive' } },
        { penulisVendor: { contains: search, mode: 'insensitive' } },
        { kataKunci: { contains: search, mode: 'insensitive' } },
        { kodeArsip: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Filters
    if (jenisDokumenId) where.jenisDokumenId = parseInt(jenisDokumenId);
    if (divisiId) where.divisiId = parseInt(divisiId);
    if (klasifikasiId) where.klasifikasiId = parseInt(klasifikasiId);
    if (status) where.status = status;
    if (klasifikasiKeamanan && levels.includes(klasifikasiKeamanan)) where.klasifikasiKeamanan = klasifikasiKeamanan;
    if (ruanganId) where.ruanganId = parseInt(ruanganId);
    if (rak) where.rak = { contains: rak, mode: 'insensitive' };
    if (nomorBoks) where.nomorBoks = { contains: nomorBoks, mode: 'insensitive' };
    if (dibuatOleh && ['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) where.dibuatOleh = dibuatOleh;
    if (tanggalDari) where.tanggalDokumen = { ...where.tanggalDokumen, gte: new Date(tanggalDari) };
    if (tanggalSampai) where.tanggalDokumen = { ...where.tanggalDokumen, lte: new Date(tanggalSampai) };

    const skip = (parseInt(page) - 1) * parseInt(perPage);
    const [arsips, total] = await Promise.all([
      prisma.arsip.findMany({
        where,
        include: ARSIP_INCLUDE,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: parseInt(perPage),
      }),
      prisma.arsip.count({ where }),
    ]);

    // Remove ocrExtractedText from response
    const data = arsips.map(a => { const { ocrExtractedText, ...rest } = a; return rest; });

    res.json({
      success: true,
      data,
      meta: {
        currentPage: parseInt(page),
        lastPage: Math.ceil(total / parseInt(perPage)),
        total,
        perPage: parseInt(perPage),
      }
    });
  } catch (err) { next(err); }
};

/** POST /api/v1/arsips */
const create = async (req, res, next) => {
  try {
    const kodeArsip = await generateKodeArsip();
    const retention = await calcRetention(parseInt(req.body.klasifikasiId), req.body.tanggalDokumen);

    const data = {
      nomorDokumen: req.body.nomorDokumen,
      kodeArsip,
      tanggalDokumen: new Date(req.body.tanggalDokumen),
      tanggalDiterima: req.body.tanggalDiterima ? new Date(req.body.tanggalDiterima) : null,
      judulDokumen: req.body.judulDokumen,
      jenisDokumenId: parseInt(req.body.jenisDokumenId),
      klasifikasiId: parseInt(req.body.klasifikasiId),
      divisiId: parseInt(req.body.divisiId),
      penulisVendor: req.body.penulisVendor,
      tingkatKeaslian: req.body.tingkatKeaslian || 'asli',
      jumlahDokumen: parseInt(req.body.jumlahDokumen) || 1,
      satuan: req.body.satuan || 'berkas',
      klasifikasiKeamanan: req.body.klasifikasiKeamanan || 'biasa',
      status: req.body.status || 'draft',
      keterangan: req.body.keterangan || null,
      kataKunci: req.body.kataKunci || null,
      ruanganId: req.body.ruanganId ? parseInt(req.body.ruanganId) : null,
      rak: req.body.rak || null,
      shaf: req.body.shaf || null,
      nomorBoks: req.body.nomorBoks || null,
      nomorFolder: req.body.nomorFolder || null,
      dibuatOleh: req.user.id,
      ...retention,
    };

    // File upload
    if (req.file) {
      data.filePath = req.file.path.replace(/\\/g, '/');
      data.fileOriginalName = req.file.originalname;
      data.fileSize = BigInt(req.file.size);
      data.fileMimeType = req.file.mimetype;
    }

    const arsip = await prisma.arsip.create({ data, include: ARSIP_INCLUDE });

    // Log
    await prisma.arsipLog.create({
      data: {
        arsipId: arsip.id,
        userId: req.user.id,
        action: 'create',
        keterangan: 'Arsip baru dibuat',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      }
    });

    const { ocrExtractedText, ...result } = arsip;
    res.status(201).json({ success: true, message: 'Arsip berhasil dibuat', data: result });
  } catch (err) { next(err); }
};

/** GET /api/v1/arsips/:id */
const detail = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        ...ARSIP_INCLUDE,
        logs: { orderBy: { createdAt: 'desc' }, take: 20, include: { user: { select: { id: true, name: true } } } },
        peminjamans: { where: { status: { in: ['pending', 'disetujui', 'dipinjam'] } }, include: { peminjam: { select: { id: true, name: true } } } },
      }
    });

    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });

    // Security check
    const levels = getAccessibleLevels(req.user.role);
    if (!levels.includes(arsip.klasifikasiKeamanan)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak berdasarkan klasifikasi keamanan' });
    }

    // Log view
    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'view', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    const { ocrExtractedText, ...result } = arsip;
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

/** PUT /api/v1/arsips/:id */
const update = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });

    // Operator hanya bisa edit arsip sendiri yang masih draft
    if (req.user.role === 'OPERATOR_ARSIP') {
      if (arsip.dibuatOleh !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Anda hanya bisa mengedit arsip yang Anda buat' });
      }
      if (arsip.status !== 'draft') {
        return res.status(403).json({ success: false, message: 'Arsip yang sudah diverifikasi tidak bisa diedit' });
      }
    }

    const data = {};
    const fields = ['nomorDokumen', 'judulDokumen', 'penulisVendor', 'tingkatKeaslian', 'satuan', 'klasifikasiKeamanan', 'keterangan', 'kataKunci', 'rak', 'shaf', 'nomorBoks', 'nomorFolder', 'status'];
    fields.forEach(f => { if (req.body[f] !== undefined) data[f] = req.body[f]; });

    if (req.body.tanggalDokumen) data.tanggalDokumen = new Date(req.body.tanggalDokumen);
    if (req.body.tanggalDiterima) data.tanggalDiterima = new Date(req.body.tanggalDiterima);
    if (req.body.jenisDokumenId) data.jenisDokumenId = parseInt(req.body.jenisDokumenId);
    if (req.body.klasifikasiId) data.klasifikasiId = parseInt(req.body.klasifikasiId);
    if (req.body.divisiId) data.divisiId = parseInt(req.body.divisiId);
    if (req.body.jumlahDokumen) data.jumlahDokumen = parseInt(req.body.jumlahDokumen);
    if (req.body.ruanganId) data.ruanganId = parseInt(req.body.ruanganId);

    // Recalculate retention if klasifikasi changed
    if (data.klasifikasiId) {
      const retention = await calcRetention(data.klasifikasiId, data.tanggalDokumen || arsip.tanggalDokumen);
      Object.assign(data, retention);
    }

    // File upload
    if (req.file) {
      data.filePath = req.file.path.replace(/\\/g, '/');
      data.fileOriginalName = req.file.originalname;
      data.fileSize = BigInt(req.file.size);
      data.fileMimeType = req.file.mimetype;
    }

    const updated = await prisma.arsip.update({ where: { id: req.params.id }, data, include: ARSIP_INCLUDE });

    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'update', keterangan: 'Arsip diperbarui', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    const { ocrExtractedText, ...result } = updated;
    res.json({ success: true, message: 'Arsip berhasil diperbarui', data: result });
  } catch (err) { next(err); }
};

/** DELETE /api/v1/arsips/:id (soft delete) */
const remove = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });

    await prisma.arsip.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });

    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'delete', keterangan: 'Arsip dihapus (soft delete)', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    res.json({ success: true, message: 'Arsip berhasil dihapus' });
  } catch (err) { next(err); }
};

/** DELETE /api/v1/arsips/bulk */
const bulkDelete = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ success: false, message: 'ids harus berupa array' });

    await prisma.arsip.updateMany({ where: { id: { in: ids }, deletedAt: null }, data: { deletedAt: new Date() } });

    for (const id of ids) {
      await prisma.arsipLog.create({
        data: { arsipId: id, userId: req.user.id, action: 'delete', keterangan: 'Bulk delete', ipAddress: req.ip, userAgent: req.get('user-agent') }
      });
    }

    res.json({ success: true, message: `${ids.length} arsip berhasil dihapus` });
  } catch (err) { next(err); }
};

/** GET /api/v1/arsips/:id/preview */
const preview = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null }, select: { filePath: true, fileMimeType: true, klasifikasiKeamanan: true } });
    if (!arsip || !arsip.filePath) return res.status(404).json({ success: false, message: 'File tidak ditemukan' });

    const levels = getAccessibleLevels(req.user.role);
    if (!levels.includes(arsip.klasifikasiKeamanan)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const filePath = path.resolve(arsip.filePath);
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'File fisik tidak ditemukan' });

    res.setHeader('Content-Type', arsip.fileMimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', 'inline');
    fs.createReadStream(filePath).pipe(res);
  } catch (err) { next(err); }
};

/** GET /api/v1/arsips/:id/download */
const download = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null }, select: { id: true, filePath: true, fileOriginalName: true, fileMimeType: true, klasifikasiKeamanan: true } });
    if (!arsip || !arsip.filePath) return res.status(404).json({ success: false, message: 'File tidak ditemukan' });

    const levels = getAccessibleLevels(req.user.role);
    if (!levels.includes(arsip.klasifikasiKeamanan)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'download', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    const filePath = path.resolve(arsip.filePath);
    res.download(filePath, arsip.fileOriginalName || 'document');
  } catch (err) { next(err); }
};

/** POST /api/v1/arsips/:id/verify */
const verify = async (req, res, next) => {
  try {
    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });
    if (arsip.status !== 'draft') return res.status(400).json({ success: false, message: 'Hanya arsip berstatus draft yang bisa diverifikasi' });

    const updated = await prisma.arsip.update({
      where: { id: req.params.id },
      data: { status: 'aktif', diverifikasiOleh: req.user.id, verifiedAt: new Date(), catatanVerifikasi: null },
      include: ARSIP_INCLUDE,
    });

    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'verify', keterangan: 'Arsip diverifikasi', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    // Kirim notifikasi ke pembuat
    await prisma.notifikasi.create({
      data: {
        userId: arsip.dibuatOleh,
        judul: 'Arsip Diverifikasi',
        pesan: `Arsip "${arsip.judulDokumen}" telah diverifikasi dan berstatus aktif.`,
        tipe: 'success',
        link: `/arsip/${arsip.id}`,
      }
    });

    const { ocrExtractedText, ...result } = updated;
    res.json({ success: true, message: 'Arsip berhasil diverifikasi', data: result });
  } catch (err) { next(err); }
};

/** POST /api/v1/arsips/:id/reject-verify */
const rejectVerify = async (req, res, next) => {
  try {
    const { catatanVerifikasi } = req.body;
    if (!catatanVerifikasi) return res.status(400).json({ success: false, message: 'Catatan verifikasi wajib diisi' });

    const arsip = await prisma.arsip.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });

    await prisma.arsip.update({
      where: { id: req.params.id },
      data: { status: 'draft', catatanVerifikasi, diverifikasiOleh: null, verifiedAt: null }
    });

    await prisma.arsipLog.create({
      data: { arsipId: arsip.id, userId: req.user.id, action: 'reject_verify', keterangan: `Ditolak: ${catatanVerifikasi}`, ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    await prisma.notifikasi.create({
      data: {
        userId: arsip.dibuatOleh,
        judul: 'Arsip Dikembalikan untuk Koreksi',
        pesan: `Arsip "${arsip.judulDokumen}" dikembalikan. Catatan: ${catatanVerifikasi}`,
        tipe: 'warning',
        link: `/workspace/${arsip.id}/edit`,
      }
    });

    res.json({ success: true, message: 'Arsip dikembalikan ke operator untuk koreksi' });
  } catch (err) { next(err); }
};

/** GET /api/v1/arsips/:id/logs */
const getLogs = async (req, res, next) => {
  try {
    const logs = await prisma.arsipLog.findMany({
      where: { arsipId: req.params.id },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: logs });
  } catch (err) { next(err); }
};

/** GET /api/v1/arsips/export */
const exportData = async (req, res, next) => {
  try {
    const ExcelJS = require('exceljs');
    const where = { deletedAt: null };
    const levels = getAccessibleLevels(req.user.role);
    where.klasifikasiKeamanan = { in: levels };

    if (req.query.jenisDokumenId) where.jenisDokumenId = parseInt(req.query.jenisDokumenId);
    if (req.query.divisiId) where.divisiId = parseInt(req.query.divisiId);
    if (req.query.status) where.status = req.query.status;

    const arsips = await prisma.arsip.findMany({ where, include: ARSIP_INCLUDE, orderBy: { createdAt: 'desc' } });

    const wb = new ExcelJS.Workbook();
    wb.creator = 'ArSIP Digital ITCC';
    const ws = wb.addWorksheet('Daftar Arsip');

    // Header ITCC
    ws.mergeCells('A1:L1');
    ws.getCell('A1').value = 'ITCC — Daftar Arsip Digital';
    ws.getCell('A1').font = { bold: true, size: 14 };
    ws.mergeCells('A2:L2');
    ws.getCell('A2').value = `Diekspor: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;

    ws.addRow([]);
    ws.addRow(['No', 'Kode Arsip', 'Nomor Dokumen', 'Judul', 'Jenis', 'Divisi', 'Tanggal', 'Penulis/Vendor', 'Keamanan', 'Status', 'Lokasi', 'Keterangan']);
    ws.getRow(4).font = { bold: true };

    arsips.forEach((a, i) => {
      const lokasi = a.ruangan ? `${a.ruangan.gedung?.nama || ''} / ${a.ruangan.nama}${a.rak ? ` / Rak ${a.rak}` : ''}` : '-';
      ws.addRow([
        i + 1, a.kodeArsip, a.nomorDokumen, a.judulDokumen, a.jenisDokumen?.nama, a.divisi?.nama,
        a.tanggalDokumen.toLocaleDateString('id-ID'), a.penulisVendor, a.klasifikasiKeamanan, a.status, lokasi, a.keterangan || '-'
      ]);
    });

    // Auto-width
    ws.columns.forEach(col => {
      let max = 12;
      col.eachCell(cell => { const len = (cell.value?.toString() || '').length; if (len > max) max = Math.min(len, 50); });
      col.width = max + 2;
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=arsip-export-${Date.now()}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
};

module.exports = { list, create, detail, update, remove, bulkDelete, preview, download, verify, rejectVerify, getLogs, exportData };
