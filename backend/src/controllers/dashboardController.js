/**
 * Dashboard Controller — stats aggregation
 */
const prisma = require('../config/database');
const { getAccessibleLevels } = require('../middlewares/auth');

/** GET /api/v1/dashboard/stats */
const getStats = async (req, res, next) => {
  try {
    const levels = getAccessibleLevels(req.user.role);
    const baseWhere = { deletedAt: null, klasifikasiKeamanan: { in: levels } };

    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Parallel queries
    const [
      totalArsip,
      draftCount, aktifCount, inaktifCount, dipinjamCount,
      perJenisRaw,
      perKeamananRaw,
      jatuhTempo30Hari,
      terbaru,
      aktivitasTerkini,
    ] = await Promise.all([
      prisma.arsip.count({ where: baseWhere }),
      prisma.arsip.count({ where: { ...baseWhere, status: 'draft' } }),
      prisma.arsip.count({ where: { ...baseWhere, status: 'aktif' } }),
      prisma.arsip.count({ where: { ...baseWhere, status: 'inaktif' } }),
      prisma.arsip.count({ where: { ...baseWhere, status: 'dipinjam' } }),
      prisma.arsip.groupBy({ by: ['jenisDokumenId'], where: baseWhere, _count: true, orderBy: { _count: { jenisDokumenId: 'desc' } }, take: 8 }),
      prisma.arsip.groupBy({ by: ['klasifikasiKeamanan'], where: baseWhere, _count: true }),
      prisma.arsip.count({ where: { ...baseWhere, tanggalJatuhTempoAktif: { lte: thirtyDaysLater, gte: now } } }),
      prisma.arsip.findMany({ where: baseWhere, orderBy: { createdAt: 'desc' }, take: 5, include: { jenisDokumen: { select: { nama: true } }, pembuat: { select: { name: true } } }, }),
      prisma.arsipLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { user: { select: { name: true } }, arsip: { select: { judulDokumen: true } } } }),
    ]);

    // Enrich perJenis with names
    const jenisIds = perJenisRaw.map(j => j.jenisDokumenId);
    const jenisMap = {};
    if (jenisIds.length) {
      const jenisData = await prisma.jenisDokumen.findMany({ where: { id: { in: jenisIds } }, select: { id: true, nama: true } });
      jenisData.forEach(j => { jenisMap[j.id] = j.nama; });
    }
    const perJenis = perJenisRaw.map(j => ({ jenisDokumenId: j.jenisDokumenId, nama: jenisMap[j.jenisDokumenId] || 'Unknown', count: j._count, persen: totalArsip > 0 ? Math.round((j._count / totalArsip) * 100) : 0 }));

    const perKeamanan = perKeamananRaw.map(k => ({ level: k.klasifikasiKeamanan, count: k._count }));

    // Per bulan (12 bulan terakhir)
    const perBulan = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const count = await prisma.arsip.count({
        where: { ...baseWhere, createdAt: { gte: d, lt: nextMonth } }
      });
      perBulan.push({
        bulan: d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }),
        count
      });
    }

    res.json({
      success: true,
      data: {
        totalArsip,
        perStatus: { draft: draftCount, aktif: aktifCount, inaktif: inaktifCount, dipinjam: dipinjamCount },
        perJenis,
        perBulan,
        perKeamanan,
        jatuhTempo30Hari,
        terbaru: terbaru.map(a => ({ id: a.id, judul: a.judulDokumen, jenis: a.jenisDokumen?.nama, status: a.status, pembuat: a.pembuat?.name, createdAt: a.createdAt })),
        aktivitasTerkini: aktivitasTerkini.map(l => ({ id: l.id, action: l.action, user: l.user?.name, arsip: l.arsip?.judulDokumen, keterangan: l.keterangan, createdAt: l.createdAt })),
      }
    });
  } catch (err) { next(err); }
};

module.exports = { getStats };
