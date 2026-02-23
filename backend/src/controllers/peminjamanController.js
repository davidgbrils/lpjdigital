/**
 * Peminjaman Controller — apply, approve, reject, confirm, return
 */
const prisma = require('../config/database');

/** GET /api/v1/peminjamans */
const list = async (req, res, next) => {
  try {
    const { page = 1, perPage = 20, status, peminjamId } = req.query;
    const where = {};
    if (status) where.status = status;
    if (peminjamId) where.peminjamId = peminjamId;

    // Non-admin: only own
    if (!['ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'].includes(req.user.role)) {
      where.peminjamId = req.user.id;
    }

    const skip = (parseInt(page) - 1) * parseInt(perPage);
    const [data, total] = await Promise.all([
      prisma.peminjaman.findMany({
        where, skip, take: parseInt(perPage),
        include: {
          arsip: { select: { id: true, judulDokumen: true, nomorDokumen: true, kodeArsip: true } },
          peminjam: { select: { id: true, name: true, nip: true, divisi: true } },
          penyetuju: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.peminjaman.count({ where }),
    ]);

    res.json({ success: true, data, meta: { currentPage: parseInt(page), lastPage: Math.ceil(total / parseInt(perPage)), total, perPage: parseInt(perPage) } });
  } catch (err) { next(err); }
};

/** POST /api/v1/peminjamans */
const create = async (req, res, next) => {
  try {
    const { arsipId, keperluan, tanggalPinjam, tanggalKembaliRencana } = req.body;

    // Check arsip exists and not already borrowed
    const arsip = await prisma.arsip.findFirst({ where: { id: arsipId, deletedAt: null } });
    if (!arsip) return res.status(404).json({ success: false, message: 'Arsip tidak ditemukan' });
    if (arsip.status === 'dipinjam') return res.status(400).json({ success: false, message: 'Arsip sedang dipinjam' });

    const peminjaman = await prisma.peminjaman.create({
      data: { arsipId, peminjamId: req.user.id, keperluan, tanggalPinjam: new Date(tanggalPinjam), tanggalKembaliRencana: new Date(tanggalKembaliRencana) },
      include: { arsip: { select: { judulDokumen: true } }, peminjam: { select: { name: true } } }
    });

    // Notify admin/verifikator
    const admins = await prisma.user.findMany({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'] }, isActive: true }, select: { id: true } });
    for (const admin of admins) {
      await prisma.notifikasi.create({
        data: { userId: admin.id, judul: 'Pengajuan Peminjaman Baru', pesan: `${req.user.name} mengajukan peminjaman arsip "${arsip.judulDokumen}"`, tipe: 'info', link: '/peminjaman' }
      });
    }

    res.status(201).json({ success: true, message: 'Pengajuan peminjaman berhasil', data: peminjaman });
  } catch (err) { next(err); }
};

/** POST /api/v1/peminjamans/:id/approve */
const approve = async (req, res, next) => {
  try {
    const p = await prisma.peminjaman.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!p) return res.status(404).json({ success: false, message: 'Peminjaman tidak ditemukan' });
    if (p.status !== 'pending') return res.status(400).json({ success: false, message: 'Hanya pengajuan pending yang bisa disetujui' });

    const updated = await prisma.peminjaman.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'disetujui', disetujuiOleh: req.user.id, catatan: req.body.catatan || null }
    });

    await prisma.notifikasi.create({
      data: { userId: p.peminjamId, judul: 'Peminjaman Disetujui', pesan: 'Pengajuan peminjaman Anda telah disetujui.', tipe: 'success', link: '/peminjaman' }
    });

    res.json({ success: true, message: 'Peminjaman disetujui', data: updated });
  } catch (err) { next(err); }
};

/** POST /api/v1/peminjamans/:id/reject */
const reject = async (req, res, next) => {
  try {
    const { alasanPenolakan } = req.body;
    if (!alasanPenolakan) return res.status(400).json({ success: false, message: 'Alasan penolakan wajib diisi' });

    const p = await prisma.peminjaman.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!p) return res.status(404).json({ success: false, message: 'Peminjaman tidak ditemukan' });

    const updated = await prisma.peminjaman.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'ditolak', disetujuiOleh: req.user.id, alasanPenolakan }
    });

    await prisma.notifikasi.create({
      data: { userId: p.peminjamId, judul: 'Peminjaman Ditolak', pesan: `Alasan: ${alasanPenolakan}`, tipe: 'error', link: '/peminjaman' }
    });

    res.json({ success: true, message: 'Peminjaman ditolak', data: updated });
  } catch (err) { next(err); }
};

/** POST /api/v1/peminjamans/:id/konfirmasi-pinjam */
const konfirmasiPinjam = async (req, res, next) => {
  try {
    const p = await prisma.peminjaman.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!p || p.status !== 'disetujui') return res.status(400).json({ success: false, message: 'Status tidak valid' });

    await prisma.peminjaman.update({ where: { id: parseInt(req.params.id) }, data: { status: 'dipinjam' } });
    await prisma.arsip.update({ where: { id: p.arsipId }, data: { status: 'dipinjam' } });

    await prisma.arsipLog.create({
      data: { arsipId: p.arsipId, userId: req.user.id, action: 'pinjam', keterangan: `Dipinjam oleh ${p.peminjamId}`, ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    res.json({ success: true, message: 'Peminjaman dikonfirmasi' });
  } catch (err) { next(err); }
};

/** POST /api/v1/peminjamans/:id/kembalikan */
const kembalikan = async (req, res, next) => {
  try {
    const p = await prisma.peminjaman.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!p || p.status !== 'dipinjam') return res.status(400).json({ success: false, message: 'Status tidak valid' });

    await prisma.peminjaman.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'dikembalikan', tanggalKembaliAktual: new Date() }
    });
    await prisma.arsip.update({ where: { id: p.arsipId }, data: { status: 'aktif' } });

    await prisma.arsipLog.create({
      data: { arsipId: p.arsipId, userId: req.user.id, action: 'kembali', keterangan: 'Arsip dikembalikan', ipAddress: req.ip, userAgent: req.get('user-agent') }
    });

    res.json({ success: true, message: 'Arsip berhasil dikembalikan' });
  } catch (err) { next(err); }
};

module.exports = { list, create, approve, reject, konfirmasiPinjam, kembalikan };
